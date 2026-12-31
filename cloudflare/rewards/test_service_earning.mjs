import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {fixtureSql,sqliteAdapter} from './test_rewards.mjs';
import {saveBooking} from '../booking_writes.mjs';
import {receiveStayPayment} from '../stay_payments.mjs';
import {checkInDirect,checkInTerms} from '../check_in.mjs';
import {digest} from '../stay_pass/repository.mjs';
import {initialRewards} from './rules.mjs';
import {enrollMember,walletBalance} from './repository.mjs';
import {quoteVipBooking,allocateCash} from './service_terms.mjs';
import {reconcileServiceRewards} from './service_earning.mjs';
import {queueServiceRewards,processRewardJobs} from './hooks.mjs';
const actor={id:1,email:'admin@example.test',is_admin:1},key=()=>crypto.randomUUID().replaceAll('-',''),now=new Date('2026-11-28T12:00:00.000Z');
export const serviceFixtureSql=`${fixtureSql}
 CREATE TABLE system_settings(key TEXT PRIMARY KEY,value TEXT);CREATE TABLE shop_holidays(id INTEGER PRIMARY KEY,starts_on TEXT,ends_on TEXT);
 CREATE TABLE appointments(id INTEGER PRIMARY KEY,customer_id INTEGER,checkin TEXT,checkout TEXT,charged_nights REAL,agreed_total REAL,note TEXT,discount_cents INTEGER,rounding_cents INTEGER,service_type TEXT,create_key TEXT UNIQUE,booking_number TEXT UNIQUE,booked_at TEXT,cloud_revision TEXT,status TEXT DEFAULT 'pending',stay_id INTEGER);
 CREATE TABLE appointment_dogs(appointment_id INTEGER,dog_id INTEGER,nightly_rate_cents INTEGER);
 CREATE TABLE stays(id INTEGER PRIMARY KEY,customer_id INTEGER,checkin TEXT,checkout TEXT,charged_nights REAL,agreed_total REAL,status TEXT DEFAULT 'checked_in',note TEXT DEFAULT '',cancelled_at TEXT,actual_checkin_at TEXT,actual_checkout_at TEXT,stay_number TEXT,create_key TEXT,cloud_revision TEXT,payment_tracking INTEGER DEFAULT 1,intake TEXT DEFAULT '{}');
 CREATE TABLE stay_dogs(stay_id INTEGER,dog_id INTEGER,nightly_rate_cents INTEGER);
 ALTER TABLE stays ADD COLUMN discount_cents INTEGER DEFAULT 0;ALTER TABLE stays ADD COLUMN rounding_cents INTEGER DEFAULT 0;ALTER TABLE stays ADD COLUMN direct_checkin_key TEXT;CREATE UNIQUE INDEX ix_reward_test_direct ON stays(direct_checkin_key);
 CREATE TABLE stay_consents(id INTEGER PRIMARY KEY,stay_id INTEGER,customer_id INTEGER,customer_name TEXT,signed_at TEXT,terms TEXT,signature TEXT,signed_language TEXT,terms_en TEXT);
 CREATE TABLE coupons(id INTEGER PRIMARY KEY,kind TEXT,value INTEGER,minimum_cents INTEGER,archived INTEGER,expires_on TEXT,max_uses INTEGER);
 CREATE TABLE coupon_uses(stay_id INTEGER,coupon_id INTEGER,discount_cents INTEGER,used_at TEXT);
 CREATE TABLE stay_payment_deletions(stay_id INTEGER,payment_key TEXT,cloud_transaction_id INTEGER);
 CREATE TABLE boarding_charges(appointment_id INTEGER UNIQUE,stay_id INTEGER UNIQUE,details TEXT,extra_charges TEXT DEFAULT '[]');
 ALTER TABLE transactions ADD COLUMN occurred_on TEXT;ALTER TABLE transactions ADD COLUMN received_time TEXT;ALTER TABLE transactions ADD COLUMN stay_id INTEGER;ALTER TABLE transactions ADD COLUMN deposit_appointment_id INTEGER;ALTER TABLE transactions ADD COLUMN auto_stay INTEGER DEFAULT 0;ALTER TABLE transactions ADD COLUMN payment_key TEXT;ALTER TABLE transactions ADD COLUMN category TEXT;ALTER TABLE transactions ADD COLUMN description TEXT;ALTER TABLE transactions ADD COLUMN payment_method TEXT;
 INSERT INTO dogs(id,customer_id,name,size,profile) VALUES(3,1,'Small family dog','small','{}'),(4,1,'Large family dog','large','{}'),(5,1,'Another small family dog','small','{}');`;
