import {adminGuard, actorArgs} from './stay_pass/repository.mjs';

export async function cancelBooking(db, id, actor, input) {
  if (!actor?.is_admin || !actor.email) return 403;
  const {mode, paid, refund, customer, revision, reason} = input || {};
  if (![id,customer].every(n=>Number.isSafeInteger(n)&&n>0) ||
      !['keep','refund','credit'].includes(mode) ||
      !Number.isSafeInteger(paid) || paid<0 || (!paid && mode!=='keep') ||
      !Number.isSafeInteger(refund) || (mode==='refund' ? refund<=0 || refund>paid : refund!==0) ||
      (revision!==null && typeof revision!=='string') ||
      typeof reason!=='string' || !reason.trim() || reason.length>300) return 400;

  // Only the winning update can authorize dependent writes in this atomic batch.
  const token=crypto.randomUUID(), now=new Date().toISOString();
  const local=new Date(Date.now()+7*3600000).toISOString();
  const audit=JSON.stringify({cancelled:now,actor:actor.id,mode,paid,refund,reason});
  const writes=[db.prepare(`UPDATE appointments AS a SET status='cancelled',cloud_revision=?,note=note||char(10)||?
    WHERE a.id=? AND a.customer_id=? AND a.cloud_revision IS ? AND a.status='pending'
    AND a.stay_id IS NULL AND ${adminGuard}
    AND EXISTS(SELECT 1 FROM customers WHERE id=a.customer_id AND archived=0)
    AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_links WHERE booking_id=a.id)
    AND NOT EXISTS(SELECT 1 FROM rewards_booking_cash_records WHERE booking_id=a.id)
    AND NOT EXISTS(SELECT 1 FROM boarding_charges WHERE appointment_id=a.id AND
      (json_type(details,'$.rewards_redemption') IS NOT NULL OR COALESCE(json_extract(details,'$.booking_cash_adjustment_cents'),0)<>0))
    AND NOT EXISTS(SELECT 1 FROM transactions t WHERE t.deposit_appointment_id=a.id AND t.amount>0 AND
      (t.kind!='income' OR t.payment_type!='deposit' OR t.customer_id IS NOT a.customer_id OR t.stay_id IS NOT NULL
       OR t.payment_method='advance' OR EXISTS(SELECT 1 FROM customer_advance_lots WHERE source_transaction_id=t.id)
       OR EXISTS(SELECT 1 FROM customer_advance_applications WHERE transaction_id=t.id)))
    AND (SELECT COALESCE(SUM(ROUND(amount*100)),0) FROM transactions WHERE deposit_appointment_id=a.id)=?`)
    .bind(token,audit,id,customer,revision,...actorArgs(actor),paid)];
  const winner="FROM appointments WHERE id=? AND cloud_revision=? AND status='cancelled'";
  if(mode==='refund'){
    writes.push(db.prepare(`INSERT INTO transactions(occurred_on,received_time,kind,category,description,amount,customer_id,deposit_appointment_id,payment_key,note)
      SELECT ?,?,'refund','ค่าฝากเลี้ยง','คืนมัดจำ '||COALESCE(booking_number,id),?/100.0,customer_id,id,?,? ${winner}`)
      .bind(local.slice(0,10),local.slice(11,16),refund,token,reason,id,token));
  }
  if(mode==='credit'){
    // Preserve each original receipt as the source of one advance lot.
    const sources=`FROM transactions t WHERE t.deposit_appointment_id=? AND t.amount>0 AND EXISTS(SELECT 1 ${winner})`;
    const args=[id,id,token];
    writes.push(
      db.prepare(`INSERT INTO customer_advance_accounts(customer_id) SELECT customer_id ${winner} ON CONFLICT(customer_id) DO NOTHING`).bind(id,token),
      db.prepare(`INSERT INTO customer_advance_operations(id,customer_id,actor_id,request_key,request_hash,kind,reason,created_at,expected_revision,snapshot)
        SELECT ?||':'||t.id,t.customer_id,?,?||':'||t.id,?,'retain',?,?,
        (SELECT revision FROM customer_advance_accounts WHERE customer_id=t.customer_id),
        json_object('bookingId',t.deposit_appointment_id,'transactionId',t.id,'amountCents',ROUND(t.amount*100)) ${sources}`)
        .bind(token,actor.id,token,token,reason,now,...args),
      db.prepare(`INSERT INTO customer_advance_lots(id,customer_id,source_transaction_id,source_booking_id,initial_cents,created_at)
        SELECT ?||':'||t.id,t.customer_id,t.id,t.deposit_appointment_id,ROUND(t.amount*100),? ${sources}`).bind(token,now,...args),
      db.prepare(`INSERT INTO customer_advance_ledger(id,operation_id,customer_id,lot_id,delta_cents,created_at)
        SELECT id,id,customer_id,id,initial_cents,created_at FROM customer_advance_lots WHERE source_booking_id=? AND id LIKE ?`).bind(id,token+':%'),
      db.prepare(`UPDATE customer_advance_operations SET result=json_object('status','saved','operationId',id,'kind',kind,
        'customerId',customer_id,'amountCents',json_extract(snapshot,'$.amountCents'),'balanceCents',
        (SELECT balance_cents FROM customer_advance_accounts WHERE customer_id=?)) WHERE customer_id=? AND id LIKE ?`).bind(customer,customer,token+':%')
    );
  }
  const [update]=await db.batch(writes);
  return update.meta.changes===1 ? 200 : 409;
}
