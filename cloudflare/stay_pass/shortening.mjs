import {reviewedSettlement,regularAdoptionWrites} from './regular_extension.mjs';
import {operationMembers,bumpMembers,serviceUsage} from './multi_pass.mjs';
import {quotePassCheckout,checkoutState} from './checkout.mjs';
import {bookingSettlement} from './settlement.mjs';
import {adminGuard,actorArgs,digest} from './repository.mjs';
import {fail} from './rules.mjs';
const local=value=>new Date(Date.parse(value)+7*3600000).toISOString();

export async function quotePassShortening(db,input,actor,now=new Date()){
 if(!input||Object.keys(input).some(k=>!['stayId','checkout','checkoutTime'].includes(k))||!Number.isSafeInteger(input.stayId)||!/^\d{4}-\d{2}-\d{2}$/.test(input.checkout||'')||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(input.checkoutTime||''))fail('invalid_shortening');
 const q=await quotePassCheckout(db,{stayId:input.stayId,actualCheckoutAt:input.checkout+'T'+input.checkoutTime+':00+07:00'},actor,now),s=q.settlement;
 if(q.agreement_snapshot.service!=='overnight')fail('shortening_service_review_required');
 if(Date.parse(q.timing.actual_checkout_at)<=now.getTime()||Date.parse(q.timing.actual_checkout_at)>=Date.parse(q.original_agreement.checkout_at)||q.timing.quantity100>q.original_agreement.quantity100||s.extra_covered_units||s.rows.some(r=>r.after_units>r.before_units)||s.cash_cents===null||s.cash_cents>s.original_cash_cents)fail('invalid_shortening');
 const preview={status:'ready',review:q,old_checkout:local(q.original_agreement.checkout_at).slice(0,10),old_checkout_time:local(q.original_agreement.checkout_at).slice(11,16),checkout:input.checkout,checkout_time:input.checkoutTime,old_total_cents:s.original_cash_cents,total_cents:s.cash_cents,refund_review_cents:s.refund_review_cents,due_cents:s.balance_cents};
 return {...preview,quote_hash:await digest(preview)};
}

