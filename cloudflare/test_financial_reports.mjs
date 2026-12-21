import {dashboardFinance} from './dashboard_finance.mjs';
import staff from './staff.mjs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {reportFilters,makeReport,reportChoices} from './reports.mjs';
import {financialNames} from './financial_reports.mjs';
import {reportWorkbook} from './report_xlsx.mjs';
import {reportHtml} from './report_exports.mjs';

export const sql=new DatabaseSync(':memory:');
sql.exec(`
CREATE TABLE app_users(id INTEGER PRIMARY KEY,active,is_admin,display_name,session_version,needs_password);
CREATE TABLE staff_access_identities(user_id,email);
INSERT INTO app_users VALUES(1,1,1,'Admin',0,0),(2,1,0,'Staff',0,0);
INSERT INTO staff_access_identities VALUES(1,'admin@example.test'),(2,'staff@example.test');
CREATE TABLE customers(id INTEGER PRIMARY KEY,name,archived DEFAULT 0);
CREATE TABLE dogs(id INTEGER PRIMARY KEY,name,size,customer_id);
CREATE TABLE transactions(id INTEGER PRIMARY KEY,occurred_on,kind,category,description,payment_method,amount,customer_id,receipt,auto_stay DEFAULT 0,stay_id,deposit_appointment_id,payment_type);
CREATE TABLE appointments(id INTEGER PRIMARY KEY,booking_number,customer_id,checkin,checkout,service_type,agreed_total,status,stay_id);
CREATE TABLE appointment_dogs(appointment_id,dog_id,nightly_rate_cents);
CREATE TABLE stays(id INTEGER PRIMARY KEY,stay_number,customer_id,checkin,checkout,actual_checkin_at,actual_checkout_at,intake,status,cancelled_at,agreed_total,discount_cents,charged_nights,payment_tracking);
CREATE TABLE stay_dogs(stay_id,dog_id);
CREATE TABLE boarding_charges(appointment_id,stay_id,details,extra_charges DEFAULT '[]');
CREATE TABLE customer_advance_accounts(customer_id,balance_cents);
CREATE TABLE stay_passes(id,pass_number,customer_id,purchase_at,status,snapshot);
CREATE TABLE stay_pass_credit_lots(id,pass_id,origin_value_cents,issued_units,remaining_units,reserved_units,refund_held_units,expires_at);
CREATE TABLE stay_pass_credit_transactions(id,lot_id,operation_id,stay_id,booking_id,reversal_of,kind,delta_units,before_units,after_units,recorded_at DEFAULT NULL);
CREATE TABLE stay_pass_refunds(status,amount_cents);
CREATE TABLE stay_pass_operations(id,kind);
CREATE TABLE stay_pass_payment_links(pass_id,purpose);
CREATE TABLE rewards_memberships(customer_id,tier,vip_starts_at,vip_expires_at);
CREATE TABLE rewards_service_agreements(booking_id,direct_stay_id,snapshot);
CREATE TABLE coupon_uses(stay_id,discount_cents);
CREATE TABLE rewards_birthday_gifts(dog_id,delivered_at,actual_cost_cents);
INSERT INTO customers VALUES(1,'<Test & Family>',0),(2,'B',0);
INSERT INTO dogs VALUES(1,'Dog','small',1);
INSERT INTO appointments VALUES(1,'B1',1,'2026-12-30','2027-01-02','overnight',1500,'pending',NULL),
(2,'B2',2,'2026-12-30','2026-12-31','daycare',800,'pending',NULL),
(3,'B3',1,'2026-12-01','2026-12-03','overnight',900,'completed',1);
INSERT INTO appointment_dogs VALUES(1,1,50000);
INSERT INTO stays VALUES(1,'S1',1,'2026-12-01','2026-12-03',NULL,NULL,'{}','completed',NULL,900,10000,2,1),
(2,'S2',2,'2026-07-01','2026-07-02',NULL,NULL,'{}','completed',NULL,200,0,1,0),
(3,'S3',1,'2026-12-01','2026-12-02',NULL,NULL,'{}','cancelled',NULL,750,0,1,1);
INSERT INTO stay_dogs VALUES(1,1);
INSERT INTO boarding_charges VALUES(3,NULL,'{}','[{"name":"Bath","amount_cents":5000},{"name":"Other","amount_cents":1000,"voided_at":"2026-12-01"}]'),
(1,NULL,'{}','[{"name":"Bath","amount_cents":1000}]'),(NULL,1,'{"fee_cents":1000,"rewards_redemption":{"free_value_cents":6000}}','[]');
INSERT INTO transactions VALUES
(1,'2026-12-02','income','Booking','Deposit','transfer',250,1,'proof',0,NULL,1,'deposit'),
(2,'2026-12-02','expense','Food','Food','cash',100.01,NULL,NULL,0,NULL,NULL,''),
(3,'2026-12-03','refund','Refund','Refund','qr',50,1,NULL,0,NULL,NULL,''),
(4,'2026-12-03','income','Stay','Paid','advance',300,1,NULL,0,1,NULL,'additional'),
(5,'2026-12-03','income','Stay','Auto','',200,1,NULL,1,NULL,NULL,''),
(6,'2026-11-03','income','Stay','Earlier','cash',100,2,NULL,0,NULL,NULL,'');
INSERT INTO customer_advance_accounts VALUES(1,2500);
INSERT INTO stay_passes VALUES('a','SP1',1,'2026-11-30T17:05:00Z','active','{"regular_cents":100000,"paid_cents":90000}');
INSERT INTO stay_pass_payment_links VALUES('a','sale');
INSERT INTO stay_pass_credit_lots VALUES('l','a',90000,12,8,4,0,'2027-01-05T17:00:00Z');
INSERT INTO stay_pass_operations VALUES(1,'checkin'),(2,'stay_shortening');
INSERT INTO stay_pass_credit_transactions(id,lot_id,operation_id,stay_id,booking_id,reversal_of,kind,delta_units,before_units,after_units) VALUES(1,'l',1,1,3,NULL,'stay_consumption',-8,12,4),(2,'l',2,1,3,NULL,'credit_restoration',4,4,8);
INSERT INTO rewards_memberships VALUES(1,'vip','2026-01-01','2027-01-01');
INSERT INTO rewards_service_agreements VALUES(3,NULL,'{"vip_discount_applied":true}');
INSERT INTO coupon_uses VALUES(1,3000);
INSERT INTO rewards_birthday_gifts VALUES(1,'2026-12-01T06:00:00Z',1500);
`);
let trips=0;
export const db={
 prepare(q){
   assert.match(q,/^\s*(SELECT|WITH)\b/i);
   let args=[];
   return {bind(...values){args=values;return this},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}}};
 },
 batch(list){trips++;return Promise.all(list.map(s=>s.all()))}
};
const now=new Date('2026-12-20T17:30:00Z');
const options=(extra={})=>reportFilters(new URLSearchParams({start:'2026-12-01',end:'2026-12-31',...extra}),now);
export const read=(name,extra)=>makeReport(db,name,options(extra));
export const choices=name=>reportChoices(db,name);
const totals={
 overview:[25000,10001,5000,9999,126000,151000,146000,135999],closing:[25000,10001,5000,9999],
 expenses:[10001,323,5001,'40.0%'],forecast:[151000,25000,126000,1],
 services:[125000,125000,62500,30000],advances:[25000,2500,60000,87500],
 families:[20000,1,20000,1],benefits:[20000,6000,1500,'12.6%']
};
const before=sql.prepare('SELECT total_changes() n').get().n;
for(const lang of ['th','en'])for(const name of Object.keys(financialNames)){
  trips=0;
  const r=await read(name,{lang});
  assert.equal(trips,1);
  assert.deepEqual(r.summary.map(x=>x.value),totals[name],name);
  assert.ok(r.rows.every(x=>x.values.length===r.columns.length));
  const html=reportHtml(r,{theme:'classic'},'pdf');
  assert.ok(html.includes(r.title)&&!html.includes('<Test & Family>'));
  assert.ok(reportWorkbook(r).size>500);
  if(name==='overview'){
    assert.equal(r.summary[0].previous,10000);
    for(const output of [html,reportHtml(r,{},'png'),await reportWorkbook(r).text()]){
      for(const date of ['01/11/2026','30/11/2026','21/12/2026','02/12/2026'])assert.ok(output.includes(date),date);
      assert.doesNotMatch(output,/2026-12-02/);
      assert.ok(output.includes(r.summary.at(-1).label));
    }
    assert.equal(r.chart.months[0].month,'2026-12-02');
    assert.deepEqual((await read('overview',{start:'2026-12-02',end:'2026-12-02'})).summary.slice(-4).map(s=>s.value),[0,25000,25000,14999]);
    assert.deepEqual((await read('overview',{start:'2026-12-30',end:'2026-12-30'})).summary.slice(-4).map(s=>s.value),[126000,126000,126000,126000]);
    assert.equal(r.groups[0].items[0][1],65000);
  }
  if(name==='advances')assert.equal(r.start,'2026-12-21');
  if(name==='families')assert.ok(r.groups.some(g=>g.items.some(([k,v])=>k==='B'&&v===10000)));
  if(name!=='advances'){
    const empty=await read(name,{start:'2020-01-01',end:'2020-01-01',lang});
    assert.ok(!JSON.stringify(empty).includes('NaN'));
    assert.ok(reportWorkbook(empty).size>500);
  }
}
assert.equal((await read('forecast',{basis:'checkout'})).summary[2].value,0);
assert.equal((await read('services',{service:'daycare'})).rows.length,0);
assert.equal((await read('expenses',{category:'Other'})).rows.length,0);
assert.equal(options({basis:'x'}),null);
export const route=(path,actor='admin')=>staff.fetch(new Request('https://staff.example.test/api/reports/'+path),{DB:db,ACCESS_AUDIENCE:'reports'},{access:{aud:'reports',getIdentity:async()=>({email:actor+'@example.test'})}});
for(const name of Object.keys(financialNames)){
  assert.equal((await route(name,'staff')).status,403);
  const suffix='?start=2026-12-01&end=2026-12-31';
  const response=await route(name+suffix);
  assert.equal(response.status,200,name);
  assert.equal((await response.json()).report.name,name);
  const excel=await route(name+'.xlsx'+suffix);
  assert.equal(excel.status,200);
  assert.equal((await excel.blob()).size>500,true);
}
assert.equal(sql.prepare('SELECT total_changes() n').get().n,before);
const dashboard=await dashboardFinance(db,'2026-12','2026-12');
assert.equal(dashboard.received_cents,25000,'exclude prior months, advance applications and legacy entries, before refunds and expenses');
console.log('Passed eight financial reports, filters, TH/EN, read-only checks, workbook and print layout generation.');

