import {vipRate,reconcileVip} from './vip_cash.mjs';
import {savedBoardingPrice} from '../boarding_pricing.mjs';
import {stayExtrasSql} from '../booking_extras.mjs';
import {checkoutTiming,checkoutSettlement,checkoutState} from './checkout.mjs';
import {bookingSettlement} from './settlement.mjs';
import {passPool} from './multi_pass.mjs';
import {digest} from './repository.mjs';
import {stayCashRefunds} from './precheckin_cash.mjs';
import {fail} from './rules.mjs';
export async function quoteRegularPassCheckout(db,input,actor,now){
 const row=await db.prepare(`SELECT s.*,${stayExtrasSql()} extra_cents FROM stays s WHERE s.id=?`).bind(input.stayId).first();
 if(!row||row.status!=='checked_in'||row.cancelled_at||row.actual_checkout_at)fail('not_checked_in');
 const price=await savedBoardingPrice(db,'stay',row.id),intake=JSON.parse(row.intake||'{}');
 if(row.payment_tracking!==1||price?.stay_pass||price?.rewards_redemption||intake.scheduled_pickup||(intake.service_type||'overnight')!=='overnight')fail('extension_service_review_required');
 const dogs=(await db.prepare('SELECT d.id,d.name,sd.nightly_rate_cents FROM stay_dogs sd JOIN dogs d ON d.id=sd.dog_id WHERE sd.stay_id=? ORDER BY d.id').bind(row.id).all()).results;
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(price?.checkout_time||intake.pickup_time||'')||!Number.isFinite(Date.parse(input.actualCheckoutAt)))fail('invalid_checkout_time');
 const scheduled=new Date(row.checkout+'T'+(price?.checkout_time||intake.pickup_time)+':00+07:00').toISOString(),checkin=row.actual_checkin_at||new Date(row.checkin+'T'+(price?.checkin_time||intake.arrival_time)+':00+07:00').toISOString();
 if(new Date(input.actualCheckoutAt).toISOString()<=scheduled)fail('invalid_extension');
 const timing=checkoutTiming({checkinAt:checkin,scheduledCheckoutAt:scheduled,actualCheckoutAt:input.actualCheckoutAt,originalQuantity100:row.charged_nights*100});
 const pool=await passPool(db,{passId:input.passSelections?.[0]?.passId,selections:input.passSelections,customerId:row.customer_id,dogIds:dogs.map(d=>d.id),checkoutAt:timing.actual_checkout_at,nowAt:now.toISOString()});
 const existing=await db.prepare('SELECT id FROM appointments WHERE stay_id=? ORDER BY id LIMIT 1').bind(row.id).first();
 const bookingId=existing?.id??(await db.prepare('SELECT COALESCE(MAX(id),0)+1 id FROM appointments').first()).id;
 const total=Math.round(row.agreed_total*100),base=bookingSettlement({baseUnits:row.charged_nights*4*dogs.length,latePercent:0,dogs,availableUnits:0,service:'overnight'});
 if(!dogs.length||base.cash_cents===null||!Number.isSafeInteger(total)||total<0)fail('extension_price_review_required');
 // Allocate the immutable agreed cash amount deterministically, including historical discounts.
 let assigned=0;for(const [index,r] of base.rows.entries()){r.cash_cents=index===base.rows.length-1?total-assigned:Math.floor(total*(base.cash_cents?r.cash_cents/base.cash_cents:1/base.rows.length));assigned+=r.cash_cents;}
 base.cash_cents=total;
 const regular_baseline={quantity100:row.charged_nights*100,units_per_dog:row.charged_nights*4,total_cents:total,rows:base.rows.map(r=>({dog_id:r.dog_id,cash_cents:r.cash_cents})),checkout_at:scheduled};
 const original={pass_id:pool.passes[0].id,pass_number:pool.passes[0].pass_number,booking_id:bookingId,customer_id:row.customer_id,pets:dogs.map(d=>({id:d.id,name:d.name})),service:'overnight',declared_quantity:row.charged_nights,checkin_day:row.checkin,checkout_day:row.checkout,checkin_at:checkin,checkout_at:scheduled,original_total_cents:total,booking_cash_total_cents:total,settlement:base,regular_baseline};
 const hasRewards=await db.prepare("SELECT 1 FROM sqlite_schema WHERE name='rewards_service_agreements'").first();if(hasRewards){const previous=await db.prepare('SELECT member_id,snapshot FROM rewards_service_agreements WHERE direct_stay_id=? OR booking_id=? ORDER BY recorded_at DESC,id DESC LIMIT 1').bind(row.id,existing?.id??null).first();if(previous){const terms=JSON.parse(previous.snapshot);original.rewards_stamp_terms={member_id:previous.member_id,tier:terms.tier,config:terms.config,source:'confirmed_regular_stay',locked_at:terms.confirmed_at||checkin};}}
 const payments=(await db.prepare("SELECT id,kind,payment_type,ROUND(amount*100) cents FROM transactions WHERE stay_id=? AND payment_type!='' ORDER BY id").bind(row.id).all()).results;
 if(payments.some(p=>p.kind!=='income'||!Number.isSafeInteger(p.cents)||p.cents<0))fail('existing_payment_review_required');
 const paid=payments.reduce((n,p)=>n+p.cents,0)-await stayCashRefunds(db,row.id),settlement=checkoutSettlement({vipBps:await vipRate(db,row.customer_id,now.toISOString()),timing,original:base,allocations:[],lots:pool.lots,nowAt:now.toISOString(),passStatus:'active',paidCents:paid,extraAllocations:input.extraAllocations,regularBaseline:regular_baseline});
 if(!settlement.extra_covered_units&&!settlement.blockers.includes('per_pet_credit_allocation_required'))fail('no_credit_coverage');
 reconcileVip(settlement,base,timing,regular_baseline);
 settlement.extra_cents=row.extra_cents;settlement.balance_cents=Math.max(0,settlement.cash_cents+row.extra_cents-paid);settlement.refund_review_cents=Math.max(0,paid-settlement.cash_cents-row.extra_cents);
 const state=await db.prepare(checkoutState).bind(row.id).first();
 const result={status:'ready',read_only:true,regular_adoption:{new_booking:!existing,baseline:regular_baseline},source_state:state.state,stay_id:row.id,pass_id:pool.passes[0].id,pass_number:pool.passes[0].pass_number,pass_revision:pool.passes[0].revision,pass_sources:pool.passes,pass_selections:input.passSelections,booking_id:bookingId,timing,settlement,agreement_snapshot:original,original_agreement:{checkin_at:checkin,checkout_at:scheduled,quantity100:row.charged_nights*100,cash_cents:total},warnings:[]};
 return {...result,quote_hash:await digest({...result,payments,lots:pool.lots})};
}
// Keep the original cash portion as negotiated; only additional days can receive Pass coverage.
export function reviewedSettlement(settlement,review){
 if(review.settlement.rows.some(r=>r.vip_cash)){
  for(const row of settlement.rows){
   const priced=review.settlement.rows.find(r=>r.dog_id===row.dog_id);
   if(priced.vip_cash){
    const {vip_cash,vip_discount_cents,base_cash_cents,late_cash_cents,cash_cents}=priced;
    Object.assign(row,{vip_cash,vip_discount_cents,base_cash_cents,late_cash_cents,cash_cents});
   }else if(review.agreement_snapshot.regular_baseline){
    row.cash_cents=priced.cash_cents;
    row.base_cash_cents=row.cash_cents-row.late_cash_cents;
   }
  }
  settlement.vip_discount_cents=review.settlement.vip_discount_cents||0;
  for(const key of ['base_cash_cents','late_cash_cents','cash_cents'])settlement[key]=settlement.rows.reduce((n,r)=>n+r[key],0);
  return settlement;
 }
 if(!review.agreement_snapshot.regular_baseline)return settlement;
 settlement.rows=settlement.rows.map(r=>({...r,cash_cents:review.settlement.rows.find(v=>v.dog_id===r.dog_id).cash_cents}));
 for(const r of settlement.rows)r.base_cash_cents=r.cash_cents-r.late_cash_cents;settlement.base_cash_cents=settlement.rows.reduce((n,r)=>n+r.base_cash_cents,0);settlement.cash_cents=settlement.rows.reduce((n,r)=>n+r.cash_cents,0);return settlement;
}

