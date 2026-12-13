import {savedBoardingPrice} from '../boarding_pricing.mjs';
import {requireAdmin} from './repository.mjs';
import {integer,fail} from './rules.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
import {normalizePayment} from '../stay_payments.mjs';
import {cashRefundSources} from '../stay_pass/booking_cash.mjs';
import {passBookingState} from '../stay_pass/booking_state.mjs';
async function access(db,actor){await requireAdmin(db,actor);if(!await db.prepare('SELECT 1 FROM rewards_schema_versions WHERE version=7').first())fail('migration_required');}
export const rewardsCashState=`SELECT json_object('booking',(${passBookingState}),
 'cancellation',(SELECT c.id FROM rewards_redemption_cancellations c JOIN rewards_redemptions r ON r.id=c.redemption_id WHERE r.booking_id=a.id ORDER BY c.rowid DESC LIMIT 1),
 'records',(SELECT json_group_array(json_array(r.id,r.transaction_id,r.direction,r.amount_cents,t.kind,ROUND(t.amount*100),t.customer_id,t.payment_key,t.stay_id,t.deposit_appointment_id)) FROM rewards_booking_cash_records r JOIN transactions t ON t.id=r.transaction_id WHERE r.booking_id=a.id)) state FROM appointments a WHERE a.id=?`;
