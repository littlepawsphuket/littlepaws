import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {stampUnits,stampLabel,earnedStampUnits,redemptionUnits,refundStampUnits,stampExpiry,stampRefundSlice,vipDiscount,effectiveTier,qualification,rollingStart} from './rules.mjs';
import {enrollMember,adjustStamps,walletBalance,walletLots,members,memberDetail,saveTimelinePermissions,timelineFlags} from './repository.mjs';
import {timelineRewards,timelineRewardsMarkup,rewardsEnabled} from './timeline.mjs';
import {rewardsRoute} from './routes.mjs';
import {importPaidStayPass} from './stay_pass.mjs';
const key=()=>crypto.randomUUID().replaceAll('-','');
const actor={id:1,email:'admin@example.test',is_admin:1},now=new Date('2026-11-28T03:00:00.000Z');
const sql=await readFile(new URL('./migrations/001_foundation.sql',import.meta.url),'utf8');
export const fixtureSql=`PRAGMA foreign_keys=ON;
 CREATE TABLE app_users(id INTEGER PRIMARY KEY,active INTEGER,is_admin INTEGER);
 CREATE TABLE staff_access_identities(user_id INTEGER,email TEXT);
 CREATE TABLE customers(id INTEGER PRIMARY KEY,name TEXT,contact TEXT,archived INTEGER DEFAULT 0);
 CREATE TABLE dogs(id INTEGER PRIMARY KEY,customer_id INTEGER,name TEXT,size TEXT,profile TEXT,archived INTEGER DEFAULT 0);
 CREATE TABLE transactions(id INTEGER PRIMARY KEY,amount REAL,customer_id INTEGER,kind TEXT,payment_type TEXT);
 CREATE TABLE stay_passes(id TEXT PRIMARY KEY,customer_id INTEGER,purchase_at TEXT,snapshot TEXT);
 CREATE TABLE stay_pass_payment_links(id TEXT PRIMARY KEY,pass_id TEXT,transaction_id INTEGER,purpose TEXT,amount_cents INTEGER);
 INSERT INTO app_users VALUES(1,1,1),(2,1,0),(3,0,1);
 INSERT INTO staff_access_identities VALUES(1,'admin@example.test'),(2,'staff@example.test'),(3,'inactive@example.test');
 INSERT INTO customers(id,name,contact) VALUES(1,'Synthetic family <script>','private synthetic contact'),(2,'Second synthetic family','');
 INSERT INTO dogs(id,customer_id,name,size,profile) VALUES(1,1,'Synthetic dog','medium','{}'),(2,2,'Other family dog','small','{}');
 INSERT INTO transactions(id,amount) VALUES(1,5100);`;

