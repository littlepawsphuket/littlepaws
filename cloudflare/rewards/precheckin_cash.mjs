import {fail} from './rules.mjs';
// Internal evidence reader; the calling staff route checks access. No writes.
export async function bookingRewardRefunds(db,bookingId,price){
 if(!price?.rewards_redemption)return null;
 let rows;try{rows=(await db.prepare(`SELECT r.id,r.transaction_id,r.direction,r.amount_cents,t.customer_id,t.kind,t.stay_id,t.deposit_appointment_id,t.payment_type,t.occurred_on,t.received_time,a.customer_id owner
 FROM rewards_booking_cash_records r JOIN transactions t ON t.id=r.transaction_id JOIN appointments a ON a.id=r.booking_id WHERE r.booking_id=? ORDER BY r.rowid`).bind(bookingId).all()).results;}
 catch(e){if(/no such table.*rewards_booking_cash_records/i.test(e.message)&&!price.booking_cash_adjustment_cents)return null;throw e;}
 if(!rows.length){if(price.booking_cash_adjustment_cents)fail('cash_source_review_required');return null;}
 if(rows.some(r=>r.direction!=='refund'||r.kind!=='refund'||r.customer_id!==r.owner||r.stay_id!==null||r.deposit_appointment_id!==null||r.payment_type!==''))fail('cash_source_review_required');
 const refunded=rows.reduce((n,r)=>n+r.amount_cents,0);if(!Number.isSafeInteger(refunded)||refunded<=0||price.booking_cash_adjustment_cents!==-refunded)fail('cash_source_review_required');
 if(!await db.prepare('SELECT 1 FROM rewards_schema_versions WHERE version=8').first())fail('migration_required');
 return {refunded_cents:refunded,history:rows.map(r=>({id:r.id,transaction_id:r.transaction_id,amount_cents:r.amount_cents,occurred_on:r.occurred_on,received_time:r.received_time}))};
}
export function rewardRefundHandoff(db,bookingId,marker,refund,actor){
 if(!refund)return [];
 return [db.prepare(`INSERT INTO rewards_booking_cash_handoffs(booking_id,stay_id,refunded_cents,snapshot,recorded_at,actor_id)
 SELECT ?,s.id,?,?,?,? FROM stays s WHERE s.create_key=?`).bind(bookingId,refund.refunded_cents,JSON.stringify(refund),new Date().toISOString(),actor.id,marker),
 db.prepare(`UPDATE transactions SET stay_id=(SELECT stay_id FROM rewards_booking_cash_handoffs WHERE booking_id=?) WHERE id IN(SELECT transaction_id FROM rewards_booking_cash_records WHERE booking_id=?) AND EXISTS(SELECT 1 FROM stays WHERE create_key=?)`).bind(bookingId,bookingId,marker),
 db.prepare(`INSERT INTO rewards_audit_logs(id,member_id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,r.member_id,'refund_handoff','Attach previously refunded cash at check-in; no new money',h.actor_id,h.recorded_at,h.snapshot,json_object('booking_id',h.booking_id,'stay_id',h.stay_id,'refunded_cents',h.refunded_cents) FROM rewards_booking_cash_handoffs h JOIN rewards_redemptions r ON r.booking_id=h.booking_id JOIN stays s ON s.id=h.stay_id WHERE h.booking_id=? AND s.create_key=?`).bind(crypto.randomUUID(),bookingId,marker)];
}