export async function cancellationCashReview(db,bookingId,actor){
 await access(db,actor);integer(bookingId,1);
 const booking=await db.prepare(`SELECT a.*,r.member_id,c.id cancellation_id,c.snapshot cancellation_snapshot,m.revision FROM appointments a JOIN rewards_redemptions r ON r.booking_id=a.id JOIN rewards_memberships m ON m.id=r.member_id AND m.customer_id=a.customer_id JOIN rewards_redemption_cancellations c ON c.redemption_id=r.id WHERE a.id=? ORDER BY c.rowid DESC LIMIT 1`).bind(bookingId).first();
 if(!booking)fail('not_found');if(!['cancelled','pending'].includes(booking.status)||booking.stay_id!==null)fail('full_cancellation_required');
 const partial=booking.status==='pending';if(partial&&!await db.prepare('SELECT 1 FROM rewards_schema_versions WHERE version=8').first())fail('migration_required');
 const cancellation=JSON.parse(booking.cancellation_snapshot),charge=integer(Math.round(booking.agreed_total*100));if(charge!==cancellation.cash_after_cents)fail('cash_source_review_required');
 const originals=(await db.prepare("SELECT id,customer_id,kind,payment_type,ROUND(amount*100) cents,amount,stay_id FROM transactions WHERE deposit_appointment_id=? ORDER BY id").bind(bookingId).all()).results;
 if(originals.some(r=>r.customer_id!==booking.customer_id||r.kind!=='income'||r.payment_type!=='deposit'||r.stay_id!==null||!Number.isSafeInteger(r.cents)||r.cents<0||Math.abs(r.amount*100-r.cents)>.00001))fail('cash_source_review_required');
 const records=(await db.prepare(`SELECT r.*,t.kind,t.customer_id,t.stay_id,t.deposit_appointment_id,t.payment_type,t.payment_key,t.occurred_on,t.received_time,t.payment_method,t.reference,ROUND(t.amount*100) cents,o.request_key FROM rewards_booking_cash_records r JOIN transactions t ON t.id=r.transaction_id JOIN rewards_operations o ON o.id=r.id WHERE r.booking_id=? ORDER BY r.rowid`).bind(bookingId).all()).results;
 if(records.some(r=>r.customer_id!==booking.customer_id||r.stay_id!==null||r.deposit_appointment_id!==null||r.payment_type!==''||r.payment_key!==r.request_key||r.cents!==r.amount_cents||r.kind!==(r.direction==='receive'?'income':'refund')))fail('cash_source_review_required');
 const sources=(await db.prepare('SELECT s.* FROM rewards_cash_refund_sources s JOIN rewards_booking_cash_records r ON r.id=s.record_id WHERE r.booking_id=? ORDER BY r.rowid,s.transaction_id').bind(bookingId).all()).results;
 const receipts=[...originals.map(r=>({id:r.id,cents:r.cents})),...records.filter(r=>r.direction==='receive').map(r=>({id:r.transaction_id,cents:r.amount_cents}))],received=receipts.reduce((n,r)=>n+r.cents,0),refunded=records.filter(r=>r.direction==='refund').reduce((n,r)=>n+r.amount_cents,0),net=received-refunded;integer(net);
 if(sources.reduce((n,r)=>n+r.amount_cents,0)!==refunded||sources.some(s=>!receipts.some(r=>r.id===s.transaction_id)))fail('cash_source_review_required');
 for(const r of records.filter(r=>r.direction==='refund'))if(sources.filter(s=>s.record_id===r.id).reduce((n,s)=>n+s.amount_cents,0)!==r.amount_cents)fail('cash_source_review_required');
 for(const r of receipts)if(sources.filter(s=>s.transaction_id===r.id).reduce((n,s)=>n+s.amount_cents,0)>r.cents)fail('cash_source_review_required');
 if(partial){const price=await savedBoardingPrice(db,'booking',bookingId);if(!price?.rewards_redemption||(price.booking_cash_adjustment_cents||0)!==-refunded)fail('cash_source_review_required');}
 const state=(await db.prepare(rewardsCashState).bind(bookingId,bookingId).first()).state;
 const q={status:'ready',partial_booking:partial,booking_id:bookingId,booking_number:booking.booking_number,member_id:booking.member_id,member_revision:booking.revision,customer_id:booking.customer_id,cancellation_id:booking.cancellation_id,cancelled_at:cancellation.notified_at,charge_cents:charge,received_cents:received,refunded_cents:refunded,net_received_cents:net,due_cents:Math.max(0,charge-net),refund_due_cents:Math.max(0,net-charge),receipts,refund_sources:sources,source_state:state,history:records.map(r=>({direction:r.direction,amount_cents:r.amount_cents,occurred_on:r.occurred_on,received_time:r.received_time,method:r.payment_method,evidence:r.reference}))};
 return {...q,quote_hash:await digest(q)};
}
export async function recordCancellationCash(db,input,actor,now=new Date()){
 await access(db,actor);if(!input||input.reviewed!==true||!['receive','refund'].includes(input.direction)||!['cash','transfer','card','other'].includes(input.method)||!/^[a-f0-9]{32}$/.test(input.key||'')||!/^[a-f0-9]{64}$/.test(input.quote_hash||'')||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>800||typeof input.evidence!=='string'||!input.evidence.trim()||input.evidence.length>1000)fail('invalid_request');
 const payment=normalizePayment({amountCents:input.amount_cents,paymentDate:input.payment_date,receivedTime:input.received_time,key:input.key},now);if(!payment)fail('invalid_payment');
 const hash=await digest(input),key=`rewards-cash:${actor.id}:${input.key}`;
 async function replay(){const row=await db.prepare('SELECT id,request_hash FROM rewards_operations WHERE request_key=?').bind(key).first();if(!row)return null;if(row.request_hash!==hash)fail('idempotency_conflict');return {status:'saved',operation_id:row.id,replayed:true};}
 const prior=await replay();if(prior)return prior;const q=await cancellationCashReview(db,input.booking_id,actor);if(q.quote_hash!==input.quote_hash)fail('redemption_quote_changed');
 if(q.partial_booking&&input.direction!=='refund')fail('use_booking_deposit');
 if(input.amount_cents>(input.direction==='receive'?q.due_cents:q.refund_due_cents))fail('cash_amount_exceeded');
 const paidAt=Date.parse(input.payment_date+'T'+payment.paidAt+':00+07:00');if(paidAt>now.getTime()||paidAt<Math.floor(Date.parse(q.cancelled_at)/60000)*60000)fail('invalid_payment_time');
 const sources=input.direction==='refund'?cashRefundSources(q.receipts,q.refund_sources,input.amount_cents):[],id=crypto.randomUUID(),at=now.toISOString();
 const writes=[db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
 SELECT ?,m.id,?,?,'booking_cash',m.revision,?,?,? FROM rewards_memberships m JOIN appointments a ON a.customer_id=m.customer_id WHERE m.id=? AND m.revision=? AND a.id=? AND (a.status='cancelled' OR (a.status='pending' AND ?='refund')) AND a.stay_id IS NULL AND ${adminGuard} AND (${rewardsCashState})=?`).bind(id,key,hash,actor.id,at,input.reason.trim(),q.member_id,q.member_revision,q.booking_id,input.direction,...actorArgs(actor),q.booking_id,q.booking_id,q.source_state),
 db.prepare(`INSERT INTO transactions(occurred_on,kind,category,description,amount,customer_id,payment_method,reference,payment_type,payment_key,received_time) SELECT ?,?,'ค่าฝากเลี้ยง',?,?/100.0,?,?,?,'',request_key,? FROM rewards_operations WHERE id=?`).bind(input.payment_date,input.direction==='refund'?'refund':'income',input.direction==='refund'?'คืนเงินยกเลิกจอง Rewards':'รับค่าบริการยกเลิกจอง Rewards',input.amount_cents,q.customer_id,input.method,input.evidence.trim(),payment.paidAt,id),
 db.prepare(`INSERT INTO rewards_booking_cash_records(id,booking_id,cancellation_id,transaction_id,direction,amount_cents,snapshot,recorded_at) SELECT o.id,?,?,t.id,?,?,?,o.recorded_at FROM rewards_operations o JOIN transactions t ON t.payment_key=o.request_key WHERE o.id=?`).bind(q.booking_id,q.cancellation_id,input.direction,input.amount_cents,JSON.stringify(q),id)];
 if(q.partial_booking)writes.push(db.prepare(`UPDATE boarding_charges SET details=json_set(details,'$.booking_cash_adjustment_cents',?) WHERE appointment_id=? AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)`).bind(-q.refunded_cents-input.amount_cents,q.booking_id,id));
 for(const source of sources)writes.push(db.prepare('INSERT INTO rewards_cash_refund_sources(record_id,transaction_id,amount_cents) SELECT id,?,? FROM rewards_operations WHERE id=?').bind(source.transaction_id,source.amount_cents,id));
 writes.push(db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify(q),JSON.stringify({direction:input.direction,amount_cents:input.amount_cents,sources,evidence:input.evidence.trim()}),id));
 const result=await db.batch(writes);return result[0].meta.changes?{status:'saved',operation_id:id}:await replay()||{status:'conflict'};
}
export async function memberCancellationCash(db,memberId,actor){
 await access(db,actor);integer(memberId,1);const rows=(await db.prepare(`SELECT a.id FROM appointments a JOIN rewards_redemptions r ON r.booking_id=a.id WHERE r.member_id=? AND a.status IN('cancelled','pending') AND a.stay_id IS NULL AND EXISTS(SELECT 1 FROM rewards_redemption_cancellations c WHERE c.redemption_id=r.id) ORDER BY a.id DESC LIMIT 50`).bind(memberId).all()).results;
 const items=[];for(const row of rows)items.push(await cancellationCashReview(db,row.id,actor));return {status:'ready',items};
}
