import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {cloudSnapshot} from '../cloud_backup.mjs';
import {storedArchive} from '../portable_archive.mjs';
import {DatabaseSync} from 'node:sqlite';
import {redemptionFixtureSql} from './test_redemptions.mjs';
import {sqliteAdapter} from './test_rewards.mjs';
import {enrollMember,adjustStamps} from './repository.mjs';
import {saveBooking} from '../booking_writes.mjs';
import {quoteRedemption,redeemBooking,quoteRedemptionCancellation,cancelRedemption} from './redemptions.mjs';
import {cancellationCashReview,recordCancellationCash,memberCancellationCash} from './cancellation_cash.mjs';
import {reconcileServiceRewards} from './service_earning.mjs';
import {rewardsRoute} from './routes.mjs';
export const cashFixtureSql=redemptionFixtureSql+' ALTER TABLE transactions ADD COLUMN reference TEXT; ALTER TABLE transactions ADD COLUMN receipt TEXT DEFAULT \'\';';
const actor={id:1,email:'admin@example.test',is_admin:1},key=()=>crypto.randomUUID().replaceAll('-',''),now=new Date('2026-11-28T12:00:00Z'),late=new Date('2026-12-15T10:00:00Z');
export async function cancellationCashTests(db){
 const member=(await enrollMember(db,1,actor,new Date('2026-11-01T03:00:00Z'))).member.id;
 await adjustStamps(db,{member_id:member,expected_revision:0,delta_units:1500000,key:key(),reason:'Synthetic cash-cancellation test'},actor,now);
 async function make(paid=0,dogs=[{id:3,rate:40000}]){
  const form={customerId:1,service:'overnight',checkin:'2026-12-20',checkout:'2026-12-22',checkinTime:'10:00',checkoutTime:'10:00',quantity100:200,discountCents:0,dogs,note:'Synthetic mixed cancellation',pricingVersion:1,wholeBaht:false,key:key()};let booking=await saveBooking(db,null,form,actor,true);if(booking.status==='warning')booking=await saveBooking(db,null,{...form,warningToken:booking.token},actor,true);assert.equal(booking.status,'created');
  const input={member_id:member,booking_id:booking.id,lines:[{dog_id:3,nights:1}]},q=await quoteRedemption(db,input,actor,now);await redeemBooking(db,{...input,key:key(),quote_hash:q.quote_hash,reason:'Reviewed',reviewed:true},actor,now);
  if(paid){await db.prepare("INSERT INTO transactions(amount,kind,customer_id,payment_type,occurred_on,received_time,deposit_appointment_id) VALUES(?,'income',1,'deposit','2026-11-28','12:00',?)").bind(paid/100,booking.id).run();await reconcileServiceRewards(db,{bookingId:booking.id},actor,now);}
  return booking.id;
 }
 async function cancel(bookingId,dogIds=[3],cause='customer',at=late){const input={member_id:member,booking_id:bookingId,dog_ids:dogIds,cause,notified_at:at.toISOString()},q=await quoteRedemptionCancellation(db,input,actor,at);const request={...input,key:key(),quote_hash:q.quote_hash,reason:'Reviewed cash/stamp cancellation',reviewed:true};assert.equal((await cancelRedemption(db,request,actor,at)).status,'saved');return q;}
 const booking=await make(30000),before=(await db.prepare('SELECT COUNT(*) n FROM transactions').first()).n,q=await cancel(booking);assert.equal(q.cash_fee_cents,20000);assert.equal(q.cash_refund_due_cents,10000);assert.equal(q.returned_units,75000);assert.equal((await db.prepare('SELECT COUNT(*) n FROM transactions').first()).n,before);
 assert.equal((await db.prepare("SELECT COUNT(*) n FROM rewards_exceptions WHERE code='cancelled_service_spending_review'").first()).n,1);
 assert.equal((await db.prepare('SELECT agreed_total FROM appointments WHERE id=?').bind(booking).first()).agreed_total,200);
 let review=await cancellationCashReview(db,booking,actor);const request={booking_id:booking,direction:'refund',amount_cents:4000,payment_date:'2026-12-15',received_time:'17:00',method:'transfer',evidence:'Synthetic reference',reason:'Actual refund reviewed',reviewed:true,key:key(),quote_hash:review.quote_hash};
 await assert.rejects(()=>recordCancellationCash(db,{...request,amount_cents:10001},actor,late),/cash_amount_exceeded/);
 await db.prepare("CREATE TRIGGER fail_rewards_cash_audit BEFORE INSERT ON rewards_audit_logs WHEN NEW.action='booking_cash' BEGIN SELECT RAISE(ABORT,'synthetic_cash_audit_failure');END;").run();await assert.rejects(()=>recordCancellationCash(db,request,actor,late),/synthetic_cash_audit_failure/);assert.equal((await cancellationCashReview(db,booking,actor)).refund_due_cents,10000);assert.equal((await db.prepare('SELECT COUNT(*) n FROM transactions').first()).n,before);await db.prepare('DROP TRIGGER fail_rewards_cash_audit').run();
 assert.equal((await recordCancellationCash(db,request,actor,late)).status,'saved');assert.equal((await recordCancellationCash(db,request,actor,late)).replayed,true);await assert.rejects(()=>recordCancellationCash(db,{...request,evidence:'Changed'},actor,late),/idempotency_conflict/);
 review=await cancellationCashReview(db,booking,actor);assert.equal(review.refund_due_cents,6000);const remaining={...request,amount_cents:6000,key:key(),quote_hash:review.quote_hash};const results=await Promise.all([recordCancellationCash(db,remaining,actor,late),recordCancellationCash(db,remaining,actor,late)]);assert(results.some(r=>r.status==='saved'));review=await cancellationCashReview(db,booking,actor);assert.equal(review.refund_due_cents,0);assert.equal(review.refunded_cents,10000);assert.equal(review.refund_sources.reduce((n,r)=>n+r.amount_cents,0),10000);
 await assert.rejects(()=>db.prepare('UPDATE transactions SET amount=1 WHERE deposit_appointment_id=?').bind(booking).run(),/rewards_cash_receipt_locked/);await assert.rejects(()=>db.prepare('DELETE FROM transactions WHERE deposit_appointment_id=?').bind(booking).run(),/rewards_cash_receipt_locked/);
 const unpaid=await make();await cancel(unpaid);review=await cancellationCashReview(db,unpaid,actor);assert.equal(review.due_cents,20000);assert.equal((await recordCancellationCash(db,{...request,booking_id:unpaid,direction:'receive',amount_cents:20000,key:key(),quote_hash:review.quote_hash},actor,late)).status,'saved');assert.equal((await cancellationCashReview(db,unpaid,actor)).due_cents,0);
 const partial=await make(150000,[{id:3,rate:40000},{id:4,rate:60000}]),first=await cancel(partial);assert.equal(first.cash_after_cents,140000);assert.equal(first.cash_refund_due_cents,10000);assert.equal((await cancellationCashReview(db,partial,actor)).partial_booking,true);const second=await cancel(partial,[4],'shop');assert.equal(second.cash_after_cents,20000);assert.equal(second.cash_refund_due_cents,130000);
 const noShow=await make(),none=await cancel(noShow,[3],'no_show',new Date('2026-12-20T03:00:00Z'));assert.equal(none.cash_fee_cents,40000);assert.equal(none.returned_units,0);
 const shop=await make(40000),full=await cancel(shop,[3],'shop');assert.equal(full.cash_fee_cents,0);assert.equal(full.cash_refund_due_cents,40000);assert.equal(full.returned_units,150000);
 await assert.rejects(()=>cancellationCashReview(db,booking,{id:2,email:'staff@example.test'}),/forbidden/);
 const list=await memberCancellationCash(db,member,actor);assert(list.items.some(x=>x.booking_id===shop&&x.refund_due_cents===40000));
 const env={DB:db,REWARDS_PREVIEW:'1',REWARDS_ENVIRONMENT:'development',REWARDS_WRITES:'1'};assert.equal((await rewardsRoute(new Request('https://example.test/api/rewards/members/'+member+'/cancellation-cash'),env,actor)).status,200);assert.equal((await rewardsRoute(new Request('https://example.test/api/rewards/cancellation-cash',{method:'POST',headers:{Origin:'https://other.test','Content-Type':'application/json'},body:JSON.stringify(request)}),env,actor)).status,403);
 const snapshot=await cloudSnapshot(db);assert.equal(snapshot.rows.rewards_booking_cash_records.length,3);assert.equal(snapshot.rows.rewards_cash_refund_sources.length,2);assert(snapshot.schema.some(s=>s.name==='rewards_cancelled_receipt_lock'));
 const folder=await mkdtemp(join(tmpdir(),'rewards-cash-recovery-'));try{const archive=join(folder,'fixture.zip');await writeFile(archive,new Uint8Array(await storedArchive({'snapshot.json':JSON.stringify(snapshot),'objects.json':'[]'}).arrayBuffer()));execFileSync('python3',['-m','cloudflare.restore_backup',archive,join(folder,'restored')],{cwd:new URL('../../',import.meta.url),stdio:'pipe'});execFileSync('python3',['-c',"import sqlite3,sys;d=sqlite3.connect(sys.argv[1]);assert d.execute('select count(*) from rewards_booking_cash_records').fetchone()[0]==3;assert d.execute('select sum(amount_cents) from rewards_cash_refund_sources').fetchone()[0]==10000;assert not d.execute('pragma foreign_key_check').fetchall();assert d.execute(\"select count(*) from sqlite_master where name='rewards_cancelled_receipt_lock'\").fetchone()[0]==1",join(folder,'restored','cloud-recovery.sqlite3')],{stdio:'pipe'});}finally{await rm(folder,{recursive:true,force:true});}
 assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
}
if(!process.env.CANCELLATION_CASH_D1_ONLY){const sql=new DatabaseSync(':memory:');sql.exec(cashFixtureSql);for(const n of ['001_foundation.sql','002_membership_periods.sql','003_service_earning.sql','006_redemptions.sql','007_cancellation_cash.sql','008_partial_cash_handoff.sql'])sql.exec(await readFile(new URL('./migrations/'+n,import.meta.url),'utf8'));await cancellationCashTests(sqliteAdapter(sql));console.log('Rewards cancellation cash passed: mixed/free/cash amounts, partial family and prior fees, recorded cash source linkage, audit rollback, repeat/concurrent protection and locked original receipts.');}