const sqlite=new DatabaseSync(':memory:');sqlite.exec(fixtureSql);sqlite.exec(sql);sqlite.exec(sql);sqlite.exec(await readFile(new URL('./migrations/002_membership_periods.sql',import.meta.url),'utf8'));
export function sqliteAdapter(sqlite){return {prepare(sql){let args=[];const stmt={bind(...a){args=a;return stmt;},async first(){return sqlite.prepare(sql).get(...args)||null;},async all(){return /^\s*(SELECT|WITH|PRAGMA)/i.test(sql)?{results:sqlite.prepare(sql).all(...args)}:{results:[],meta:{changes:sqlite.prepare(sql).run(...args).changes}};},async run(){return {meta:{changes:sqlite.prepare(sql).run(...args).changes}};}};return stmt;},async batch(statements){sqlite.exec('BEGIN');try{const r=[];for(const s of statements)r.push(await s.all());sqlite.exec('COMMIT');return r;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};}

function pureRules(){
 for(const [size,member,vip] of [['small',10000,15000],['medium',12500,18750],['large',15000,22500]]){
  const base={size,tier:'member',service:'overnight',quantity_units:10000,paid_cents:40000,entitled_cents:40000,settled:true,completed:true};
  assert.equal(earnedStampUnits(base),member);assert.equal(earnedStampUnits({...base,tier:'vip'}),vip);assert.equal(earnedStampUnits({...base,tier:'vip',service:'daycare'}),vip/2);
  for(const change of [{completed:false},{settled:false},{funding:'stay_pass'},{funding:'free'}])assert.equal(earnedStampUnits({...base,...change}),0);
 }
 const base={size:'small',tier:'vip',service:'overnight',quantity_units:30000,paid_cents:114000,entitled_cents:114000,settled:true,completed:true};
 assert.equal(earnedStampUnits(base)*2+earnedStampUnits({...base,size:'large'}),157500);
 assert.equal(earnedStampUnits({...base,tier:'member',quantity_units:10000,paid_cents:32000,entitled_cents:40000}),8000);
 assert.equal(earnedStampUnits({...base,quantity_units:10000,paid_cents:38000,entitled_cents:38000}),15000);
 assert.equal(earnedStampUnits({...base,tier:'member',quantity_units:10000,paid_cents:1,entitled_cents:3}),3333);
 assert.equal(stampRefundSlice(9375,2,0,1)+stampRefundSlice(9375,2,1,2),9375);
 assert.equal(redemptionUnits([{dog_id:1,size:'medium',nights:1}]),200000);
 assert.equal(stampLabel(stampUnits('19.25')-187500),'0.5');assert.throws(()=>stampUnits('1.00001'));
 assert.equal(qualification(999900).qualified,false);assert.equal(qualification(1000000).qualified,true);
 assert.equal(vipDiscount({tier:'vip',service:'overnight',amount_cents:50000}).net_cents,47500);
 assert.equal(vipDiscount({tier:'vip',service:'daycare',amount_cents:25000}).discount_cents,0);
 assert.equal(vipDiscount({tier:'vip',service:'overnight',amount_cents:50000,funding:'stay_pass'}).discount_cents,0);
 assert.equal(vipDiscount({tier:'vip',service:'overnight',amount_cents:50000,other_discount:true}).discount_cents,0);
 assert.equal(stampExpiry(now.toISOString()).last_valid_day,'2027-11-27');
 assert.throws(()=>stampExpiry('2024-02-29T03:00:00.000Z'),/leap_day/);
 assert.equal(rollingStart(now.toISOString()),'2025-11-28T00:00:00+07:00');
 const arrival='2026-12-08T03:00:00.000Z';assert.equal(refundStampUnits({units:187500,arrival,notified:'2026-12-01T16:59:59.000Z',cause:'customer'}).returned_units,187500);
 assert.equal(refundStampUnits({units:187500,arrival,notified:'2026-12-01T17:00:00.000Z',cause:'customer'}).returned_units,93750);
 assert.equal(refundStampUnits({units:9375,arrival,notified:'2026-12-02T03:00:00.000Z',cause:'customer'}).returned_units,4688);
 assert.equal(refundStampUnits({units:187500,arrival,notified:arrival,cause:'no_show'}).returned_units,0);
 assert.throws(()=>refundStampUnits({units:187500,arrival,notified:'2026-12-02T03:00:00.000Z',cause:'no_show'}),/no_show_before/);
 assert.equal(effectiveTier({tier:'vip',vip_starts_at:'2026-01-01T00:00:00.000Z',vip_expires_at:'2026-11-28T03:00:00.000Z'},now.toISOString()),'member');
 assert.equal(rewardsEnabled({REWARDS_PREVIEW:'1',REWARDS_ENVIRONMENT:'production'}),false);
}

export async function repositoryTests(db,injectFailure){
 const first=await enrollMember(db,1,actor,now),id=first.member.id;assert.equal(first.member.member_number,'LP-000001');assert.equal((await enrollMember(db,1,actor,now)).replayed,true);
 await assert.rejects(()=>enrollMember(db,2,{id:2,email:'staff@example.test'},now),/forbidden/);
 await assert.rejects(()=>enrollMember(db,2,{id:3,email:'inactive@example.test'},now),/forbidden/);
 const second=await enrollMember(db,2,actor,now);assert.match(second.member.member_number,/^LP-\d{6}$/);assert.notEqual(second.member.member_number,first.member.member_number);
 const grant={member_id:id,expected_revision:0,delta_units:100000,reason:'Synthetic initial lot',key:key()};
 assert.equal((await adjustStamps(db,grant,actor,new Date('2026-11-01T03:00:00Z'))).status,'saved');
 assert.equal((await adjustStamps(db,grant,actor,now)).replayed,true);
 await assert.rejects(()=>adjustStamps(db,{...grant,delta_units:200000},actor,now),/idempotency_conflict/);
 await adjustStamps(db,{...grant,expected_revision:1,delta_units:200000,key:key()},actor,new Date('2026-11-10T03:00:00Z'));
 const requests=[{...grant,expected_revision:2,delta_units:-250000,key:key()},{...grant,expected_revision:2,delta_units:-250000,key:key()}];
 const race=await Promise.all(requests.map(r=>adjustStamps(db,r,actor,now)));assert.deepEqual(race.map(r=>r.status).sort(),['conflict','saved']);assert.equal((await walletBalance(db,id,now.toISOString())).balance_units,50000);
 assert.equal((await walletLots(db,id,now.toISOString())).length,1); // oldest lot consumed first
 await assert.rejects(()=>adjustStamps(db,{...grant,expected_revision:3,delta_units:-50001,key:key()},actor,now),/insufficient_stamps/);
 await assert.rejects(()=>adjustStamps(db,{...grant,expected_revision:3,delta_units:'100',key:key()},actor,now),/invalid_number/);
 if(injectFailure){await injectFailure(true);await assert.rejects(()=>adjustStamps(db,{...grant,expected_revision:3,key:key()},actor,now),/simulated_audit_failure/);await injectFailure(false);assert.equal((await memberDetail(db,id,actor,now)).member.revision,3);assert.equal((await walletBalance(db,id,now.toISOString())).balance_units,50000);}
 const hidden=await timelineRewards(db,1,now.toISOString());assert.equal(hidden.summary.balance_units,50000);assert.equal(hidden.badge,true);assert(!JSON.stringify(hidden).includes('customer_id'));assert(!JSON.stringify(hidden).includes('spending_cents'));
 const flags=Object.fromEntries(timelineFlags.map(k=>[k,true]));const settings={member_id:id,expected_revision:3,key:key(),reason:'Synthetic consent',flags};assert.equal((await saveTimelinePermissions(db,settings,actor,now)).status,'saved');
 const visible=await timelineRewards(db,1,now.toISOString());assert.equal(visible.summary.balance_units,50000);assert.equal(visible.summary.choices[1].needed_units,150000);assert(!JSON.stringify(visible).includes('spending_cents'));
 await saveTimelinePermissions(db,{...settings,expected_revision:4,key:key(),flags:{...flags,summary_enabled:false}},actor,now);const rehidden=await timelineRewards(db,1,now.toISOString());assert.equal(rehidden.summary,undefined);
 assert.ok((await timelineRewards(db,2,now.toISOString())).summary);assert.equal(await timelineRewards(db,999,now.toISOString()),null);
 assert(timelineRewardsMarkup(visible,'en').includes('one shared balance'));assert(!timelineRewardsMarkup(visible).includes('private synthetic contact'));
 assert.equal((await walletBalance(db,id,'2027-11-10T17:00:00.000Z')).balance_units,0);
 assert.equal((await members(db,'Synthetic dog',actor,now)).members.length,1);
 const before=await db.prepare('SELECT COUNT(*) n FROM rewards_stamp_transactions').first();await timelineRewards(db,1,now.toISOString());await timelineRewards(db,1,now.toISOString());assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_stamp_transactions').first()).n,before.n);
 assert.equal((await db.prepare('SELECT amount FROM transactions WHERE id=1').first()).amount,5100);
 await db.batch([
  db.prepare("INSERT INTO transactions VALUES(200,6375,2,'income','stay_pass'),(201,7650,2,'income','stay_pass'),(202,5100,1,'income','stay_pass')"),
  db.prepare('INSERT INTO stay_passes VALUES(?,?,?,?),(?,?,?,?),(?,?,?,?)').bind('pass-a',2,now.toISOString(),JSON.stringify({paid_cents:637500}),'pass-b',2,'2026-11-29T03:00:00.000Z',JSON.stringify({paid_cents:765000}),'pass-c',1,now.toISOString(),JSON.stringify({paid_cents:510000})),
  db.prepare("INSERT INTO stay_pass_payment_links VALUES('sale-a','pass-a',200,'sale',637500),('sale-b','pass-b',201,'sale',765000),('sale-c','pass-c',202,'sale',510000)")
 ]);
 const passResult=await importPaidStayPass(db,'pass-a',actor,now);assert.equal(passResult.upgraded,true);assert.equal((await importPaidStayPass(db,'pass-a',actor,now)).replayed,true);
 const vip=await memberDetail(db,second.member.id,actor,now);assert.equal(vip.member.current_tier,'vip');assert.equal(vip.member.vip_expires_at,'2027-11-27T17:00:00.000Z');assert.equal(vip.wallet.balance_units,0);
 const repeat=await importPaidStayPass(db,'pass-b',actor,new Date('2026-11-29T03:00:00.000Z'));assert.equal(repeat.upgraded,false);assert.equal((await memberDetail(db,second.member.id,actor,now)).member.vip_expires_at,vip.member.vip_expires_at);
 assert.equal((await db.prepare("SELECT SUM(amount_cents) total FROM rewards_spending_transactions WHERE member_id=?").bind(second.member.id).first()).total,1402500);
 await db.prepare("UPDATE rewards_memberships SET tier='vip',vip_starts_at='2026-01-01T00:00:00.000Z',vip_expires_at='2028-01-01T00:00:00.000Z' WHERE id=?").bind(id).run();
 await importPaidStayPass(db,'pass-c',actor,now);assert.equal((await memberDetail(db,id,actor,now)).member.vip_expires_at,'2028-01-01T00:00:00.000Z');
 assert.equal((await db.prepare("SELECT COUNT(*) n FROM rewards_notifications WHERE kind='first_pass_vip'").first()).n,2);

}
pureRules();await repositoryTests(sqliteAdapter(sqlite),async enabled=>sqlite.exec(enabled?"CREATE TRIGGER fail_rewards_audit BEFORE INSERT ON rewards_audit_logs BEGIN SELECT RAISE(ABORT,'simulated_audit_failure');END;":'DROP TRIGGER fail_rewards_audit'));
assert.throws(()=>sqlite.exec('DELETE FROM rewards_stamp_transactions'),/immutable/);
const db=sqliteAdapter(sqlite),env={DB:db,REWARDS_PREVIEW:'1',REWARDS_ENVIRONMENT:'development',REWARDS_WRITES:'1'};
const route=(path,options={},overrides={},who=actor)=>rewardsRoute(new Request('https://staff.test'+path,options),{...env,...overrides},who);
assert.equal((await route('/api/rewards/dashboard',{}, {REWARDS_ENVIRONMENT:'production'})).status,404);
assert.equal((await route('/api/rewards/dashboard',{}, {},{id:2,email:'staff@example.test'})).status,403);
assert.equal((await route('/api/rewards/enrol',{method:'POST',headers:{Origin:'https://evil.test','Content-Type':'application/json'},body:'{}'})).status,403);
assert.equal((await route('/api/rewards/enrol',{method:'POST',headers:{Origin:'https://staff.test','Content-Type':'application/json'},body:'{}'},{REWARDS_WRITES:'0'})).status,409);
assert.equal((await route('/api/rewards/enrol',{method:'POST',headers:{Origin:'https://staff.test','Content-Type':'application/json'},body:'{'})).status,400);
assert.equal((await route('/api/rewards/dashboard')).status,200);const page=await route('/rewards');assert.equal(page.status,200);assert(page.headers.get('Content-Security-Policy').includes("default-src 'none'"));
console.log('Rewards foundation passed: exact fixed-point rates/approved rounding, Thai boundaries, additive schema, fresh admin, enrolment, FIFO adjustments, concurrent CAS, replay conflict, audit rollback, expiry-safe reads, privacy omission and route gates. Booking/payment/automatic VIP integration is not claimed complete.');
