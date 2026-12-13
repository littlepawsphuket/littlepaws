import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {fixtureSql,sqliteAdapter} from './test_rewards.mjs';
import {enrollMember,adjustStamps,walletBalance} from './repository.mjs';
import {expireStampBatch,processStampLifecycle,notificationList,notificationMessage} from './lifecycle.mjs';
const actor={id:1,email:'admin@example.test',is_admin:1},now=new Date('2026-11-28T12:00:00.000Z');
export async function lifecycleTests(db){
 for(const id of [1,2])await enrollMember(db,id,actor,new Date('2025-10-01T03:00:00Z'));
 async function grant(customer,at,units){const m=await db.prepare('SELECT * FROM rewards_memberships WHERE customer_id=?').bind(customer).first();return adjustStamps(db,{member_id:m.id,expected_revision:m.revision,delta_units:units,key:crypto.randomUUID().replaceAll('-',''),reason:'Synthetic lifecycle'},actor,new Date(at));}
 await grant(1,'2025-11-01T03:00:00Z',9375);await grant(1,'2025-12-10T03:00:00Z',10000);await grant(1,'2025-12-02T03:00:00Z',20000);await grant(2,'2025-11-29T03:00:00Z',10000);
 const expired=await db.prepare('SELECT id FROM rewards_stamp_batches WHERE expires_at<? ORDER BY expires_at LIMIT 1').bind(now.toISOString()).first();
 assert.equal((await walletBalance(db,1,now.toISOString())).balance_units,30000);
 await db.prepare("CREATE TRIGGER fail_expiry_audit BEFORE INSERT ON rewards_audit_logs WHEN NEW.action='stamp_expiration' BEGIN SELECT RAISE(ABORT,'synthetic_audit_failure');END").run();
 const count=await db.prepare('SELECT COUNT(*) n FROM rewards_operations').first();await assert.rejects(()=>expireStampBatch(db,expired.id,actor,now),/synthetic_audit_failure/);assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_operations').first()).n,count.n);await db.prepare('DROP TRIGGER fail_expiry_audit').run();
 let tail=Promise.resolve();const rawBatch=db.batch.bind(db);db.batch=statements=>{const task=tail.then(()=>rawBatch(statements));tail=task.catch(()=>{});return task;};
 const concurrent=await Promise.all([expireStampBatch(db,expired.id,actor,now),expireStampBatch(db,expired.id,actor,now)]);assert.equal(concurrent.filter(r=>r.status==='saved').length,1);
 assert.equal((await db.prepare("SELECT COUNT(*) n FROM rewards_stamp_transactions WHERE kind='expire'").first()).n,1);
 const first=await processStampLifecycle(db,actor,{now,limit:1});assert.equal(first.notifications_created,1);const second=await processStampLifecycle(db,actor,{now,limit:1});assert.equal(second.notifications_created,1);assert.equal((await processStampLifecycle(db,actor,{now,limit:1})).notifications_created,1);assert.equal((await processStampLifecycle(db,actor,{now,limit:1})).notifications_created,0);
 const boundary=new Date('2026-11-28T17:00:00.000Z');assert.equal((await walletBalance(db,2,new Date(boundary-1).toISOString())).balance_units,10000);assert.equal((await walletBalance(db,2,boundary.toISOString())).balance_units,0);const result=await processStampLifecycle(db,actor,{now:boundary});assert.equal(result.expired_batches,1);assert.equal((await processStampLifecycle(db,actor,{now:boundary})).expired_batches,0);
 const notes=await notificationList(db,actor);assert(notes.notifications.some(n=>n.kind==='stamp_expired'&&n.payload.units===9375));assert(notificationMessage(notes.notifications.find(n=>n.kind==='stamp_expired'&&n.payload.units===9375),'th').includes('0.9375'));assert(!notificationMessage(notes.notifications.find(n=>n.kind==='stamp_expired'),'en').includes('batch_id'));
 await assert.rejects(()=>processStampLifecycle(db,{id:2,email:'staff@example.test'},{}),/forbidden/);assert.equal((await db.prepare('SELECT COUNT(*) n FROM transactions').first()).n,1);
}
if(!process.env.LIFECYCLE_D1_ONLY){const sql=new DatabaseSync(':memory:');sql.exec(fixtureSql);for(const file of ['001_foundation.sql','002_membership_periods.sql'])sql.exec(await readFile(new URL('./migrations/'+file,import.meta.url),'utf8'));await lifecycleTests(sqliteAdapter(sql));console.log('Stamp lifecycle passed: original expiry boundaries, immutable per-batch deduction, concurrency/replay, audit rollback, bounded-job reminder progress, exact fractional stamps, admin checks and no cash writes.');}