// Planned return only. Does not check out, receive/refund cash or award points.
export async function confirmPassShortening(db,input,actor,now=new Date()){
 if(!Number.isSafeInteger(actor?.id)||typeof actor.email!=='string'||!await db.prepare(`SELECT 1 WHERE ${adminGuard}`).bind(...actorArgs(actor)).first())fail('forbidden');
 if(!input||Object.keys(input).some(k=>!['stayId','checkout','checkoutTime','key','quoteHash','reason','confirmed'].includes(k))||input.confirmed!==true||!/^[a-f0-9]{32}$/.test(input.key||'')||!/^[a-f0-9]{64}$/.test(input.quoteHash||'')||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>500)fail('invalid_shortening');
 const key=actor.id+':shortening:'+input.key,hash=await digest(input);
 async function replay(){const row=await db.prepare('SELECT request_hash,result FROM stay_pass_operations WHERE actor_id=? AND request_key=?').bind(actor.id,key).first();if(!row)return null;if(row.request_hash!==hash)fail('idempotency_conflict');return {...JSON.parse(row.result),replayed:true};}
 const prior=await replay();if(prior)return prior;
 const preview=await quotePassShortening(db,{stayId:input.stayId,checkout:input.checkout,checkoutTime:input.checkoutTime},actor,now),q=preview.review,s=q.settlement;
 if(preview.quote_hash!==input.quoteHash)fail('shortening_confirmation_required');if(s.blockers.length)fail(s.blockers[0]);
 const settlement=bookingSettlement({baseUnits:q.timing.quantity100/25*s.rows.length,latePercent:q.timing.late_percent,dogs:s.rows.map(r=>({id:r.dog_id,name:r.name,nightly_rate_cents:r.regular_rate_cents})),availableUnits:s.rows.reduce((n,r)=>n+r.after_covered_units,0),service:'overnight',allocations:s.rows.map(r=>({dog_id:r.dog_id,credit_units:r.after_covered_units}))});
 reviewedSettlement(settlement,q);
 const agreement={...q.agreement_snapshot,pass_sources:q.pass_sources??q.agreement_snapshot.pass_sources,pass_usage:await serviceUsage(db,q.booking_id,q.pass_sources??[{id:q.pass_id,pass_number:q.pass_number}],{extra:s.extra_lines,restore:s.restore_lines}),checkout_at:q.timing.actual_checkout_at,declared_quantity:q.timing.quantity100/100,settlement,booking_cash_total_cents:s.cash_cents};
 const op=crypto.randomUUID(),at=now.toISOString(),byLot=new Map();
 for(const line of s.restore_lines){const value=byLot.get(line.lot_id)||{id:crypto.randomUUID(),lot_id:line.lot_id,units:0,dogs:[]};value.units+=line.units;value.dogs.push({dog_id:line.dog_id,units:line.units});byLot.set(line.lot_id,value);}
 const lines=[...byLot.values()],entry={operation_id:op,created_at:at,actor_id:actor.id,reason:input.reason.trim(),before:{checkout:preview.old_checkout,time:preview.old_checkout_time,total_cents:s.original_cash_cents},after:{checkout:input.checkout,time:input.checkoutTime,total_cents:s.cash_cents},restored_units:s.restored_units,expired_restored_units:s.expired_restored_units,remaining_after_units:s.remaining_after_units,available_after_units:s.available_after_units,refund_review_cents:s.refund_review_cents};
 try{const results=await db.batch([
  db.prepare(`INSERT INTO stay_pass_operations(id,pass_id,actor_id,request_key,request_hash,expected_revision,kind,reason,created_at)
   SELECT ?,p.id,?,?,?,p.revision,'stay_shortening',?,? FROM stay_passes p JOIN stay_pass_booking_links b ON b.pass_id=p.id JOIN stay_pass_checkin_commits c ON c.booking_id=b.booking_id JOIN stays st ON st.id=c.stay_id
   WHERE st.id=? AND p.revision=? AND st.status='checked_in' AND st.cancelled_at IS NULL AND st.actual_checkout_at IS NULL AND ${adminGuard} AND (${checkoutState})=? ON CONFLICT(actor_id,request_key) DO NOTHING`).bind(op,actor.id,key,hash,input.reason.trim(),at,input.stayId,q.pass_revision,...actorArgs(actor),input.stayId,q.source_state),
  ...await operationMembers(db,op,q.pass_sources??[{id:q.pass_id,revision:q.pass_revision}]),
  db.prepare(`INSERT INTO stay_pass_credit_transactions(id,operation_id,pass_id,lot_id,kind,delta_units,delta_reserved,delta_refund_held,before_units,after_units,before_reserved,after_reserved,before_refund_held,after_refund_held,booking_id,stay_id,recorded_at)
   SELECT j.value->>'id',o.id,l.pass_id,l.id,'credit_restoration',j.value->>'units',0,0,l.remaining_units,l.remaining_units+(j.value->>'units'),l.reserved_units,l.reserved_units,l.refund_held_units,l.refund_held_units,?,?,o.created_at FROM stay_pass_operations o CROSS JOIN json_each(?) j JOIN stay_pass_credit_lots l ON l.id=j.value->>'lot_id' WHERE o.id=?`).bind(q.booking_id,input.stayId,JSON.stringify(lines),op),
  db.prepare(`INSERT INTO stay_pass_booking_credit_events(id,operation_id,ledger_id,pass_id,lot_id,booking_id,dog_id,reserved_delta,consumed_delta,recorded_at)
   SELECT lower(hex(randomblob(16))),t.operation_id,t.id,t.pass_id,t.lot_id,t.booking_id,d.value->>'dog_id',0,-(d.value->>'units'),t.recorded_at FROM stay_pass_credit_transactions t JOIN json_each(?) j ON j.value->>'id'=t.id CROSS JOIN json_each(j.value->'dogs') d WHERE t.operation_id=?`).bind(JSON.stringify(lines),op),
  db.prepare(`INSERT INTO stay_pass_stay_adjustments(id,stay_id,sequence,quote_hash,snapshot,after_snapshot,before_total_cents,total_cents,quantity100,checkout_day,checkout_at,restored_units,created_at)
   SELECT id,?,1+COALESCE((SELECT MAX(sequence) FROM (SELECT stay_id,sequence FROM stay_pass_stay_extensions UNION ALL SELECT stay_id,sequence FROM stay_pass_stay_adjustments) WHERE stay_id=?),0),?,?,?,?,?,?,?,?,?,created_at FROM stay_pass_operations WHERE id=?`).bind(input.stayId,input.stayId,preview.quote_hash,JSON.stringify(preview),JSON.stringify(agreement),s.original_cash_cents,s.cash_cents,q.timing.quantity100,input.checkout,q.timing.actual_checkout_at,s.restored_units,op),
  db.prepare(`UPDATE stays SET checkout=?,charged_nights=?/100.0,agreed_total=?/100.0,intake=json_set(intake,'$.pickup_time',?) WHERE id=? AND EXISTS(SELECT 1 FROM stay_pass_operations WHERE id=?)`).bind(input.checkout,q.timing.quantity100,s.cash_cents,input.checkoutTime,input.stayId,op),
  db.prepare(`UPDATE boarding_charges SET details=json_set(details,'$.base_days',?,'$.checkout',?,'$.checkout_time',?,'$.extra_minutes',?,'$.percent',?,'$.base_cents',?,'$.fee_cents',?,'$.stay_pass.pass_usage',json(?),'$.stay_pass.credit_units',?,'$.stay_pass.settlement',json(?),'$.stay_pass.planned_adjustment',json(?),'$.adjustments',json_insert(COALESCE(json_extract(details,'$.adjustments'),'[]'),'$[#]',json(?))) WHERE stay_id=? AND EXISTS(SELECT 1 FROM stay_pass_operations WHERE id=?)`).bind(q.timing.quantity100/100,input.checkout,input.checkoutTime,q.timing.extra_minutes,q.timing.late_percent,settlement.cash_cents-settlement.late_cash_cents,settlement.late_cash_cents,JSON.stringify(agreement.pass_usage),settlement.covered_units,JSON.stringify(settlement),JSON.stringify(entry),JSON.stringify(entry),input.stayId,op),
  db.prepare(`UPDATE stay_passes SET revision=revision+1,status=CASE WHEN status IN('active','fully_used') AND expires_at>? THEN CASE WHEN EXISTS(SELECT 1 FROM stay_pass_credit_lots WHERE pass_id=stay_passes.id AND remaining_units>0) THEN 'active' ELSE 'fully_used' END ELSE status END WHERE id=? AND EXISTS(SELECT 1 FROM stay_pass_operations WHERE id=?)`).bind(at,q.pass_id,op),
  ...await bumpMembers(db,op,q.pass_id),
  db.prepare(`INSERT INTO stay_pass_audit_logs(id,subject_type,subject_id,action,actor_id,recorded_at,reason,before_data,after_data,operation_id) SELECT ?,'stay',?,'stay_shortening',actor_id,created_at,reason,?,?,id FROM stay_pass_operations WHERE id=?`).bind(crypto.randomUUID(),String(input.stayId),JSON.stringify(q.original_agreement),JSON.stringify(entry),op),
  db.prepare(`UPDATE stay_pass_operations SET result=json_object('status','saved','id',?,'operationId',id,'restored_units',?,'remaining_units',?,'available_units',?,'total_cents',?,'refund_review_cents',?) WHERE id=?`).bind(input.stayId,s.restored_units,s.remaining_after_units,s.available_after_units,s.cash_cents,s.refund_review_cents,op)
 ]);return results[0].meta.changes===1?{...await replay(),replayed:false}:await replay()||{status:'conflict'};
 }catch(error){if(/UNIQUE constraint failed: stay_pass_stay_adjustments/.test(String(error)))return await replay()||{status:'conflict'};throw error;}
}
