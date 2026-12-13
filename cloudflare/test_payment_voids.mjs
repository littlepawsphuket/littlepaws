import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {removeStayPayment,cancelStay,receiveStayPayment} from './stay_payments.mjs';
import {staySummary} from './stay_summary.mjs';
import {createCheckinTimelineLinks} from './care_staff.mjs';
import {loadRewardService} from './rewards/service_earning.mjs';
const source=await readFile(process.argv[2],'utf8');
for(const operation of ['delete','cancel']){
 const sql=new DatabaseSync(':memory:');sql.exec(source);sql.exec('PRAGMA foreign_keys=ON');
 const db={prepare(q){let a=[];return{bind(...v){a=v;return this;},async first(){return sql.prepare(q).get(...a)||null;},async all(){return /^\s*(SELECT|WITH|PRAGMA)/i.test(q)?{results:sql.prepare(q).all(...a)}:{meta:{changes:sql.prepare(q).run(...a).changes}};},async run(){return this.all();}};},async batch(rows){sql.exec('BEGIN');try{const out=[];for(const r of rows)out.push(await r.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
 const actor={id:1,email:sql.prepare('SELECT email FROM staff_access_identities WHERE user_id=1 LIMIT 1').get().email};
 const stay=sql.prepare(`SELECT s.id FROM stays s JOIN transactions t ON t.stay_id=s.id JOIN rewards_receipt_imports r ON r.transaction_id=t.id
   WHERE s.status='checked_in' AND s.cancelled_at IS NULL AND NOT EXISTS(SELECT 1 FROM stay_pass_stay_cash_records p WHERE p.stay_id=s.id) LIMIT 1`).get();assert(stay);
 const id=stay.id,p=sql.prepare("SELECT *,ROUND(amount*100) cents FROM transactions WHERE stay_id=? AND amount>0 AND payment_type IN('deposit','checkin','additional') ORDER BY id LIMIT 1").get(id);
 const before=await staySummary(db,id),imports=sql.prepare('SELECT COUNT(*) n FROM rewards_receipt_imports').get().n,points=sql.prepare('SELECT SUM(delta_units) n FROM rewards_stamp_transactions').get().n;
 const form={requestKey:'f'.repeat(32),reason:'Isolated regression test',paymentKey:p.payment_key,amountCents:p.cents,occurredOn:p.occurred_on,receivedTime:p.received_time,paymentType:p.payment_type};
 assert.equal(await removeStayPayment(db,id,p.id,form,{id:999999,email:'nobody@example.test'}),'forbidden');
 const apply=()=>operation==='delete'?removeStayPayment(db,id,p.id,form,actor):cancelStay(db,id,{reason:'Isolated regression test'},actor);
 const linked=sql.prepare('SELECT id,status,cloud_revision FROM appointments WHERE stay_id=? ORDER BY id').all(id);
 const otherBookings=sql.prepare('SELECT id,status,cloud_revision FROM appointments WHERE stay_id IS NOT ? ORDER BY id').all(id);
 if(operation==='cancel'){
  assert(linked.length);
  assert.equal(await cancelStay(db,id,{reason:'Unauthorized test'},{id:999999,email:'nobody@example.test'}),'forbidden');
  sql.exec(`CREATE TRIGGER test_cancel_rollback BEFORE UPDATE OF status ON stays WHEN NEW.status='cancelled' BEGIN SELECT RAISE(ABORT,'test_rollback');END;`);
  await assert.rejects(apply,/test_rollback/);
  assert.deepEqual(sql.prepare('SELECT id,status,cloud_revision FROM appointments WHERE stay_id=? ORDER BY id').all(id),linked);
  assert.equal(sql.prepare('SELECT amount FROM transactions WHERE id=?').get(p.id).amount,p.amount);
  sql.exec('DROP TRIGGER test_cancel_rollback');
 }
 assert.equal(await apply(),operation==='delete'?'deleted':'cancelled');
 if(operation==='cancel'){
  const cancelledBookings=sql.prepare('SELECT id,status,cloud_revision FROM appointments WHERE stay_id=? ORDER BY id').all(id);
  assert(cancelledBookings.every(b=>b.status==='cancelled'));
  assert(cancelledBookings.every(b=>b.cloud_revision!==linked.find(x=>x.id===b.id).cloud_revision));
  assert.deepEqual(sql.prepare('SELECT id,status,cloud_revision FROM appointments WHERE stay_id IS NOT ? ORDER BY id').all(id),otherBookings);
 }
 const auditCount=sql.prepare('SELECT COUNT(*) n FROM stay_payment_deletions').get().n,spendCount=sql.prepare('SELECT COUNT(*) n FROM rewards_spending_transactions').get().n;
 assert.equal(await apply(),operation==='delete'?'deleted':'cancelled');assert.equal(sql.prepare('SELECT COUNT(*) n FROM stay_payment_deletions').get().n,auditCount);assert.equal(sql.prepare('SELECT COUNT(*) n FROM rewards_spending_transactions').get().n,spendCount);
 assert.equal(sql.prepare('SELECT amount FROM transactions WHERE id=?').get(p.id).amount,0);assert.equal(sql.prepare('SELECT COUNT(*) n FROM rewards_receipt_imports').get().n,imports);assert.equal(sql.prepare('SELECT SUM(delta_units) n FROM rewards_stamp_transactions').get().n,points);
 const after=await staySummary(db,id);assert(!after.payments.some(r=>r.id===p.id));assert(after.payment_deletions.some(d=>d.reason===form.reason));
 if(operation==='delete'){
  assert.equal(after.paid_cents,before.paid_cents-p.cents);assert.equal(after.due_cents,before.due_cents+p.cents);
  const service=await loadRewardService(db,{stayId:id});assert.equal(service.status,'ready');assert(!service.payments.some(r=>r.id===p.id));
  await createCheckinTimelineLinks(db,id,actor);const links=sql.prepare('SELECT dog_id,token FROM care_share_links WHERE stay_id=? ORDER BY dog_id').all(id);assert.equal(links.length,after.dogs.length);assert(links.every(l=>/^[\w-]{43}$/.test(l.token)));
  await createCheckinTimelineLinks(db,id,actor);assert.deepEqual(sql.prepare('SELECT dog_id,token FROM care_share_links WHERE stay_id=? ORDER BY dog_id').all(id),links);
  assert.equal(await receiveStayPayment(db,id,{amountCents:p.cents,paymentDate:new Date(Date.now()+7*3600000).toISOString().slice(0,10),receivedTime:'00:00',key:'e'.repeat(32)},actor),'saved');
 }else{assert.equal(after.status,'cancelled');assert.equal(after.due_cents,0);await createCheckinTimelineLinks(db,id,actor);}
 assert.equal(sql.prepare('PRAGMA foreign_key_check').all().length,0);assert.equal(sql.prepare('PRAGMA integrity_check').get().integrity_check,'ok');sql.close();
}
console.log('Payment void/cancel passed on isolated current snapshot: immutable receipt identities, audited zeroing, spending reversals, unchanged points, replay/auth guards, replacement receipt, Timeline link creation and stable tokens, FK/integrity.');
