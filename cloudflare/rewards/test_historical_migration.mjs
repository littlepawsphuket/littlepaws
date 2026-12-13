import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {serviceFixtureSql} from './test_service_earning.mjs';
import {sqliteAdapter} from './test_rewards.mjs';
import {loadHistoricalData,historicalRewardsPreview} from './historical.mjs';
import {prepareHistoricalMigration,applyHistoricalMigration} from './historical_migration.mjs';
import {walletBalance} from './repository.mjs';
import {spendingProgress,assessMembership} from './membership.mjs';
import {reconcileServiceRewards,reconcileHistoricalService} from './service_earning.mjs';
const actor={id:1,email:'admin@example.test',is_admin:1},launch='2026-11-29T03:00:00.000Z';
export const migrationFixtureSql=serviceFixtureSql+`
 ALTER TABLE stay_passes ADD COLUMN pass_number TEXT;ALTER TABLE stay_passes ADD COLUMN status TEXT;
 CREATE TABLE stay_pass_booking_links(booking_id INTEGER PRIMARY KEY,pass_id TEXT,cash_cents INTEGER);
 INSERT INTO stays(id,customer_id,checkin,checkout,charged_nights,agreed_total,status,actual_checkin_at,actual_checkout_at,stay_number,intake) VALUES(1,1,'2026-11-18','2026-11-20',2,1000,'completed','2026-11-18T03:00:00Z','2026-11-20T03:00:00Z','S-HISTORY','{"service_type":"overnight"}');
 INSERT INTO stay_dogs(stay_id,dog_id,nightly_rate_cents) VALUES(1,1,50000);
 INSERT INTO appointments(id,customer_id,checkin,checkout,charged_nights,agreed_total,status,booking_number,service_type,discount_cents,rounding_cents,cloud_revision) VALUES(2,1,'2026-11-30','2026-12-01',1,400,'pending','B-LEGACY','overnight',0,0,NULL);
 INSERT INTO appointment_dogs VALUES(2,3,40000);
 INSERT INTO transactions(id,customer_id,kind,payment_type,amount,occurred_on,received_time,auto_stay) VALUES(2,2,'income','stay_pass',5100,'2026-11-20','10:00',0);
 INSERT INTO transactions(id,customer_id,kind,payment_type,amount,occurred_on,received_time,auto_stay,stay_id) VALUES(3,1,'income','checkin',1000,'2026-11-20','10:00',0,1);
 INSERT INTO transactions(id,customer_id,kind,payment_type,amount,occurred_on,received_time,auto_stay,deposit_appointment_id) VALUES(4,1,'income','deposit',200,'2026-11-25','10:00',0,2);
 INSERT INTO stay_passes(id,customer_id,purchase_at,snapshot,pass_number,status) VALUES('pass-one',2,'2026-11-20T03:00:00.000Z','{"paid_cents":510000}','P-HISTORY','active');
 INSERT INTO stay_pass_payment_links(id,pass_id,transaction_id,purpose,amount_cents) VALUES('pass-payment','pass-one',2,'sale',510000);
`;
export async function migrationTests(db){
 const data=await loadHistoricalData(db),report=historicalRewardsPreview(data,{asOf:'2026-11-28T12:00:00.000Z'}),approval={decision:'approved_for_migration_when_ready',production_launch_approved:false,approved_report_sha256:'a'.repeat(64),preview_as_of:report.as_of,summary:report.summary,recorded_at:'2026-11-28T13:00:00.000Z'};
 assert.equal(report.summary.stamp_units,25000);assert.equal(report.summary.vip_candidates,1);
 const before=await db.prepare('SELECT COUNT(*) n,SUM(amount) total FROM transactions').first(),original=await db.prepare(`SELECT group_concat(id||':'||COALESCE(stay_id,0)||':'||COALESCE(cloud_revision,'null')) value FROM appointments`).first();
 await assert.rejects(()=>prepareHistoricalMigration(db,report,{...approval,decision:'pending'},launch,actor),/approved_migration_required/);
 const altered=structuredClone(report);altered.customers[0].stamp_units++;await assert.rejects(()=>prepareHistoricalMigration(db,altered,approval,launch,actor),/migration_source_changed/);
 const plan=await prepareHistoricalMigration(db,report,approval,launch,actor);
 await db.prepare("CREATE TRIGGER fail_migration_commit BEFORE INSERT ON rewards_migration_customer_commits WHEN NEW.customer_id=2 BEGIN SELECT RAISE(ABORT,'synthetic_migration_failure');END").run();
 await assert.rejects(()=>applyHistoricalMigration(db,plan,actor),/synthetic_migration_failure/);assert.equal((await db.prepare("SELECT COUNT(*) n FROM rewards_memberships WHERE tier='vip'").first()).n,0);assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_migration_customer_commits').first()).n,1);
 await db.prepare('DROP TRIGGER fail_migration_commit').run();
 const result=await applyHistoricalMigration(db,plan,actor);assert.equal(result.status,'saved');assert.equal(result.members,2);assert.equal((await walletBalance(db,1,launch)).balance_units,25000);const originalLot=await db.prepare('SELECT earned_at,expires_at FROM rewards_stamp_batches WHERE member_id=1').first();assert.equal(originalLot.earned_at,'2026-11-20T03:00:00.000Z');assert.equal(originalLot.expires_at,'2027-11-19T17:00:00.000Z');
 const count=await db.prepare('SELECT COUNT(*) n FROM rewards_operations').first();await applyHistoricalMigration(db,plan,actor);assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_operations').first()).n,count.n);
 assert.deepEqual(await db.prepare('SELECT COUNT(*) n,SUM(amount) total FROM transactions').first(),before);assert.deepEqual(await db.prepare(`SELECT group_concat(id||':'||COALESCE(stay_id,0)||':'||COALESCE(cloud_revision,'null')) value FROM appointments`).first(),original);
 let vip=await db.prepare("SELECT * FROM rewards_memberships WHERE tier='vip'").first(),p=await spendingProgress(db,vip,launch);assert.equal(p.spending_cents,510000);assert.equal(p.remaining_cents,490000);
 const period=await db.prepare('SELECT id FROM rewards_membership_periods WHERE member_id=?').bind(vip.id).first();
 await assert.rejects(()=>db.prepare('INSERT INTO rewards_period_opening_spending(period_id,amount_cents,sources,plan_hash) SELECT ?,1,sources,plan_hash FROM rewards_period_opening_spending WHERE period_id=?').bind(period.id,period.id).run(),/rewards_opening_source_invalid/);
 await assert.rejects(()=>db.prepare('UPDATE rewards_period_opening_spending SET amount_cents=1 WHERE period_id=?').bind(period.id).run(),/rewards_immutable/);
 // A booking that had no revision retains its original terms without editing
 // the old booking or creating its deposit a second time.
 await db.prepare(`INSERT INTO stays(id,customer_id,checkin,checkout,charged_nights,agreed_total,status,actual_checkin_at,actual_checkout_at,intake) VALUES(2,1,'2026-11-30','2026-12-01',1,400,'completed','2026-11-30T03:00:00Z','2026-12-01T03:00:00Z','{"service_type":"overnight"}')`).run();await db.prepare('INSERT INTO stay_dogs(stay_id,dog_id,nightly_rate_cents) VALUES(2,3,40000)').run();await db.prepare('UPDATE appointments SET stay_id=2 WHERE id=2').run();
 await db.prepare("INSERT INTO transactions(id,customer_id,kind,payment_type,amount,occurred_on,received_time,auto_stay,stay_id) VALUES(5,1,'income','checkin',200,'2026-12-01','10:00',0,2)").run();
 const later=new Date('2026-12-01T06:00:00Z'),earned=await reconcileServiceRewards(db,{bookingId:2},actor,later);assert.equal(earned.earning.awarded_units,10000);await reconcileServiceRewards(db,{bookingId:2},actor,later);assert.equal((await walletBalance(db,1,later.toISOString())).balance_units,35000);assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_receipt_imports WHERE transaction_id=4').first()).n,1);
 await assert.rejects(()=>reconcileHistoricalService(db,{bookingId:2},actor,plan.plan_hash,later),/migration_source_changed/);
 await assert.rejects(()=>applyHistoricalMigration(db,plan,actor),/migration_source_changed/);
 // Opening purchase value is counted once; it does not carry into the next year.
 await db.prepare("INSERT INTO transactions(id,customer_id,kind,payment_type,amount,occurred_on,received_time,auto_stay) VALUES(6,2,'income','checkin',4900,'2027-01-01','10:00',0)").run();
 await db.prepare("INSERT INTO rewards_spending_transactions(id,member_id,source_transaction_id,source_line,source_hash,kind,amount_cents,occurred_at,recorded_at) VALUES('later-spending',?,6,'later','synthetic','boarding',490000,'2027-01-01T03:00:00.000Z','2027-01-01T03:00:00.000Z')").bind(vip.id).run();
 const renew=await assessMembership(db,vip.id,actor,new Date(vip.vip_expires_at));assert.equal(renew.kind,'renewal');vip=await db.prepare('SELECT * FROM rewards_memberships WHERE id=?').bind(vip.id).first();p=await spendingProgress(db,vip,vip.vip_starts_at);assert.equal(p.spending_cents,0);
 await assert.rejects(()=>applyHistoricalMigration(db,plan,{id:2,email:'staff@example.test'}),/forbidden/);
}
if(!process.env.MIGRATION_D1_ONLY){const sql=new DatabaseSync(':memory:');sql.exec(migrationFixtureSql);for(const name of ['001_foundation.sql','002_membership_periods.sql','003_service_earning.sql','005_historical_migration.sql'])sql.exec(await readFile(new URL('./migrations/'+name,import.meta.url),'utf8'));await migrationTests(sqliteAdapter(sql));console.log('Approved historical migration passed: source/approval guards, per-customer atomic rollback and resume, stable receipt/stay keys, original finance/booking preservation, replay, pending booking continuation, first-Pass maintenance opening and next-year reset.');}
