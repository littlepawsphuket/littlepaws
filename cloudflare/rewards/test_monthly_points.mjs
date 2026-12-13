import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';import {readFile} from 'node:fs/promises';
import {serviceFixtureSql} from './test_service_earning.mjs';import {sqliteAdapter} from './test_rewards.mjs';
import {initialRewards,earnedStampUnits} from './rules.mjs';import {enrollMember,walletBalance} from './repository.mjs';
import {saveBooking} from '../booking_writes.mjs';import {reconcileServiceRewards} from './service_earning.mjs';
const config={...initialRewards,monthly_earning:true,monthly_stamp_units:{small:150000,medium:200000,large:250000}};
for(const [size,units] of Object.entries(config.monthly_stamp_units))for(const tier of ['member','vip']){
 const base={size,tier,service:'monthly',quantity_units:10000,paid_cents:750000,entitled_cents:750000,settled:true,completed:true};
 assert.equal(earnedStampUnits(base,config),units*(tier==='vip'?1.5:1));
 assert.equal(earnedStampUnits({...base,quantity_units:20000},config),units*2*(tier==='vip'?1.5:1));
 assert.equal(earnedStampUnits({...base,completed:false},config),0);
 assert.equal(earnedStampUnits({...base,settled:false},config),0);
 assert.equal(earnedStampUnits(base,initialRewards),0);
 assert.throws(()=>earnedStampUnits({...base,quantity_units:5000},config),/monthly_cycle_review_required/);
}
const sql=new DatabaseSync(':memory:');sql.exec(serviceFixtureSql);
for(const name of ['001_foundation.sql','002_membership_periods.sql','003_service_earning.sql'])sql.exec(await readFile(new URL('./migrations/'+name,import.meta.url),'utf8'));
const db=sqliteAdapter(sql),actor={id:1,email:'admin@example.test',is_admin:1},key=()=>crypto.randomUUID().replaceAll('-','');
sql.prepare("INSERT INTO rewards_settings_versions VALUES('monthly',1,'2026-11-01T00:00:00.000Z',?,'Owner approved monthly rates','2026-11-01T00:00:00.000Z',1)").run(JSON.stringify(config));
const member=(await enrollMember(db,1,actor,new Date('2026-11-01T03:00:00.000Z'))).member.id;
sql.prepare("INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason) SELECT 'monthly-fixture',id,'monthly-fixture','fixture','fixture',revision,1,'2026-11-01T03:00:00.000Z','Synthetic VIP period' FROM rewards_memberships WHERE id=?").run(member);
sql.prepare("INSERT INTO rewards_membership_periods(id,member_id,starts_at,expires_at,kind,source_operation_id,qualification_floor,start_sequence,threshold_cents) VALUES('monthly-fixture',?,'2026-11-01T03:00:00.000Z','2028-11-01T00:00:00.000Z','migration','monthly-fixture','2026-11-01T03:00:00.000Z',0,1000000)").run(member);
let total=0,index=0;
for(const [tier,size,dog,rate] of [['member','small',3,750000],['member','medium',1,900000],['member','large',4,1200000],['vip','small',3,750000],['vip','medium',1,900000],['vip','large',4,1200000]]){
 sql.prepare("UPDATE rewards_memberships SET tier=?,vip_starts_at='2026-11-01T03:00:00.000Z',vip_expires_at='2028-11-01T00:00:00.000Z' WHERE id=?").run(tier,member);
 const form={customerId:1,service:'monthly',checkin:'2026-12-03',checkout:'2027-01-02',checkinTime:'10:00',checkoutTime:'10:00',quantity100:100,discountCents:0,dogs:[{id:dog,rate}],note:'Synthetic monthly test',pricingVersion:1,wholeBaht:false,key:key()};let saved=await saveBooking(db,null,form,actor,true);if(saved.status==='warning')saved=await saveBooking(db,null,{...form,warningToken:saved.token},actor,true);
 assert.equal(saved.status,'created');
 const agreement=sql.prepare('SELECT snapshot FROM rewards_service_agreements WHERE booking_id=?').get(saved.id);assert(agreement);assert.equal(JSON.parse(agreement.snapshot).tier,tier);
 const stayId=100+(++index),receiptId=300+index;
 sql.prepare("INSERT INTO stays(id,customer_id,checkin,checkout,charged_nights,agreed_total,status,actual_checkin_at,actual_checkout_at,intake) VALUES(?,1,'2026-12-03','2027-01-02',1,?,'checked_in','2026-12-03T03:00:00.000Z',NULL,'{\"service_type\":\"monthly\"}')").run(stayId,rate/100);
 sql.prepare('INSERT INTO stay_dogs VALUES(?,?,?)').run(stayId,dog,rate);sql.prepare('UPDATE appointments SET stay_id=? WHERE id=?').run(stayId,saved.id);
 sql.prepare("INSERT INTO transactions(id,amount,customer_id,kind,payment_type,occurred_on,received_time,stay_id) VALUES(?,?,1,'income','checkin','2026-12-03','10:00',?)").run(receiptId,rate/100,stayId);
 let result=await reconcileServiceRewards(db,{stayId},actor,new Date('2027-01-03T03:00:00.000Z'));assert.equal(result.earning.status,'waiting');
 sql.prepare("UPDATE stays SET status='completed',actual_checkout_at='2027-01-02T03:00:00.000Z' WHERE id=?").run(stayId);
 if(index===1){sql.prepare("UPDATE stays SET actual_checkout_at='2026-12-20T03:00:00.000Z' WHERE id=?").run(stayId);await assert.rejects(()=>reconcileServiceRewards(db,{stayId},actor,new Date('2027-01-03T03:00:00.000Z')),/monthly_cycle_review_required/);assert.equal((await walletBalance(db,member,'2027-01-03T03:00:00.000Z')).balance_units,total);sql.prepare("UPDATE stays SET actual_checkout_at='2027-01-02T03:00:00.000Z' WHERE id=?").run(stayId);}
 // Changing tier after confirmation never changes this cycle's earning multiplier.
 sql.prepare('UPDATE rewards_memberships SET tier=? WHERE id=?').run(tier==='vip'?'member':'vip',member);
 result=await reconcileServiceRewards(db,{stayId},actor,new Date('2027-01-03T03:00:00.000Z'));
 const expected=config.monthly_stamp_units[size]*(tier==='vip'?1.5:1);assert.equal(result.earning.awarded_units,expected);total+=expected;
 await reconcileServiceRewards(db,{stayId},actor,new Date('2027-01-03T03:00:00.000Z'));assert.equal((await walletBalance(db,member,'2027-01-03T03:00:00.000Z')).balance_units,total);
 assert.equal(sql.prepare('SELECT amount FROM transactions WHERE id=?').get(receiptId).amount,rate/100);
}
assert.equal(sql.prepare('SELECT COUNT(*) n FROM rewards_stay_earning_commits').get().n,6);
assert.equal(sql.prepare('SELECT SUM(amount_cents) n FROM rewards_spending_transactions').get().n,5700000);
console.log('Monthly points passed: S/M/L 15/20/25 and VIP 22.5/30/37.5, paid/completed gates, frozen tier, no cash duplication, replay safety and full-cycle review.');
