import {grandfatheredExtensionComponents} from '../boarding_pricing.mjs';
import {earnedStampUnits,stampExpiry,rollingStart,legacyInitialRewards as initialRewards,integer} from './rules.mjs';
import {allocateCash} from './service_terms.mjs';
const cents=n=>integer(Math.round(Number(n)*100));
const parse=value=>{try{return JSON.parse(value||'{}');}catch{return {};}};
function paidAt(row){if(!/^\d{4}-\d\d-\d\d$/.test(row.occurred_on)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(row.received_time||'00:00'))throw Error('payment_date_missing');return new Date(row.occurred_on+'T'+(row.received_time||'00:00')+':00+07:00').toISOString();}
// Pure preview. No enrolment, ledger, tier, receipt or Timeline mutation.
export function historicalRewardsPreview(data,{asOf=new Date().toISOString(),includeEvidence=false}={}){
 const since=new Date(rollingStart(asOf)).toISOString(),customers=data.customers.map(c=>({...c,qualifying_cents:0,stamp_units:0,expired_units:0,first_pass_vip:false,lines:[],review:[]})),byId=new Map(customers.map(c=>[c.id,c])),consumed=new Set();
 const issues=[],stays=[];
 const targets=[...data.stays.map(s=>({...s,target:'stay',reference:s.stay_number||'ST-'+s.id})),...data.appointments.filter(a=>!a.stay_id).map(a=>({...a,target:'booking',reference:a.booking_number||'BK-'+a.id}))];
 for(const target of targets){const customer=byId.get(target.customer_id);if(!customer)continue;
  const item={reference:target.reference,source:target.target,source_id:target.id,customer_id:customer.id,status:'excluded',reason:null,qualifying_cents:0,stamp_units:0,expired_units:0,lines:[]};stays.push(item);customer.lines.push(item);
  const appointment=target.target==='booking'?target:data.appointments.find(a=>a.stay_id===target.id);
  const payments=data.transactions.filter(t=>t.auto_stay===0&&['income','refund'].includes(t.kind)&&((target.target==='stay'&&t.stay_id===target.id)||(appointment&&t.deposit_appointment_id===appointment.id)));
  if(target.cancelled_at||['cancelled','no_show','no-show','noshow'].includes(target.status)){item.reason='cancelled_or_no_show';continue;}
  const service=target.service_type||parse(target.intake).service_type||'overnight';if(!['overnight','daycare'].includes(service)){item.reason='service_not_eligible';continue;}
  const review=code=>{item.status='review';item.reason=code;customer.review.push({reference:item.reference,code});};
  try{
   if(payments.some(t=>t.kind==='refund')){review('refunded_service');continue;}
   const received=payments.filter(t=>t.kind==='income'&&paidAt(t)<=asOf).sort((a,b)=>paidAt(a).localeCompare(paidAt(b))||a.id-b.id);
   if(received.some(t=>t.customer_id!==customer.id||!['deposit','checkin','additional'].includes(t.payment_type)||consumed.has(t.id))){review('payment_ownership_or_attribution');continue;}
   const total=cents(target.agreed_total);if(total===0){item.reason='no_cash_service';continue;}
   const pass=appointment&&data.passBookings.find(p=>p.booking_id===appointment.id);if(pass){if(pass.cash_cents>0)review('mixed_pass_cash_needs_line_review');else item.reason='stay_pass_service';continue;}
   const dogs=(target.target==='stay'?data.stayDogs:data.appointmentDogs).filter(d=>(target.target==='stay'?d.stay_id:d.appointment_id)===target.id).map(link=>({...data.dogs.find(d=>d.id===link.dog_id),rate:link.nightly_rate_cents}));
   if(!dogs.length||dogs.some(d=>d.customer_id!==customer.id||!Object.hasOwn(initialRewards.base_stamp_units,d.size)||!Number.isSafeInteger(d.rate)||d.rate<=0)){review('pet_or_historical_rate_missing');continue;}
   const quantity=integer(Math.round(target.charged_nights*10000),1),pricing=data.pricing.find(p=>target.target==='stay'?p.stay_id===target.id:p.appointment_id===target.id)?.details||{},legacy=grandfatheredExtensionComponents(pricing,{...target,total_cents:total}),fee=integer(legacy?.fee_cents??pricing.fee_cents??0),discount=integer(target.discount_cents||0)+integer(target.rounding_cents||0)+(legacy?.legacy_discount_cents||0);
   if(pricing.service&&pricing.service!==service){review('historical_service_mismatch');continue;}
   if(discount&&dogs.length>1){review('multi_pet_discount_allocation');continue;}
   const lines=dogs.map(d=>{const expected=BigInt(d.rate)*BigInt(quantity);if(expected%10000n)throw Error('fractional_satang');return {key:String(d.id),dog_id:d.id,pet:d.name,size:d.size,service,quantity_units:quantity,entitled_cents:Number(expected/10000n),cash_cents:Number(expected/10000n)-(dogs.length===1?discount:0),reference_source:'saved_service_rate',size_source:'pet_master'};});
   if(fee)lines.push({key:'late_fee',service:'extra',cash_cents:fee});
   if(lines.reduce((n,l)=>n+l.cash_cents,0)!==total||pricing.stay_pass){review('invoice_components_need_review');continue;}
   if(includeEvidence)item.agreement={booking_id:appointment?.id||null,direct_stay_id:appointment?null:target.id,source_revision:appointment?.cloud_revision||target.cloud_revision||'migration-null:'+target.id,snapshot:{version:1,tier:'member',config:initialRewards,historical_as_of:asOf,legacy_null_revision:!!appointment&&!appointment.cloud_revision,origin:'approved_legacy',total_cents:total,lines:lines.map(l=>({...l,funding:'cash',quantity_units:l.quantity_units||10000,entitled_cents:l.entitled_cents||l.cash_cents,reference_rate_cents:l.dog_id?dogs.find(d=>d.id===l.dog_id).rate:null}))}};
   let allocated=lines.map(()=>0),paid=0;for(const receipt of received){const amount=cents(receipt.amount);paid+=amount;if(paid>total)throw Error('payment_over_total');const next=allocateCash(lines,paid,allocated);if(paidAt(receipt)>=since){const qualifying=lines.reduce((n,l,i)=>n+(l.service==='extra'?0:next[i]-allocated[i]),0);item.qualifying_cents+=qualifying;}allocated=next;consumed.add(receipt.id);}
   customer.qualifying_cents+=item.qualifying_cents;
   if(target.target!=='stay'||target.status!=='completed'||!target.actual_checkout_at){item.status='waiting';item.reason='checkout_required';continue;}
   if(paid!==total){item.status='waiting';item.reason='full_payment_required';continue;}
   const checkout=new Date(target.actual_checkout_at).toISOString(),last=received.reduce((a,t)=>paidAt(t)>a?paidAt(t):a,checkout),earnedAt=checkout>last?checkout:last;if(earnedAt>asOf)throw Error('future_checkout');
   if(earnedAt<since){item.reason='outside_rolling_year';continue;}
   const expiry=stampExpiry(earnedAt).expires_exclusive;
   item.lines=lines.filter(l=>l.service!=='extra').map(l=>({...l,tier:'member',earned_at:earnedAt,expires_at:expiry,stamp_units:earnedStampUnits({...l,tier:'member',paid_cents:l.cash_cents,settled:true,completed:true})}));
   const units=item.lines.reduce((n,l)=>n+l.stamp_units,0);if(expiry<=asOf){item.expired_units=units;customer.expired_units+=units;}else{item.stamp_units=units;customer.stamp_units+=units;}item.status='eligible';
  }catch(error){review(error.code||error.message||'source_review_required');}
 }
 const firstPass=new Map();for(const p of [...data.passes].sort((a,b)=>a.purchase_at.localeCompare(b.purchase_at)||a.id.localeCompare(b.id))){if(data.passPayments.some(l=>l.pass_id===p.id&&l.purpose==='sale')&&!firstPass.has(p.customer_id))firstPass.set(p.customer_id,p.id);}
 for(const pass of data.passes){const customer=byId.get(pass.customer_id);if(!customer)continue;const links=data.passPayments.filter(p=>p.pass_id===pass.id),sale=links.filter(p=>p.purpose==='sale'),refund=links.some(p=>p.purpose==='refund');
  if(refund||['refunded','cancelled','refund_pending'].includes(pass.status)){customer.review.push({reference:pass.pass_number,code:'pass_refund_review'});continue;}
  const receipts=sale.map(l=>data.transactions.find(t=>t.id===l.transaction_id));if(!sale.length)continue;
  if(receipts.some((t,i)=>!t||t.kind!=='income'||t.customer_id!==customer.id||cents(t.amount)!==sale[i].amount_cents||consumed.has(t.id))){customer.review.push({reference:pass.pass_number,code:'pass_payment_evidence'});continue;}
  const paid=sale.reduce((n,l)=>n+l.amount_cents,0);if(paid!==pass.paid_cents){customer.review.push({reference:pass.pass_number,code:'pass_not_paid_full'});continue;}
  const valid=receipts.filter(t=>paidAt(t)<=asOf);if(valid.length!==receipts.length)continue;
  if(firstPass.get(customer.id)===pass.id&&pass.purchase_at>=since&&pass.purchase_at<=asOf)customer.first_pass_vip=true;for(const receipt of valid){consumed.add(receipt.id);if(paidAt(receipt)>=since)customer.qualifying_cents+=cents(receipt.amount);}
 }
 for(const t of data.transactions){if(t.kind==='income'&&!t.auto_stay&&!consumed.has(t.id)&&t.customer_id&&['deposit','checkin','additional'].includes(t.payment_type)&&!targets.some(s=>s.cancelled_at||s.status==='cancelled'?t.stay_id===s.id:false)){issues.push({payment_id:t.id,customer_id:t.customer_id,code:'unallocated_or_excluded_payment'});}}
 for(const c of customers){c.proposed_vip=!c.archived&&(c.qualifying_cents>=initialRewards.qualification_cents||c.first_pass_vip);c.membership_eligible=!c.archived;c.vip_start_proposal=c.proposed_vip?'Rewards launch date':null;}
 return {version:'1.1-dry-run',policy:{revision:initialRewards.policy_revision,qualification_cents:initialRewards.qualification_cents,renewal_cents:initialRewards.renewal_cents},as_of:asOf,since,mode:'read_only_preview',historical_tier:'member',customers,stays,issues,summary:{customers:customers.length,memberships:customers.filter(c=>c.membership_eligible).length,vip_candidates:customers.filter(c=>c.proposed_vip).length,stamp_units:customers.reduce((n,c)=>n+c.stamp_units,0),expired_units:customers.reduce((n,c)=>n+c.expired_units,0),qualifying_cents:customers.reduce((n,c)=>n+c.qualifying_cents,0),review_items:customers.reduce((n,c)=>n+c.review.length,0),unallocated_payments:issues.length}};
}
export async function loadHistoricalData(db){
 const queries={customers:'SELECT id,name,archived FROM customers',dogs:'SELECT id,customer_id,name,size FROM dogs',stays:"SELECT id,customer_id,stay_number,checkin,checkout,charged_nights,agreed_total,status,discount_cents,rounding_cents,actual_checkout_at,cancelled_at,cloud_revision,CASE WHEN json_valid(intake) THEN json_extract(intake,'$.service_type') END service_type FROM stays",appointments:'SELECT id,customer_id,stay_id,booking_number,checkin,checkout,charged_nights,agreed_total,status,discount_cents,rounding_cents,service_type,cloud_revision FROM appointments',stayDogs:'SELECT stay_id,dog_id,nightly_rate_cents FROM stay_dogs',appointmentDogs:'SELECT appointment_id,dog_id,nightly_rate_cents FROM appointment_dogs',transactions:'SELECT id,occurred_on,received_time,kind,category,amount,customer_id,stay_id,deposit_appointment_id,auto_stay,payment_type FROM transactions',pricing:'SELECT stay_id,appointment_id,details FROM boarding_charges',passBookings:'SELECT booking_id,cash_cents FROM stay_pass_booking_links',passes:"SELECT id,customer_id,pass_number,status,purchase_at,CAST(json_extract(snapshot,'$.paid_cents') AS INTEGER) paid_cents FROM stay_passes",passPayments:'SELECT pass_id,transaction_id,purpose,amount_cents FROM stay_pass_payment_links'};
 const keys=Object.keys(queries),results=await db.batch(keys.map(k=>db.prepare(queries[k]+' LIMIT 20001'))),data=Object.fromEntries(keys.map((k,i)=>[k,results[i].results]));
 if(Object.values(data).some(rows=>rows.length>20000))throw Error('historical_preview_page_limit');
 data.pricing=data.pricing.map(r=>({...r,details:parse(r.details)}));return data;
}
