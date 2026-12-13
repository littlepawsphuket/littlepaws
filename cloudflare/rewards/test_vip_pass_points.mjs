import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{DatabaseSync}from'node:sqlite';
import{earnedStampUnits,initialRewards}from'./rules.mjs';import{passPointsConfig,vipPassPointsPolicy}from'./pass_points_policy.mjs';
import{enrollMember,walletBalance}from'./repository.mjs';import{reconcileServiceRewards}from'./service_earning.mjs';import{sqliteAdapter}from'./test_rewards.mjs';
process.env.PASS_EARN_D1_ONLY='1';const{passEarnFixture,passEarnMigrations}=await import('./test_pass_earning.mjs');
const sql=new DatabaseSync(':memory:');sql.exec(passEarnFixture);for(const file of passEarnMigrations)sql.exec(await readFile(new URL('./migrations/'+file,import.meta.url),'utf8'));
const db=sqliteAdapter(sql),actor={id:1,email:'admin@example.test',is_admin:1},cut=Date.parse(vipPassPointsPolicy.effective_at),before=new Date(cut-1000).toISOString(),after=new Date(cut+1000).toISOString(),now=new Date(cut+3600000);
const member=(await enrollMember(db,1,actor,new Date('2026-11-01T00:00:00.000Z'))).member.id;
await db.prepare("INSERT INTO rewards_pass_stamp_policies VALUES('pass-policy','2026-11-29T01:00:00.000Z','Approved policy',1,'2026-11-29T01:00:00.000Z')").run();
async function stay(id,{at=after,tier='vip',service='overnight',size='small',quantity=1,covered=4,cash=0,dogs=[1]}={}){
 const day=at.slice(0,10),pass='vip-pass-'+id,hold='vip-hold-'+id;
 await db.prepare('INSERT INTO stay_passes(id,customer_id,purchase_at,snapshot,size) VALUES(?,1,?,?,?)').bind(pass,'2026-11-01T00:00:00.000Z','{}',size).run();await db.prepare('INSERT INTO stay_pass_operations VALUES(?,?)').bind(hold,'2026-11-10T03:00:00.000Z').run();
 await db.prepare("INSERT INTO appointments(id,customer_id,checkin,checkout,charged_nights,agreed_total,service_type,cloud_revision,status,stay_id,booked_at) VALUES(?,1,?,?,?,?,?,?,'checked_in',?,'2026-11-10T03:00:00.000Z')").bind(id,day,day,quantity,cash/100,service,'vip-rev-'+id,id).run();
 await db.prepare("INSERT INTO stays(id,customer_id,checkin,checkout,charged_nights,agreed_total,status,actual_checkout_at,intake) VALUES(?,1,?,?,?,?,'completed',?,?)").bind(id,day,day,quantity,cash/100,at,JSON.stringify({service_type:service})).run();
 for(const dog of dogs){await db.prepare('INSERT INTO stay_dogs VALUES(?,?,40000)').bind(id,dog).run();await db.prepare('INSERT INTO stay_pass_booking_allocations VALUES(?,?,?)').bind(id,dog,covered).run();}
 await db.prepare('INSERT INTO stay_pass_checkin_commits VALUES(?,?)').bind(id,id).run();await db.prepare('INSERT INTO stay_pass_booking_links VALUES(?,?,?)').bind(id,pass,hold).run();
 const snapshot={stay_id:id,booking_id:id,timing:{actual_checkout_at:at,quantity100:quantity*100,full_day:false,late_percent:0},settlement:{cash_cents:cash,cancellation_cash_fees_cents:0,rows:dogs.map(d=>({dog_id:d,after_covered_units:covered,regular_rate_cents:service==='daycare'?25000:40000,cash_cents:cash/dogs.length}))},agreement_snapshot:{service,rewards_stamp_terms:{member_id:member,tier,config:initialRewards,locked_at:'2026-11-10T03:00:00.000Z'}}};
 await db.prepare('INSERT INTO stay_pass_checkout_commits VALUES(?,?,?,?)').bind(id,'vip-checkout-'+id,JSON.stringify(snapshot),at).run();
 if(cash)await db.prepare("INSERT INTO transactions(id,amount,customer_id,kind,payment_type,occurred_on,received_time,stay_id) VALUES(?,?,1,'income','checkout',?,'19:00',?)").bind(id+1000,cash/100,day,id).run();
 return reconcileServiceRewards(db,{stayId:id},actor,now);
}
// Existing posted points stay at their old rate and replay without a new award.
let result=await stay(200,{at:before});assert.equal(result.earning.awarded_units,15000);const old=sql.prepare('SELECT * FROM rewards_stay_earning_commits WHERE stay_id=200').get();
result=await stay(201);assert.equal(result.earning.awarded_units,10000,'VIP full Pass uses 1x');
result=await stay(202,{tier:'member'});assert.equal(result.earning.awarded_units,10000,'Member unchanged');
result=await stay(203,{service:'daycare',size:'medium',dogs:[3],covered:2});assert.equal(result.earning.awarded_units,6250,'Medium Day Care base ×0.5, without VIP boost');
result=await stay(204,{covered:2,cash:20000});assert.equal(result.earning.awarded_units,12500,'half Pass ×1 plus half cash ×1.5');
result=await stay(205,{covered:5,cash:1000});assert.equal(result.earning.awarded_units,10000,'late-pickup credit/cash adds no points');
result=await stay(206,{quantity:3,covered:12,dogs:[1,5]});assert.equal(result.earning.awarded_units,60000,'each family pet receives base points');
const balance=(await walletBalance(db,member,now.toISOString())).balance_units,operations=sql.prepare('SELECT COUNT(*) n FROM rewards_operations').get().n;
await reconcileServiceRewards(db,{stayId:201},actor,now);await reconcileServiceRewards(db,{stayId:200},actor,now);
assert.deepEqual(sql.prepare('SELECT * FROM rewards_stay_earning_commits WHERE stay_id=200').get(),old);assert.equal((await walletBalance(db,member,now.toISOString())).balance_units,balance);assert.equal(sql.prepare('SELECT COUNT(*) n FROM rewards_operations').get().n,operations);
const saved=JSON.parse(sql.prepare('SELECT snapshot FROM rewards_service_agreements WHERE direct_stay_id=201').get().snapshot);assert.equal(saved.config.stay_pass_vip_multiplier.numerator,1);assert.equal(saved.config.vip_multiplier.numerator/saved.config.vip_multiplier.denominator,1.5);assert.equal(saved.config.stay_pass_points_policy.revision,vipPassPointsPolicy.revision);assert.equal(saved.locked_terms.config.vip_multiplier.numerator,3);
const line={size:'small',tier:'vip',service:'overnight',quantity_units:10000,paid_cents:40000,entitled_cents:40000,settled:true,completed:true};assert.equal(earnedStampUnits({...line,funding:'cash'},passPointsConfig(initialRewards,after)),15000);assert.equal(earnedStampUnits({...line,funding:'free'},passPointsConfig(initialRewards,after)),0);
assert.equal(passPointsConfig(initialRewards,new Date(cut-1).toISOString()).stay_pass_vip_multiplier,undefined);assert.equal(passPointsConfig(initialRewards,new Date(cut).toISOString()).stay_pass_vip_multiplier.numerator,1);
assert.equal(sql.prepare('SELECT SUM(amount_cents) n FROM rewards_spending_transactions').get().n,21000,'VIP qualifying cash spend unchanged');assert.equal(sql.prepare('PRAGMA foreign_key_check').all().length,0);
console.log('VIP Stay Pass 1x passed: effective-time boundary, pre-policy points preserved, VIP cash 1.5x, Member unchanged, mixed funding, medium Day Care, multi-dog family, no late/free points, stable spending, immutable policy evidence and idempotent replay. No production writes.');
