import {rewardsConfig} from './settings.mjs';
import {bookingRewardRefunds} from './precheckin_cash.mjs';
import {requireAdmin,walletLots,walletBalance} from './repository.mjs';
import {initialRewards,integer,fail,instant,refundStampUnits,stampExpiry,roundedDivision} from './rules.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
import {passBookingState} from '../stay_pass/booking_state.mjs';
import {savedBoardingPrice} from '../boarding_pricing.mjs';
import {bookingWarnings} from '../booking_warnings.mjs';
import {validateServiceSnapshot,allocateCash} from './service_terms.mjs';

async function access(db,actor){await requireAdmin(db,actor);if(!await db.prepare('SELECT version FROM rewards_schema_versions WHERE version=6').first())fail('migration_required');}
export async function rewardBookingLinked(db,bookingId){try{return !!await db.prepare('SELECT 1 FROM rewards_redemptions WHERE booking_id=?').bind(bookingId).first();}catch(e){if(/no such table.*rewards_redemptions/i.test(e.message))return false;throw e;}}
async function source(db,bookingId,memberId){
 integer(bookingId,1);integer(memberId,1);const booking=await db.prepare('SELECT * FROM appointments WHERE id=?').bind(bookingId).first(),member=await db.prepare('SELECT * FROM rewards_memberships WHERE id=?').bind(memberId).first();
 if(!booking||!member)fail('not_found');if(booking.customer_id!==member.customer_id)fail('wrong_family');if(booking.status!=='pending'||booking.stay_id!==null)fail('booking_not_pending');if(booking.service_type!=='overnight'||!Number.isSafeInteger(booking.charged_nights)||booking.charged_nights<1)fail('overnight_required');
 const pets=(await db.prepare('SELECT d.id,d.name,d.size,d.customer_id,d.archived,ad.nightly_rate_cents FROM appointment_dogs ad JOIN dogs d ON d.id=ad.dog_id WHERE ad.appointment_id=? ORDER BY d.id').bind(bookingId).all()).results;
 if(!pets.length||pets.some(p=>p.customer_id!==member.customer_id||p.archived||!Object.hasOwn(initialRewards.redemption_units,p.size)))fail('ineligible_pet');
 const agreement=await db.prepare(`SELECT * FROM rewards_service_agreements WHERE booking_id=? AND (source_revision=? OR (? IS NULL AND json_extract(snapshot,'$.legacy_null_revision')=1)) ORDER BY recorded_at DESC,id DESC LIMIT 1`).bind(bookingId,booking.cloud_revision,booking.cloud_revision).first();if(!agreement)fail('service_terms_missing');
 const terms=validateServiceSnapshot(JSON.parse(agreement.snapshot)),price=await savedBoardingPrice(db,'booking',bookingId);if(!price?.checkin_time||!price?.checkout_time)fail('booking_times_required');
 if(terms.member_id!==member.id||terms.total_cents!==Math.round(booking.agreed_total*100))fail('service_terms_changed');
 const state=(await db.prepare(passBookingState).bind(bookingId).first()).state;
 const receipts=(await db.prepare("SELECT id,customer_id,stay_id,kind,payment_type,ROUND(amount*100) amount_cents FROM transactions WHERE deposit_appointment_id=? AND auto_stay=0 AND kind IN('income','refund') ORDER BY id").bind(bookingId).all()).results;
 return {booking,member,pets,agreement,terms,price,state,receipts};
}
function choices(input){if(!Array.isArray(input)||!input.length||input.length>30)fail('invalid_redemption');const seen=new Set();return input.map(row=>{integer(row.dog_id,1);integer(row.nights,1,366);if(seen.has(row.dog_id))fail('invalid_redemption');seen.add(row.dog_id);return {dog_id:row.dog_id,nights:row.nights};}).sort((a,b)=>a.dog_id-b.dog_id);}
function exactShare(total,nights,all){const n=BigInt(total)*BigInt(nights);if(n%BigInt(all))fail('cash_rounding_review_required');return Number(n/BigInt(all));}
function splitTerms(s,selected,config){
 let waived=0,freeValue=0;const lines=[],items=[];
 for(const line of s.terms.lines){const choice=selected.find(x=>x.dog_id===line.dog_id);if(!choice){lines.push(line);continue;}if(line.service!=='overnight'||line.funding!=='cash')fail('mixed_funding_review_required');
  const pet=s.pets.find(p=>p.id===line.dog_id);if(!pet||choice.nights>s.booking.charged_nights||line.quantity_units!==s.booking.charged_nights*10000)fail('invalid_redemption');
  const cash=exactShare(line.cash_cents,choice.nights,s.booking.charged_nights),entitled=exactShare(line.entitled_cents,choice.nights,s.booking.charged_nights),value=integer(pet.nightly_rate_cents,1)*choice.nights,stamp=config.redemption_units[pet.size]*choice.nights;
  waived+=cash;freeValue+=value;items.push({...choice,name:pet.name,size:pet.size,stamp_units:stamp,waived_cash_cents:cash,free_value_cents:value});
  if(choice.nights<s.booking.charged_nights)lines.push({...line,quantity_units:line.quantity_units-choice.nights*10000,cash_cents:line.cash_cents-cash,entitled_cents:line.entitled_cents-entitled});
  lines.push({...line,key:line.key+':free',funding:'free',quantity_units:choice.nights*10000,cash_cents:0,entitled_cents:value});
 }
 if(items.length!==selected.length)fail('ineligible_pet');
 const discount=s.booking.discount_cents-(freeValue-waived);integer(discount);const total=s.terms.total_cents-waived;integer(total);
 return {items,waived,freeValue,discount,terms:validateServiceSnapshot({...s.terms,prior_agreement_id:s.agreement.id,total_cents:total,lines})};
}
function fifo(lots,items,at){const remaining=new Map(lots.filter(l=>l.expires_at>at).map(l=>[l.id,l.balance_units])),allocations=[];
 for(const item of items){let needed=item.stamp_units;for(const lot of lots){const take=Math.min(needed,remaining.get(lot.id)||0);if(take){allocations.push({dog_id:item.dog_id,batch_id:lot.id,units:take});remaining.set(lot.id,remaining.get(lot.id)-take);needed-=take;}if(!needed)break;}if(needed)fail('insufficient_stamps');}return allocations;
}
export async function quoteRedemption(db,input,actor,now=new Date()){
 await access(db,actor);const selected=choices(input.lines),s=await source(db,input.booking_id,input.member_id),at=instant(now.toISOString());
 if(await rewardBookingLinked(db,s.booking.id))fail('booking_already_redeemed');
 let passLinked=false;try{passLinked=!!await db.prepare('SELECT 1 FROM stay_pass_booking_links WHERE booking_id=?').bind(s.booking.id).first();}catch(e){if(!/no such table.*stay_pass_booking_links/i.test(e.message))throw e;}if(passLinked||s.price.stay_pass)fail('mixed_funding_review_required');
 if(s.receipts.length)fail('existing_payment_review_required');
 if((s.booking.discount_cents&&!s.terms.vip_discount_applied)||s.booking.rounding_cents)fail('promotion_review_required');
 const config=await rewardsConfig(db,at),split=splitTerms(s,selected,config),balance=await walletBalance(db,s.member.id,at),lots=await walletLots(db,s.member.id,at),allocations=fifo(lots,split.items,at),warnings=await bookingWarnings(db,s.booking.id,s.booking.checkin,s.booking.checkout,s.pets.map(p=>p.id));
 const q={settings_revision:config.policy_revision,member_id:s.member.id,member_revision:s.member.revision,booking_id:s.booking.id,booking_revision:s.booking.cloud_revision,customer_id:s.member.customer_id,booking_state:s.state,agreement_id:s.agreement.id,
  lines:split.items,allocations,stamp_units:split.items.reduce((n,l)=>n+l.stamp_units,0),balance_units:balance.balance_units,after_units:balance.balance_units-split.items.reduce((n,l)=>n+l.stamp_units,0),
  before_cash_cents:s.terms.total_cents,after_cash_cents:split.terms.total_cents,waived_cash_cents:split.waived,free_value_cents:split.freeValue,discount_cents:split.discount,
  terms:split.terms,price:s.price,capacity_snapshot:warnings.snapshot,warning_codes:warnings.warnings,request_lines:selected};
 return {status:'ready',...q,quote_hash:await digest(q)};
}
function mutation(input){if(!/^[a-f0-9]{32}$/.test(input?.key||'')||!/^[a-f0-9]{64}$/.test(input.quote_hash||'')||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>800)fail('invalid_request');}
async function replay(db,key,hash){const row=await db.prepare('SELECT id,request_hash FROM rewards_operations WHERE request_key=?').bind(key).first();if(!row)return null;if(row.request_hash!==hash)fail('idempotency_conflict');return {status:'saved',operation_id:row.id,replayed:true};}
export async function redeemBooking(db,input,actor,now=new Date()){
 await access(db,actor);mutation(input);if(input.reviewed!==true)fail('review_confirmation_required');const key=`redeem:${actor.id}:${input.key}`,hash=await digest(input),old=await replay(db,key,hash);if(old)return old;
 const q=await quoteRedemption(db,input,actor,now);if(q.quote_hash!==input.quote_hash)fail('redemption_quote_changed');
 const id=crypto.randomUUID(),redemptionId=crypto.randomUUID(),revision=crypto.randomUUID(),agreementId=crypto.randomUUID(),at=now.toISOString(),byBatch=new Map();for(const a of q.allocations)byBatch.set(a.batch_id,(byBatch.get(a.batch_id)||0)+a.units);
 const price={...q.price,rewards_redemption:{id:redemptionId,free_value_cents:q.free_value_cents,waived_cash_cents:q.waived_cash_cents,original_total_cents:q.before_cash_cents}};
 const terms={...q.terms,legacy_null_revision:false,redemption_id:redemptionId};
 const writes=[db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
  SELECT ?,m.id,?,?,'redemption',m.revision,?,?,? FROM rewards_memberships m JOIN appointments a ON a.customer_id=m.customer_id WHERE m.id=? AND m.revision=? AND a.id=? AND a.status='pending' AND a.stay_id IS NULL AND ${adminGuard}
  AND (${passBookingState})=? AND NOT EXISTS(SELECT 1 FROM rewards_redemptions WHERE booking_id=a.id) AND NOT EXISTS(SELECT 1 FROM transactions WHERE deposit_appointment_id=a.id AND auto_stay=0 AND kind IN('income','refund'))
  AND NOT EXISTS(SELECT 1 FROM json_each(?) j JOIN rewards_stamp_batches b ON b.id=json_extract(j.value,'$.batch_id') WHERE b.member_id!=m.id OR b.expires_at<=? OR (SELECT COALESCE(SUM(delta_units),0) FROM rewards_stamp_transactions WHERE batch_id=b.id)<json_extract(j.value,'$.units'))`)
  .bind(id,key,hash,actor.id,at,input.reason.trim(),q.member_id,q.member_revision,q.booking_id,...actorArgs(actor),q.booking_id,q.booking_state,JSON.stringify([...byBatch].map(([batch_id,units])=>({batch_id,units}))),at),
  db.prepare(`INSERT INTO rewards_redemptions(id,operation_id,member_id,booking_id,snapshot,recorded_at) SELECT ?,id,member_id,?,?,recorded_at FROM rewards_operations WHERE id=?`).bind(redemptionId,q.booking_id,JSON.stringify(q),id)];
 for(const [batch,units] of byBatch)writes.push(db.prepare(`INSERT INTO rewards_stamp_transactions(id,operation_id,batch_id,kind,delta_units,reference) SELECT ?,id,?,'redeem',?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),batch,-units,redemptionId,id));
 for(const a of q.allocations)writes.push(db.prepare(`INSERT INTO rewards_redemption_allocations(redemption_id,dog_id,batch_id,stamp_units) SELECT ?,?,?,? FROM rewards_operations WHERE id=?`).bind(redemptionId,a.dog_id,a.batch_id,a.units,id));
 writes.push(db.prepare(`UPDATE appointments SET agreed_total=?/100.0,discount_cents=?,cloud_revision=? WHERE id=? AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)`).bind(q.after_cash_cents,q.discount_cents,revision,q.booking_id,id),
  db.prepare(`UPDATE boarding_charges SET details=? WHERE appointment_id=? AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)`).bind(JSON.stringify(price),q.booking_id,id),
  db.prepare(`INSERT INTO rewards_service_agreements(id,member_id,booking_id,source_revision,snapshot,snapshot_hash,recorded_at,actor_id) SELECT ?,member_id,?,?,?,?,recorded_at,actor_id FROM rewards_operations WHERE id=?`).bind(agreementId,q.booking_id,revision,JSON.stringify(terms),await digest(terms),id),
  db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify({cash_cents:q.before_cash_cents,balance_units:q.balance_units}),JSON.stringify({redemption_id:redemptionId,cash_cents:q.after_cash_cents,balance_units:q.after_units,allocations:q.allocations}),id),
  db.prepare(`INSERT INTO rewards_notifications(id,member_id,event_key,kind,payload,recorded_at) SELECT ?,member_id,?,'stamp_redeemed',?,recorded_at FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),redemptionId,JSON.stringify({units:q.stamp_units,booking_id:q.booking_id}),id));
 try{const changes=await db.batch(writes);if(!changes[0].meta.changes)return await replay(db,key,hash)||{status:'conflict'};}catch(e){if(/UNIQUE|rewards_conflict/.test(e.message))return await replay(db,key,hash)||{status:'conflict'};throw e;}
 return {status:'saved',redemption_id:redemptionId,booking_id:q.booking_id,balance_units:q.after_units,cash_cents:q.after_cash_cents};
}
export async function quoteRedemptionCancellation(db,input,actor,now=new Date()){
 await access(db,actor);const s=await source(db,input.booking_id,input.member_id),redemption=await db.prepare('SELECT * FROM rewards_redemptions WHERE booking_id=? AND member_id=?').bind(s.booking.id,s.member.id).first();if(!redemption)fail('not_found');
 const notified=instant(input.notified_at),at=instant(now.toISOString());if(notified>at||notified<redemption.recorded_at)fail('invalid_cancellation_time');
 if(!Array.isArray(input.dog_ids)||!input.dog_ids.length||input.dog_ids.length>30||new Set(input.dog_ids).size!==input.dog_ids.length)fail('invalid_redemption');const dogIds=[...input.dog_ids].sort((a,b)=>a-b);dogIds.forEach(id=>integer(id,1));
 const original=JSON.parse(redemption.snapshot),cancelled=(await db.prepare('SELECT dog_id FROM rewards_redemption_cancelled_pets WHERE redemption_id=?').bind(redemption.id).all()).results.map(r=>r.dog_id);
 if(dogIds.some(id=>cancelled.includes(id)||!s.pets.some(p=>p.id===id)))fail('pet_already_cancelled');
 if(s.receipts.some(r=>r.customer_id!==s.member.customer_id||r.stay_id!==null||r.kind!=='income'||r.payment_type!=='deposit'||!Number.isSafeInteger(r.amount_cents)||r.amount_cents<0))fail('cash_source_review_required');
 const allocations=(await db.prepare(`SELECT a.dog_id,a.batch_id,a.stamp_units,b.earned_at,b.expires_at FROM rewards_redemption_allocations a JOIN rewards_stamp_batches b ON b.id=a.batch_id WHERE a.redemption_id=? ORDER BY b.earned_at,b.id,a.dog_id`).bind(redemption.id).all()).results;
 const arrival=new Date(s.booking.checkin+'T'+s.price.checkin_time+':00+07:00').toISOString(),returns=[],pets=[];
 for(const dog of dogIds){const selected=original.lines.find(l=>l.dog_id===dog)||{dog_id:dog,name:s.pets.find(p=>p.id===dog).name,stamp_units:0,free_value_cents:0},rate=refundStampUnits({units:100,arrival,notified,cause:input.cause}),rule={...rate,returned_units:roundedDivision(BigInt(selected.stamp_units)*BigInt(100-rate.percent),100n)};rule.deduct_units=selected.stamp_units-rule.returned_units;const parts=allocations.filter(a=>a.dog_id===dog),split=parts.length?allocateCash(parts.map(p=>({cash_cents:p.stamp_units})),rule.returned_units):[];
  pets.push({...selected,...rule});for(let i=0;i<parts.length;i++)if(split[i])returns.push({batch_id:parts[i].batch_id,units:split[i],expires_at:parts[i].expires_at,compensation:input.cause==='shop'&&parts[i].expires_at<=at});
 }
 const restored=returns.reduce((n,r)=>n+r.units,0),compensation=returns.filter(r=>r.compensation).reduce((n,r)=>n+r.units,0),remaining=s.pets.filter(p=>!dogIds.includes(p.id)),removedValue=pets.reduce((n,p)=>n+p.free_value_cents,0);
 const cashRefunds=await bookingRewardRefunds(db,s.booking.id,s.price),cashBefore=s.terms.total_cents,paid=s.receipts.reduce((n,r)=>n+r.amount_cents,0)-(cashRefunds?.refunded_cents||0),rate=pets[0].percent;
 const selectedBase=s.terms.lines.filter(l=>dogIds.includes(l.dog_id)).reduce((n,l)=>n+l.cash_cents,0),selectedLate=s.price.rows.filter(r=>dogIds.includes(r.dog_id)).reduce((n,r)=>n+r.fee_cents,0);
 const selectedCash=selectedBase+selectedLate,cashFee=roundedDivision(BigInt(selectedCash)*BigInt(rate),100n),cashAfter=cashBefore-selectedCash+cashFee;integer(cashAfter);
 const oldLate=s.terms.lines.find(l=>l.key==='additional:late-pickup');if(selectedLate>(oldLate?.cash_cents||0))fail('cash_source_review_required');
 const lines=s.terms.lines.filter(l=>!dogIds.includes(l.dog_id)&&l.key!=='additional:late-pickup');
 if(oldLate&&oldLate.cash_cents>selectedLate)lines.push({...oldLate,cash_cents:oldLate.cash_cents-selectedLate,entitled_cents:oldLate.cash_cents-selectedLate});
 if(cashFee)lines.push({key:'additional:cancellation:'+s.agreement.id,service:'extra',funding:'cash',cash_cents:cashFee,entitled_cents:cashFee,quantity_units:10000});
 if(!lines.length)lines.push({key:'cancelled',service:'extra',funding:'free',cash_cents:0,entitled_cents:1,quantity_units:10000});
 const terms=validateServiceSnapshot({...s.terms,prior_agreement_id:s.agreement.id,legacy_null_revision:false,total_cents:cashAfter,lines,cancelled_dog_ids:[...(s.terms.cancelled_dog_ids||[]),...dogIds]});
 const removedBase=s.price.rows.filter(r=>dogIds.includes(r.dog_id)).reduce((n,r)=>n+r.base_cents,0),discount=s.booking.discount_cents-(removedBase-removedValue-selectedBase);integer(discount);
 const price={...s.price,rows:s.price.rows.filter(r=>!dogIds.includes(r.dog_id)),rewards_redemption:{...s.price.rewards_redemption,free_value_cents:s.price.rewards_redemption.free_value_cents-removedValue,cancellation_cash_fees_cents:(s.price.rewards_redemption.cancellation_cash_fees_cents||0)+cashFee}};price.base_cents=price.rows.reduce((n,r)=>n+r.base_cents,0);price.fee_cents=price.rows.reduce((n,r)=>n+r.fee_cents,0);
 const q={member_id:s.member.id,member_revision:s.member.revision,booking_id:s.booking.id,booking_state:s.state,redemption_id:redemption.id,notified_at:notified,arrival_at:arrival,cause:input.cause,dog_ids:dogIds,pets,returns,returned_units:restored,compensation_units:compensation,compensation_expires_at:compensation?stampExpiry(notified).expires_exclusive:null,remaining_dogs:remaining.map(p=>p.id),discount_cents:discount,cash_before_cents:cashBefore,selected_cash_cents:selectedCash,cash_fee_cents:cashFee,cash_after_cents:cashAfter,paid_cents:paid,cash_due_cents:Math.max(0,cashAfter-paid),cash_refund_due_cents:Math.max(0,paid-cashAfter),terms,price};
 return {status:'ready',...q,quote_hash:await digest(q)};
}
export async function cancelRedemption(db,input,actor,now=new Date()){
 await access(db,actor);mutation(input);if(input.reviewed!==true)fail('review_confirmation_required');const key=`redeem-cancel:${actor.id}:${input.key}`,hash=await digest(input),old=await replay(db,key,hash);if(old)return old;
 const q=await quoteRedemptionCancellation(db,input,actor,now);if(q.quote_hash!==input.quote_hash)fail('redemption_quote_changed');
 const id=crypto.randomUUID(),revision=crypto.randomUUID(),agreementId=crypto.randomUUID(),compBatch=crypto.randomUUID(),at=now.toISOString(),byOrigin=new Map();for(const r of q.returns){const k=r.batch_id;if(!byOrigin.has(k))byOrigin.set(k,{units:0,compensation:r.compensation});byOrigin.get(k).units+=r.units;}
 const terms={...q.terms,cancellation_id:id},writes=[db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
  SELECT ?,m.id,?,?,'redemption_cancellation',m.revision,?,?,? FROM rewards_memberships m JOIN appointments a ON a.customer_id=m.customer_id WHERE m.id=? AND m.revision=? AND a.id=? AND a.status='pending' AND a.stay_id IS NULL AND ${adminGuard} AND (${passBookingState})=?
  AND NOT EXISTS(SELECT 1 FROM transactions t WHERE t.deposit_appointment_id=a.id AND t.auto_stay=0 AND (t.customer_id IS NOT m.customer_id OR t.stay_id IS NOT NULL OR t.kind!='income' OR t.payment_type!='deposit'))
  AND NOT EXISTS(SELECT 1 FROM rewards_redemption_cancelled_pets p WHERE p.redemption_id=? AND p.dog_id IN(SELECT value FROM json_each(?)))`)
  .bind(id,key,hash,actor.id,at,input.reason.trim(),q.member_id,q.member_revision,q.booking_id,...actorArgs(actor),q.booking_id,q.booking_state,q.redemption_id,JSON.stringify(q.dog_ids)),
  db.prepare(`INSERT INTO rewards_redemption_cancellations(id,redemption_id,snapshot,recorded_at) SELECT id,?,?,recorded_at FROM rewards_operations WHERE id=?`).bind(q.redemption_id,JSON.stringify(q),id)];
 if(q.selected_cash_cents&&q.paid_cents)writes.push(db.prepare(`INSERT INTO rewards_exceptions(id,member_id,source_reference,code,details,status,recorded_at) SELECT ?,member_id,?,'cancelled_service_spending_review',?,'open',recorded_at FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),'redemption-cancellation:'+id,JSON.stringify({booking_id:q.booking_id,cash_before_cents:q.cash_before_cents,cash_after_cents:q.cash_after_cents,paid_cents:q.paid_cents}),id));
 if(q.compensation_units)writes.push(db.prepare(`INSERT INTO rewards_stamp_batches(id,member_id,issued_operation_id,source_reference,earned_at,expires_at) SELECT ?,member_id,id,?,recorded_at,? FROM rewards_operations WHERE id=?`).bind(compBatch,'shop-compensation:'+id,q.compensation_expires_at,id));
 const comp=q.compensation_units;
 if(comp)writes.push(db.prepare(`INSERT INTO rewards_stamp_transactions(id,operation_id,batch_id,kind,delta_units,reference) SELECT ?,id,?,'restore',?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),compBatch,comp,q.redemption_id,id));
 for(const [batch,r] of byOrigin){if(!r.compensation)writes.push(db.prepare(`INSERT INTO rewards_stamp_transactions(id,operation_id,batch_id,kind,delta_units,reference) SELECT ?,id,?,'restore',?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),batch,r.units,q.redemption_id,id));writes.push(db.prepare(`INSERT INTO rewards_redemption_returns(cancellation_id,original_batch_id,returned_batch_id,stamp_units) SELECT id,?,?,? FROM rewards_operations WHERE id=?`).bind(batch,r.compensation?compBatch:batch,r.units,id));}
 for(const dog of q.dog_ids)writes.push(db.prepare(`INSERT INTO rewards_redemption_cancelled_pets(redemption_id,dog_id,cancellation_id) SELECT ?,?,id FROM rewards_operations WHERE id=?`).bind(q.redemption_id,dog,id));
 writes.push(db.prepare(`DELETE FROM appointment_dogs WHERE appointment_id=? AND dog_id IN(SELECT value FROM json_each(?)) AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)`).bind(q.booking_id,JSON.stringify(q.dog_ids),id),
  db.prepare(`UPDATE appointments SET status=?,cloud_revision=?,agreed_total=?/100.0,discount_cents=? WHERE id=? AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)`).bind(q.remaining_dogs.length?'pending':'cancelled',revision,q.cash_after_cents,q.discount_cents,q.booking_id,id),
  db.prepare(`UPDATE boarding_charges SET details=? WHERE appointment_id=? AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)`).bind(JSON.stringify(q.price),q.booking_id,id),
  db.prepare(`INSERT INTO rewards_service_agreements(id,member_id,booking_id,source_revision,snapshot,snapshot_hash,recorded_at,actor_id) SELECT ?,member_id,?,?,?,?,recorded_at,actor_id FROM rewards_operations WHERE id=?`).bind(agreementId,q.booking_id,revision,JSON.stringify(terms),await digest(terms),id),
  db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify({booking_state:q.booking_state}),JSON.stringify({returned_units:q.returned_units,compensation_units:q.compensation_units,pets:q.pets,remaining_dogs:q.remaining_dogs}),id),
  db.prepare(`INSERT INTO rewards_notifications(id,member_id,event_key,kind,payload,recorded_at) SELECT ?,member_id,?,'stamp_restored',?,recorded_at FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),id,JSON.stringify({units:q.returned_units,booking_id:q.booking_id,cause:q.cause}),id));
 try{const changes=await db.batch(writes);if(!changes[0].meta.changes)return await replay(db,key,hash)||{status:'conflict'};}catch(e){if(/UNIQUE|rewards_conflict/.test(e.message))return await replay(db,key,hash)||{status:'conflict'};throw e;}
 return {status:'saved',returned_units:q.returned_units,compensation_units:q.compensation_units,remaining_dogs:q.remaining_dogs.length,cash_due_cents:q.cash_due_cents,cash_refund_due_cents:q.cash_refund_due_cents};
}
export async function redemptionBookings(db,memberId,actor){
 await access(db,actor);integer(memberId,1);const member=await db.prepare('SELECT customer_id FROM rewards_memberships WHERE id=?').bind(memberId).first();if(!member)fail('not_found');
 const bookings=(await db.prepare(`SELECT a.id,a.booking_number,a.checkin,a.checkout,a.charged_nights,ROUND(a.agreed_total*100) cash_cents,(SELECT COALESCE(SUM(ROUND(t.amount*100)),0) FROM transactions t WHERE t.deposit_appointment_id=a.id AND t.kind='income' AND t.payment_type='deposit') paid_cents,r.id redemption_id,r.snapshot FROM appointments a LEFT JOIN rewards_redemptions r ON r.booking_id=a.id WHERE a.customer_id=? AND a.status='pending' AND a.stay_id IS NULL AND a.service_type='overnight' ORDER BY a.checkin,a.id LIMIT 50`).bind(member.customer_id).all()).results;
 for(const b of bookings){const price=await savedBoardingPrice(db,'booking',b.id);b.paid_cents+=price?.booking_cash_adjustment_cents||0;b.pets=(await db.prepare('SELECT d.id,d.name,d.size FROM appointment_dogs a JOIN dogs d ON d.id=a.dog_id WHERE a.appointment_id=? AND d.customer_id=? ORDER BY d.id').bind(b.id,member.customer_id).all()).results;b.redeemed=b.snapshot?JSON.parse(b.snapshot).lines:[];delete b.snapshot;}return {status:'ready',bookings};
}