export async function regularAdoptionWrites(db,{op,q,agreement,changes,actor}){
 if(!q.regular_adoption)return [];
 const {operationMembers}=await import('./multi_pass.mjs'),hold=crypto.randomUUID(),snapshot={...agreement,booking_id:q.booking_id,pass_id:q.pass_id,quote_hash:q.quote_hash},json=JSON.stringify(changes);
 return [
  ...(q.regular_adoption.new_booking?[
   db.prepare(`INSERT INTO appointments(id,customer_id,stay_id,status,checkin,checkout,charged_nights,service_type,agreed_total,cloud_revision) SELECT ?,customer_id,id,'pending',checkin,checkout,charged_nights,'overnight',agreed_total,? FROM stays WHERE id=? AND EXISTS(SELECT 1 FROM stay_pass_operations WHERE id=?)`).bind(q.booking_id,crypto.randomUUID(),q.stay_id,op),
   db.prepare(`INSERT INTO appointment_dogs(appointment_id,dog_id,nightly_rate_cents) SELECT ?,dog_id,nightly_rate_cents FROM stay_dogs WHERE stay_id=? AND EXISTS(SELECT 1 FROM stay_pass_operations WHERE id=?)`).bind(q.booking_id,q.stay_id,op)
  ]:[]),
  db.prepare(`INSERT INTO stay_pass_regular_baselines(stay_id,booking_id,operation_id,snapshot,created_at) SELECT ?,?,id,?,created_at FROM stay_pass_operations WHERE id=?`).bind(q.stay_id,q.booking_id,JSON.stringify(q.regular_adoption.baseline),op),
  db.prepare(`INSERT INTO stay_pass_operations(id,pass_id,actor_id,request_key,request_hash,expected_revision,kind,reason,created_at) SELECT ?,pass_id,actor_id,request_key||':adoption-hold',request_hash,expected_revision,'reservation_hold',reason,created_at FROM stay_pass_operations WHERE id=?`).bind(hold,op),
  ...await operationMembers(db,hold,q.pass_sources),
  db.prepare(`INSERT INTO stay_pass_credit_transactions(id,operation_id,pass_id,lot_id,kind,delta_units,delta_reserved,delta_refund_held,before_units,after_units,before_reserved,after_reserved,before_refund_held,after_refund_held,booking_id,recorded_at)
   SELECT lower(hex(randomblob(16))),o.id,l.pass_id,l.id,'reservation_hold',0,j.value->>'units',0,l.remaining_units,l.remaining_units,l.reserved_units,l.reserved_units+(j.value->>'units'),l.refund_held_units,l.refund_held_units,?,o.created_at FROM stay_pass_operations o CROSS JOIN json_each(?) j JOIN stay_pass_credit_lots l ON l.id=j.value->>'lot_id' WHERE o.id=?`).bind(q.booking_id,json,hold),
  db.prepare(`INSERT INTO stay_pass_booking_credit_events(id,operation_id,ledger_id,pass_id,lot_id,booking_id,dog_id,reserved_delta,consumed_delta,recorded_at)
   SELECT lower(hex(randomblob(16))),t.operation_id,t.id,t.pass_id,t.lot_id,t.booking_id,d.value->>'dog_id',d.value->>'units',0,t.recorded_at FROM stay_pass_credit_transactions t JOIN json_each(?) j ON j.value->>'lot_id'=t.lot_id CROSS JOIN json_each(j.value->'dogs') d WHERE t.operation_id=?`).bind(json,hold),
  db.prepare(`INSERT INTO stay_pass_booking_settlements(id,pass_id,booking_id,quote_hash,covered_units,cash_units,cash_cents,snapshot,created_at) SELECT id,pass_id,?,?,?,?,?,?,created_at FROM stay_pass_operations WHERE id=?`).bind(q.booking_id,q.quote_hash,agreement.settlement.covered_units,agreement.settlement.cash_units,agreement.settlement.cash_cents,JSON.stringify(snapshot),hold),
  db.prepare(`INSERT INTO stay_pass_booking_links(booking_id,pass_id,hold_operation_id,original_total_cents,cash_cents,converted_revision,created_at) SELECT ?,pass_id,id,?,?,?,created_at FROM stay_pass_operations WHERE id=?`).bind(q.booking_id,q.regular_adoption.baseline.total_cents,agreement.settlement.cash_cents,crypto.randomUUID(),hold),
  db.prepare(`INSERT INTO stay_pass_checkin_commits(booking_id,stay_id,operation_id,request_hash,created_at) SELECT ?,?,id,request_hash,created_at FROM stay_pass_operations WHERE id=?`).bind(q.booking_id,q.stay_id,op),
  db.prepare(`UPDATE stay_pass_operations SET result=json_object('status','saved','parent',?) WHERE id=?`).bind(op,hold)
 ];
}
