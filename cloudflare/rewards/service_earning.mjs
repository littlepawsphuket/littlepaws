import {extraTypes} from '../booking_extras.mjs';
import {rewardsExpiry,rewardsConfig} from './settings.mjs';
import {requireMigrationScope,migrationClaimGuard} from './migration_context.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
import {requireAdmin} from './repository.mjs';
import {integer,instant,stampExpiry,earnedStampUnits,fail} from './rules.mjs';
import {allocateCash,validateServiceSnapshot,qualifyingCashLine} from './service_terms.mjs';
import {validDay} from '../bookings.mjs';

const receiptFields=['id','customer_id','kind','payment_type','amount_cents','occurred_on','received_time'];
const receiptSnapshot=row=>Object.fromEntries(receiptFields.map(key=>[key,row[key]]));
function paidAt(row){if(!validDay(row.occurred_on)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(row.received_time||'00:00'))fail('payment_time_review_required');const value=new Date(`${row.occurred_on}T${row.received_time||'00:00'}:00+07:00`);if(!Number.isFinite(value.getTime()))fail('payment_time_review_required');return instant(value.toISOString());}
async function agreementLineage(db,agreement){
 const ids=[],seen=new Set();let current=agreement;
 for(let depth=0;current&&depth<64;depth++){
  if(seen.has(current.id)||current.member_id!==agreement.member_id||current.booking_id!==agreement.booking_id||current.direct_stay_id!==agreement.direct_stay_id)fail('invalid_agreement_lineage');
  seen.add(current.id);ids.push(current.id);const prior=JSON.parse(current.snapshot).prior_agreement_id;if(!prior)return ids;
  current=await db.prepare('SELECT * FROM rewards_service_agreements WHERE id=?').bind(prior).first();if(!current)fail('invalid_agreement_lineage');
 }
 fail('invalid_agreement_lineage');
}
export async function loadRewardService(db,{bookingId=null,stayId=null}){
 if((bookingId===null)===(stayId===null))fail('invalid_service_target');integer(bookingId||stayId,1);
 let booking=bookingId?await db.prepare('SELECT * FROM appointments WHERE id=?').bind(bookingId).first():await db.prepare('SELECT * FROM appointments WHERE stay_id=?').bind(stayId).first();
 if(bookingId&&!booking)fail('not_found');stayId=booking?.stay_id||stayId;
 const stay=stayId?await db.prepare('SELECT * FROM stays WHERE id=?').bind(stayId).first():null;
 if(!stay&&!booking)fail('not_found');const owner=(stay||booking).customer_id;
 let agreement=booking?await db.prepare(`SELECT * FROM rewards_service_agreements WHERE booking_id=? AND (source_revision=? OR (? IS NULL AND json_extract(snapshot,'$.legacy_null_revision')=1)) ORDER BY recorded_at DESC,id DESC LIMIT 1`).bind(booking.id,booking.cloud_revision,booking.cloud_revision).first():await db.prepare('SELECT * FROM rewards_service_agreements WHERE direct_stay_id=? ORDER BY recorded_at DESC,id DESC LIMIT 1').bind(stay.id).first();
 if(stay&&await db.prepare("SELECT name FROM sqlite_master WHERE name='rewards_pass_earning_sources'").first()){const derived=await db.prepare('SELECT a.* FROM rewards_pass_earning_sources p JOIN rewards_service_agreements a ON a.id=p.agreement_id WHERE p.stay_id=?').bind(stay.id).first();if(derived)agreement=derived;}
 if(!agreement){let kind=booking?.service_type;try{kind=kind||JSON.parse(stay?.intake||'{}').service_type;}catch{}if(kind==='monthly')return (await rewardsConfig(db)).monthly_earning?{status:'review',code:'monthly_cycle_review_required',booking,stay,owner}:{status:'not_applicable'};return {status:'review',code:'service_terms_missing',booking,stay,owner};}
 const snapshot=validateServiceSnapshot(JSON.parse(agreement.snapshot));
 if(snapshot.member_id!==agreement.member_id)fail('invalid_service_snapshot');
 const member=await db.prepare('SELECT * FROM rewards_memberships WHERE id=? AND customer_id=?').bind(agreement.member_id,owner).first();if(!member)return {status:'review',code:'service_owner_changed',booking,stay,owner};
 const current=stay||booking,boarding_total=Math.round(current.agreed_total*100);let total=boarding_total;
 if(boarding_total!==snapshot.total_cents||current.status==='cancelled'||current.cancelled_at)return {status:'review',code:'service_changed_review_required',booking,stay,owner,member};
 if(stay){const actualDogs=(await db.prepare('SELECT dog_id FROM stay_dogs WHERE stay_id=?').bind(stay.id).all()).results.map(r=>r.dog_id).sort((a,b)=>a-b),expected=[...new Set(snapshot.lines.filter(l=>l.service!=='extra').map(l=>l.dog_id))].sort((a,b)=>a-b);
  if(JSON.stringify(actualDogs)!==JSON.stringify(expected))return {status:'review',code:'service_pets_changed',booking,stay,owner,member};
  for(const dogId of expected){const quantity=snapshot.lines.filter(l=>l.dog_id===dogId).reduce((n,l)=>n+l.quantity_units,0);if(quantity!==Math.round(stay.charged_nights*10000))return {status:'review',code:'service_duration_changed',booking,stay,owner,member};}
 }
 const extras_snapshot=booking?(await db.prepare('SELECT extra_charges FROM boarding_charges WHERE appointment_id=?').bind(booking.id).first())?.extra_charges??null:null;
 const stay_extras=stay?(await db.prepare('SELECT extra_charges FROM boarding_charges WHERE stay_id=?').bind(stay.id).first())?.extra_charges??null:null;
 const extras=[...extraTypes(extras_snapshot),...extraTypes(stay_extras)];for(const x of extras.filter(x=>!x.voided_at&&x.amount_cents>0)){snapshot.lines.push({key:'booking-extra:'+x.id,service:'extra',funding:'cash',qualifying_service:'booking_extra',quantity_units:10000,entitled_cents:x.amount_cents,cash_cents:x.amount_cents});total+=x.amount_cents;}snapshot.total_cents=total;
 const receipts=(await db.prepare(`SELECT id,customer_id,kind,payment_type,ROUND(amount*100) amount_cents,occurred_on,received_time
  FROM transactions WHERE ((? IS NOT NULL AND stay_id=?) OR (? IS NOT NULL AND deposit_appointment_id=?)) AND auto_stay=0
  ORDER BY occurred_on,COALESCE(received_time,''),id`).bind(stay?.id||null,stay?.id||null,booking?.id||null,booking?.id||null).all()).results;
 if(receipts.some(r=>r.kind==='refund'))return {status:'review',code:'service_refund_review_required',booking,stay,owner,member};
 const voided=new Set((await db.prepare('SELECT cloud_transaction_id FROM stay_payment_deletions WHERE stay_id=?').bind(stay?.id||null).all()).results.map(r=>r.cloud_transaction_id));
 const payments=receipts.filter(r=>!voided.has(r.id)&&r.kind==='income'&&['deposit','checkin','additional',...(snapshot.pass_checkout?['checkout']:[])].includes(r.payment_type));
 const agreement_ids=await agreementLineage(db,agreement);
 const imported=(await db.prepare('SELECT transaction_id FROM rewards_receipt_imports WHERE agreement_id IN(SELECT value FROM json_each(?))').bind(JSON.stringify(agreement_ids)).all()).results;
 if(imported.some(r=>!voided.has(r.transaction_id)&&!payments.some(p=>p.id===r.transaction_id)))return {status:'review',code:'payment_removed_review_required',booking,stay,owner,member};
 if(payments.some(p=>p.customer_id!==owner||p.amount_cents<0))return {status:'review',code:'payment_owner_review_required',booking,stay,owner,member};
 const paid=payments.reduce((n,p)=>n+integer(p.amount_cents),0);if(paid>total)return {status:'review',code:'payment_allocation_review_required',booking,stay,owner,member};
 return {status:'ready',booking,stay,member,agreement,agreement_ids,snapshot,payments,paid,total,boarding_total,extras_snapshot,stay_extras};
}