const sql=new DatabaseSync(':memory:');sql.exec(serviceFixtureSql);
for(const name of ['001_foundation.sql','002_membership_periods.sql','003_service_earning.sql'])sql.exec(await readFile(new URL('./migrations/'+name,import.meta.url),'utf8'));
const db=sqliteAdapter(sql);

export async function serviceTests(db){
 const member=(await enrollMember(db,1,actor,new Date('2026-11-01T03:00:00Z'))).member.id;
 const base={customerId:1,service:'overnight',checkin:'2026-12-01',checkout:'2026-12-02',checkinTime:'10:00',checkoutTime:'10:00',quantity100:100,discountCents:0,dogs:[{id:1,rate:50000}],note:'Synthetic service booking',pricingVersion:1,wholeBaht:false};
 let saved=await saveBooking(db,null,{...base,key:key()},actor,true);assert.equal(saved.status,'created');const bookingId=saved.id;
 const terms=await db.prepare('SELECT * FROM rewards_service_agreements WHERE booking_id=?').bind(bookingId).first();assert.equal(JSON.parse(terms.snapshot).tier,'member');
 await db.prepare("INSERT INTO transactions(id,amount,customer_id,kind,payment_type,occurred_on,received_time,deposit_appointment_id) VALUES(20,200,1,'income','deposit','2026-11-28','10:00',?)").bind(bookingId).run();
 let result=await reconcileServiceRewards(db,{bookingId},actor,now);assert.equal(result.earning.status,'waiting');assert.equal((await walletBalance(db,member,now.toISOString())).balance_units,0);
 assert.equal((await db.prepare('SELECT SUM(amount_cents) n FROM rewards_spending_transactions WHERE member_id=?').bind(member).first()).n,20000);
 await db.batch([
  db.prepare("INSERT INTO stays(id,customer_id,checkin,checkout,charged_nights,agreed_total,status,actual_checkin_at) VALUES(1,1,'2026-12-01','2026-12-02',1,500,'checked_in','2026-12-01T03:00:00.000Z')"),
  db.prepare('INSERT INTO stay_dogs VALUES(1,1,50000)'),db.prepare('UPDATE appointments SET stay_id=1 WHERE id=?').bind(bookingId),db.prepare('UPDATE transactions SET stay_id=1 WHERE id=20')
 ]);
 assert.equal(await receiveStayPayment(db,1,{amountCents:30000,paymentDate:'2026-11-28',receivedTime:'12:00',key:key()},actor,now),'saved');
 // A later tier change never changes the earning tier agreed at booking.
 await db.prepare("UPDATE rewards_memberships SET tier='vip',vip_starts_at='2026-11-01T03:00:00.000Z',vip_expires_at='2027-10-31T17:00:00.000Z' WHERE id=?").bind(member).run();
 await db.prepare("INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason) SELECT 'service-test-vip',id,'service-test-vip','synthetic','fixture',revision,1,?,'Synthetic VIP fixture' FROM rewards_memberships WHERE id=?").bind(now.toISOString(),member).run();
 await db.prepare("INSERT INTO rewards_membership_periods(id,member_id,starts_at,expires_at,kind,source_operation_id,qualification_floor,start_sequence,threshold_cents) VALUES('service-test-period',?,'2026-11-01T03:00:00.000Z','2027-10-31T17:00:00.000Z','migration','service-test-vip','2026-11-01T03:00:00.000Z',0,1500000)").bind(member).run();
 result=await reconcileServiceRewards(db,{stayId:1},actor,now);assert.equal(result.earning.status,'waiting');
 await db.prepare("UPDATE stays SET status='completed',actual_checkout_at='2026-12-02T03:00:00.000Z' WHERE id=1").run();
 const checkout=new Date('2026-12-02T04:00:00.000Z'),count=(await db.prepare('SELECT COUNT(*) n FROM transactions').first()).n;
 const race=await Promise.all([reconcileServiceRewards(db,{stayId:1},actor,checkout),reconcileServiceRewards(db,{stayId:1},actor,checkout)]);
 assert(race.some(r=>r.earning.status==='saved'));assert.equal((await walletBalance(db,member,checkout.toISOString())).balance_units,12500);
 await reconcileServiceRewards(db,{stayId:1},actor,checkout);assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_stay_earning_commits').first()).n,1);
 assert.equal((await db.prepare('SELECT COUNT(*) n FROM transactions').first()).n,count);assert.equal((await db.prepare('SELECT SUM(amount_cents) n FROM rewards_spending_transactions WHERE member_id=?').bind(member).first()).n,50000);
 const vipForm={...base,checkin:'2026-12-05',checkout:'2026-12-08',quantity100:300,dogs:[{id:3,rate:40000},{id:5,rate:40000},{id:4,rate:60000}],key:key()};
 const quote=await quoteVipBooking(db,vipForm,now);assert.equal(quote.status,'ready');assert.equal(quote.total_cents,399000);assert.equal(quote.discount_cents,21000);
 assert.equal((await saveBooking(db,null,{...quote.form,rewardsQuoteHash:'0'.repeat(64)},actor,true)).status,'conflict');
 saved=await saveBooking(db,null,{...quote.form,rewardsQuoteHash:quote.quote_hash},actor,true);assert.equal(saved.status,'created');
 const vipTerms=JSON.parse((await db.prepare('SELECT snapshot FROM rewards_service_agreements WHERE booking_id=?').bind(saved.id).first()).snapshot);assert.equal(vipTerms.tier,'vip');assert.equal(vipTerms.lines.reduce((n,l)=>n+l.cash_cents,0),399000);
 const {additionalServiceTerms}=await import('./stay_changes.mjs');
 const extension=additionalServiceTerms(vipTerms,{id:'test'},{charged_nights:3,total_cents:399000},{},
  vipForm.dogs.map(d=>({id:d.id,nightly_rate_cents:d.rate})),
  {quantity100:400,rows:vipForm.dogs.map(d=>({dog_id:d.id})),late_delta_cents:10000});
 assert.equal(extension.discount,7000);
 assert.equal(extension.added,143000);
 assert.equal(extension.total,542000);
 assert(vipTerms.lines.every(l=>l.cash_cents===l.entitled_cents));
 // A fully-paid-after-checkout scenario earns only on the final cash receipt.
 await db.batch([db.prepare("INSERT INTO stays(id,customer_id,checkin,checkout,charged_nights,agreed_total,status,actual_checkout_at) VALUES(2,1,'2026-12-05','2026-12-08',3,3990,'completed','2026-12-08T03:00:00.000Z')"),db.prepare('INSERT INTO stay_dogs VALUES(2,3,40000),(2,5,40000),(2,4,60000)'),db.prepare('UPDATE appointments SET stay_id=2 WHERE id=?').bind(saved.id)]);
 const later=new Date('2026-12-09T06:00:00.000Z');await reconcileServiceRewards(db,{stayId:2},actor,later);assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_stay_earning_commits WHERE stay_id=2').first()).n,0);
 assert.equal(await receiveStayPayment(db,2,{amountCents:399000,paymentDate:'2026-12-09',receivedTime:'12:00',key:key()},actor,later),'saved');
 const earned=await reconcileServiceRewards(db,{stayId:2},actor,later);assert.equal(earned.earning.awarded_units,157500);
 assert.equal((await db.prepare('SELECT earned_at FROM rewards_stay_earning_commits WHERE stay_id=2').first()).earned_at,'2026-12-09T05:00:00.000Z');
 // Refunds are review items; they never make the wallet negative or silently
 // change VIP status. The original income rows remain unchanged.
 await db.prepare("INSERT INTO transactions(id,amount,customer_id,kind,payment_type,occurred_on,received_time,stay_id) VALUES(100,10,1,'refund','','2026-12-09','13:00',2)").run();
 assert.equal((await reconcileServiceRewards(db,{stayId:2},actor,later)).code,'service_refund_review_required');
 const env={DB:db,REWARDS_PREVIEW:'1',REWARDS_ENVIRONMENT:'development',REWARDS_WRITES:'1',REWARDS_SERVICE_WRITES:'1'};
 await queueServiceRewards(env,{stayId:2},actor);assert.equal((await db.prepare("SELECT COUNT(*) n FROM rewards_exceptions WHERE code='service_refund_review_required'").first()).n,1);
 assert.equal((await db.prepare("SELECT status FROM rewards_reconciliation_jobs WHERE target_key='stay:2'").first()).status,'review');
 const units=(await walletBalance(db,member,later.toISOString())).balance_units;assert.equal(units,170000);
 await processRewardJobs({...env,REWARDS_ENVIRONMENT:'production'},actor);assert.equal((await walletBalance(db,member,later.toISOString())).balance_units,units);
 const directDraft={...base,checkin:'2026-11-20',checkout:'2026-11-21',dogs:[{id:3,rate:40000}],key:key()},directQuote=await quoteVipBooking(db,directDraft,now);
 const direct=await checkInDirect(db,{draft:{...directQuote.form,rewardsQuoteHash:directQuote.quote_hash},pricingVersion:1,arrivalDay:'2026-11-20',arrivalTime:'10:00',pickupDay:'2026-11-21',pickupTime:'10:00',quantity100:100,language:'th',version:checkInTerms('th').version,signature:[[[0,0],[40,40]]],accepted:true,revision:null,amountCents:0,expectedBalance:38000,paymentDate:'2026-11-20',receivedTime:'10:00',key:key(),intake:{}},actor,true);
 assert.equal(direct.status,'created');assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_service_agreements WHERE direct_stay_id=?').bind(direct.stayId).first()).n,1);
 assert.equal((await db.prepare('SELECT agreed_total FROM stays WHERE id=?').bind(direct.stayId).first()).agreed_total,380);
 // Mixed cash / Pass / free nights use only the evidenced cash line. Extras
 // are allocated in the same receipt but do not qualify for spending/stamps.
 const mixed={version:1,tier:'member',member_id:member,config:initialRewards,total_cents:45000,lines:[
  {key:'cash',dog_id:3,size:'small',service:'overnight',funding:'cash',quantity_units:10000,entitled_cents:40000,cash_cents:40000},
  {key:'pass',dog_id:3,size:'small',service:'overnight',funding:'stay_pass',quantity_units:10000,entitled_cents:40000,cash_cents:0},
  {key:'free',dog_id:3,size:'small',service:'overnight',funding:'free',quantity_units:10000,entitled_cents:40000,cash_cents:0},
  {key:'transport',service:'extra',funding:'cash',quantity_units:10000,entitled_cents:5000,cash_cents:5000}]};
 await db.batch([db.prepare("INSERT INTO stays(id,customer_id,checkin,checkout,charged_nights,agreed_total,status,actual_checkout_at) VALUES(10,1,'2026-12-05','2026-12-08',3,450,'completed','2026-12-08T03:00:00.000Z')"),db.prepare('INSERT INTO stay_dogs VALUES(10,3,40000)'),db.prepare("INSERT INTO rewards_service_agreements(id,member_id,direct_stay_id,source_revision,snapshot,snapshot_hash,recorded_at,actor_id) VALUES('mixed',?,10,'mixed',?,?,?,1)").bind(member,JSON.stringify(mixed),await digest(mixed),now.toISOString())]);
 assert.equal(await receiveStayPayment(db,10,{amountCents:45000,paymentDate:'2026-12-09',receivedTime:'12:00',key:key()},actor,later),'saved');
 await db.prepare("CREATE TRIGGER fail_reward_earning BEFORE INSERT ON rewards_stamp_transactions WHEN NEW.kind='earn' BEGIN SELECT RAISE(ABORT,'simulated_earning_failure');END;").run();
 await assert.rejects(()=>reconcileServiceRewards(db,{stayId:10},actor,later),/simulated_earning_failure/);
 assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_stay_earning_commits WHERE stay_id=10').first()).n,0);assert.equal((await walletBalance(db,member,later.toISOString())).balance_units,units);
 await db.prepare('DROP TRIGGER fail_reward_earning').run();const mixedEarn=await reconcileServiceRewards(db,{stayId:10},actor,later);assert.equal(mixedEarn.earning.awarded_units,10000);
 const allocation=(await db.prepare("SELECT SUM(s.amount_cents) total FROM rewards_spending_transactions s JOIN rewards_receipt_imports r ON r.transaction_id=s.source_transaction_id WHERE r.agreement_id='mixed'").first()).total;assert.equal(allocation,40000);
}
let previous=[0,0,0];for(let paid=1;paid<=5;paid++){const next=allocateCash([{cash_cents:2},{cash_cents:2},{cash_cents:1}],paid,previous);assert(next.every((n,i)=>n>=previous[i]));assert.equal(next.reduce((a,b)=>a+b,0),paid);previous=next;}assert.deepEqual(previous,[2,2,1]);
await serviceTests(db);
console.log('Rewards service integration passed: existing booking writer, frozen tier, VIP quote binding, multi-dog full VIP stamps, partial receipts, checkout/full-payment order, concurrent replay, original cash unchanged, dated expiry and review queue.');