async function importReceipt(db,service,receipt,before,actor,now,migrationRun=null){
 const source=receiptSnapshot(receipt),existing=await db.prepare('SELECT * FROM rewards_receipt_imports WHERE transaction_id=?').bind(receipt.id).first();
 if(existing){
  const saved=JSON.parse(existing.snapshot);if(!service.agreement_ids.includes(existing.agreement_id)||await digest(saved)!==existing.source_hash||JSON.stringify(saved.source)!==JSON.stringify(source))fail('payment_changed_review_required');
  const after=[...before];for(const allocation of saved.allocations){const index=service.snapshot.lines.findIndex(l=>l.key===allocation.key),line=service.snapshot.lines[index];if(!line||['dog_id','size','service','funding','reference_rate_cents','cash_cents','entitled_cents','quantity_units'].some(k=>line[k]!==allocation[k]))fail('payment_changed_review_required');after[index]+=allocation.paid_cents;if(after[index]>line.cash_cents)fail('payment_changed_review_required');}
  return {status:'saved',replayed:true,allocations:after};
 }
 const after=allocateCash(service.snapshot.lines,before.reduce((n,v)=>n+v,0)+receipt.amount_cents,before),allocations=service.snapshot.lines.map((line,i)=>({...line,paid_cents:after[i]-before[i]})).filter(l=>l.paid_cents>0),hash=await digest({source,allocations});
 const member=await db.prepare('SELECT revision FROM rewards_memberships WHERE id=?').bind(service.member.id).first(),id=crypto.randomUUID(),at=now.toISOString(),occurred=paidAt(receipt);
 if(occurred<service.member.joined_at&&!migrationRun)fail('historical_migration_review_required');if(occurred>at)fail('future_payment');
 const guard=`${service.stay?"(SELECT extra_charges FROM boarding_charges WHERE stay_id=?) IS ? AND ":''}${service.booking?"(SELECT extra_charges FROM boarding_charges WHERE appointment_id="+service.booking.id+") IS ? AND ":''}EXISTS(SELECT 1 FROM transactions t WHERE t.id=? AND t.customer_id=? AND t.kind=? AND t.payment_type=? AND ROUND(t.amount*100)=? AND t.occurred_on=? AND t.received_time IS ? AND (t.stay_id=? OR t.deposit_appointment_id=?))
  AND NOT EXISTS(SELECT 1 FROM transactions WHERE (stay_id=? OR deposit_appointment_id=?) AND kind='refund')`;
 const writes=[db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
  SELECT ?,id,?,?,'service_receipt',revision,?,?,? FROM rewards_memberships WHERE id=? AND revision=? AND ${adminGuard} AND ${guard}${migrationRun?' AND '+migrationClaimGuard('rewards_memberships'):''}`)
  .bind(id,`service-receipt:${receipt.id}`,hash,actor.id,at,'Allocate existing committed service receipt',service.member.id,member.revision,...actorArgs(actor),...(service.stay?[service.stay.id,service.stay_extras]:[]),...(service.booking?[service.extras_snapshot]:[]),...receiptFields.map(k=>source[k]),service.stay?.id||null,service.booking?.id||null,service.stay?.id||null,service.booking?.id||null,...(migrationRun?[migrationRun]:[])),
  db.prepare(`INSERT INTO rewards_receipt_imports(transaction_id,agreement_id,operation_id,source_hash,allocated_cents,snapshot)
   SELECT ?,?,id,?,?,? FROM rewards_operations WHERE id=?`).bind(receipt.id,service.agreement.id,hash,receipt.amount_cents,JSON.stringify({source,allocations}),id)
 ];
 const spendingPolicy=await rewardsConfig(db,occurred);
 for(const line of allocations){const qualifying=qualifyingCashLine(line,spendingPolicy);
  writes.push(db.prepare(`INSERT INTO rewards_receipt_allocations(id,transaction_id,line_key,amount_cents,qualifying)
   SELECT ?,?,?,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),receipt.id,line.key,line.paid_cents,Number(qualifying),id));
  if(qualifying)writes.push(db.prepare(`INSERT INTO rewards_spending_transactions(id,member_id,source_transaction_id,source_line,source_hash,kind,amount_cents,occurred_at,recorded_at)
   SELECT ?,member_id,?,?,?, ?,?,?,recorded_at FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),receipt.id,`${service.agreement.id}:${line.key}`,hash,line.service==='daycare'?'daycare':'boarding',line.paid_cents,occurred,id));
 }
 writes.push(db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data)
  SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,'{}',? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify({receipt_id:receipt.id,allocations}),id));
 try{const results=await db.batch(writes);return {status:results[0].meta.changes?'saved':'conflict',allocations:after};}catch(e){if(/UNIQUE|rewards_conflict/.test(e.message))return {status:'conflict'};throw e;}
}

async function awardCompletedStay(db,service,actor,now){
 const {stay,agreement,snapshot,payments,member}=service;if(!stay||stay.status!=='completed'||service.paid!==service.total)return {status:'waiting'};
 const source={agreement_id:agreement.id,agreement_hash:agreement.snapshot_hash,stay_id:stay.id,customer_id:stay.customer_id,charged_nights:stay.charged_nights,actual_checkout_at:stay.actual_checkout_at,payments:payments.map(receiptSnapshot)};
 const hash=await digest(source),old=await db.prepare('SELECT source_hash FROM rewards_stay_earning_commits WHERE stay_id=?').bind(stay.id).first();if(old){if(old.source_hash!==hash)fail('earned_service_changed_review_required');return {status:'saved',replayed:true};}
 const lastPayment=payments.reduce((latest,p)=>paidAt(p)>latest?paidAt(p):latest,'0001-01-01T00:00:00.000Z'),checkout=instant(new Date(stay.actual_checkout_at).toISOString()),earnedAt=checkout>lastPayment?checkout:lastPayment;
 if(earnedAt>now.toISOString())fail('future_service');
 if(snapshot.lines.some(l=>l.service==='monthly')){
  const months=Math.max(...snapshot.lines.filter(l=>l.service==='monthly').map(l=>l.quantity_units/10000));
  const start=Date.parse(stay.actual_checkin_at||stay.checkin+'T00:00:00+07:00');
  if(!Number.isFinite(start)||Date.parse(checkout)-start<months*30*86400000)fail('monthly_cycle_review_required');
 }
 const lines=snapshot.lines.filter(l=>l.service!=='extra').map(l=>({...l,earned_units:earnedStampUnits({size:l.size,tier:snapshot.tier,service:l.service,quantity_units:l.quantity_units,paid_cents:l.cash_cents,entitled_cents:l.entitled_cents,settled:true,completed:true,funding:l.funding},snapshot.config)}));
 const units=lines.reduce((n,l)=>n+l.earned_units,0);integer(units);const expiry=units?rewardsExpiry(earnedAt,snapshot.config).expires_exclusive:null,fresh=await db.prepare('SELECT revision FROM rewards_memberships WHERE id=?').bind(member.id).first(),id=crypto.randomUUID(),batchId=crypto.randomUUID();
 const receiptState=JSON.stringify(payments.map(p=>receiptFields.map(k=>p[k])));
 const writes=[db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
  SELECT ?,m.id,?,?,'service_earning',m.revision,?,?,? FROM rewards_memberships m WHERE m.id=? AND m.revision=? AND ${adminGuard}
  AND EXISTS(SELECT 1 FROM stays s WHERE s.id=? AND s.customer_id=m.customer_id AND s.status='completed' AND s.cancelled_at IS NULL AND s.actual_checkout_at=? AND ROUND(s.agreed_total*100)=? AND s.charged_nights=?)
  AND EXISTS(SELECT 1 FROM rewards_service_agreements r WHERE r.id=? AND r.snapshot_hash=? AND (r.booking_id IS NULL OR EXISTS(SELECT 1 FROM appointments a WHERE a.id=r.booking_id AND a.stay_id=? AND (a.cloud_revision=r.source_revision OR (a.cloud_revision IS NULL AND json_extract(r.snapshot,'$.legacy_null_revision')=1)))))
  AND NOT EXISTS(SELECT 1 FROM transactions WHERE stay_id=? AND kind='refund')
  AND (SELECT json_group_array(json_array(id,customer_id,kind,payment_type,CAST(ROUND(amount*100) AS INTEGER),occurred_on,received_time)) FROM(SELECT id,customer_id,kind,payment_type,amount,occurred_on,received_time FROM transactions WHERE ((stay_id=?) OR (? IS NOT NULL AND deposit_appointment_id=?)) AND auto_stay=0 AND kind='income' AND payment_type IN('deposit','checkin','additional'${snapshot.pass_checkout?",'checkout'":''}) ORDER BY occurred_on,COALESCE(received_time,''),id))=?`)
  .bind(id,`service-earning:${stay.id}`,hash,actor.id,now.toISOString(),'Completed service and full payment verified',member.id,fresh.revision,...actorArgs(actor),stay.id,stay.actual_checkout_at,service.boarding_total,stay.charged_nights,agreement.id,agreement.snapshot_hash,stay.id,stay.id,stay.id,service.booking?.id||null,service.booking?.id||null,receiptState),
  db.prepare(`INSERT INTO rewards_stay_earning_commits(stay_id,agreement_id,operation_id,awarded_units,source_hash,earned_at,snapshot)
   SELECT ?,?,id,?,?,?,? FROM rewards_operations WHERE id=?`).bind(stay.id,agreement.id,units,hash,earnedAt,JSON.stringify({source,lines}),id)
 ];
 if(units){writes.push(
  db.prepare(`INSERT INTO rewards_stamp_batches(id,member_id,issued_operation_id,source_reference,earned_at,expires_at) SELECT ?,member_id,id,?,?,? FROM rewards_operations WHERE id=?`).bind(batchId,`stay:${stay.id}`,earnedAt,expiry,id),
  db.prepare(`INSERT INTO rewards_stamp_transactions(id,operation_id,batch_id,kind,delta_units,reference) SELECT ?,id,?,'earn',?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),batchId,units,`stay:${stay.id}`,id),
  db.prepare(`INSERT INTO rewards_notifications(id,member_id,event_key,kind,payload,recorded_at) SELECT ?,member_id,?,'stamp_earned',?,recorded_at FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),`stay-earned:${stay.id}`,JSON.stringify({units,earned_at:earnedAt,expires_at:expiry}),id)
 );}
 writes.push(db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,'{}',? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify({units,lines}),id));
 try{const result=await db.batch(writes);return {status:result[0].meta.changes?'saved':'conflict',awarded_units:units};}catch(e){if(/UNIQUE|rewards_conflict/.test(e.message))return {status:'conflict'};throw e;}
}

async function reconcile(db,target,actor,now,migrationRun=null){
 await requireAdmin(db,actor);const {preparePassEarning}=await import('./pass_earning.mjs');const pass=await preparePassEarning(db,target,actor,now);if(pass.status==='conflict')return pass;const service=await loadRewardService(db,target);if(service.status!=='ready')return service;
 if(migrationRun)await requireMigrationScope(db,service.member.id,migrationRun,service.payments.map(paidAt));
 let before=service.snapshot.lines.map(()=>0);for(const payment of service.payments){const result=await importReceipt(db,service,payment,before,actor,now,migrationRun);if(result.status==='conflict')return result;before=result.allocations;}
 return {status:'ready',spending_imported:true,earning:await awardCompletedStay(db,service,actor,now)};
}

export const reconcileServiceRewards=(db,target,actor,now=new Date())=>reconcile(db,target,actor,now);
export const reconcileHistoricalService=(db,target,actor,planHash,now=new Date())=>reconcile(db,target,actor,now,planHash);
