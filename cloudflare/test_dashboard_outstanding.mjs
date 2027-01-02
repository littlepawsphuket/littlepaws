import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {dashboardOverview} from './dashboard.mjs';

const sql=new DatabaseSync(':memory:');
sql.exec(`
CREATE TABLE stays(id,customer_id,status,payment_tracking,cancelled_at,actual_checkin_at,checkin,agreed_total,intake,charged_nights);
CREATE TABLE stay_dogs(stay_id,dog_id); CREATE TABLE dogs(id,name);
CREATE TABLE transactions(stay_id,customer_id,amount,payment_type,kind,auto_stay);
CREATE TABLE boarding_charges(stay_id,appointment_id,extra_charges,details);
CREATE TABLE appointments(id,stay_id);
INSERT INTO stays VALUES
(1,1,'checked_in',1,NULL,'2026-12-31T18:00:00Z','2026-12-31',400,NULL,1),
(2,2,'completed',1,NULL,NULL,'2027-01-02',300,NULL,1),
(3,3,'completed',0,NULL,NULL,'2027-01-02',500,NULL,1),
(4,4,'checked_in',1,'void',NULL,'2027-01-02',500,NULL,1),
(5,5,'booked',1,NULL,NULL,'2027-01-02',600,NULL,1);
INSERT INTO stay_dogs VALUES(1,1),(1,2),(6,3);
INSERT INTO dogs VALUES(3,'Mochi');
INSERT INTO stays VALUES(6,6,'checked_in',1,NULL,NULL,'2026-12-30',500,NULL,1);
INSERT INTO transactions VALUES(6,6,500,'checkin','income',0);
INSERT INTO boarding_charges VALUES(6,NULL,'[{"name":"Food","amount_cents":40000},{"amount_cents":9000,"voided_at":"void"}]','{}');
INSERT INTO boarding_charges VALUES(1,NULL,'[{"amount_cents":5000}]','{}');
INSERT INTO transactions VALUES(1,1,200,'deposit','income',0);
`);
// Exercise the actual stats query, stubbing unrelated dashboard feeds.
const db={
  batch:list=>Promise.all(list.map(item=>item.all())),
  prepare(query){return {
    bind(...args){this.args=args;return this},
    first(){return null},
    all(){
      if(query.includes('AS outstanding_cents')||query.includes('AS stays,'))return {results:sql.prepare(query.replaceAll("date('now','+7 hours')","date('2027-01-02')")).all(...this.args)};
      if(query.includes('AS balance_cents'))return {results:[{month:'2027-01',balance_cents:375000}]};
      if(query.includes('AS received') && this.args[0]==='2027-01-01'){
        const received=31500+sql.prepare("SELECT COALESCE(SUM(amount*100),0) AS paid FROM transactions WHERE payment_type='additional'").get().paid;
        return {results:[{month:'2027-01',kind:'income',cents:received,received}]};
      }
      return {results:[]};
    }
  }}
};
const jan=()=>dashboardOverview(db,'2027-01','2027-01');
const result=await jan();
assert.equal(result.outstanding_cents,95000);
assert.equal(result.gross_cents,501500);
assert.equal(result.totals.cash_flow_cents,31500);
assert.equal((await dashboardOverview(db,'2027-02','2027-02')).outstanding_cents,0);
assert.equal(result.carried_cents,40000);
assert.equal(result.unpaid[0].dogs,'Mochi');
assert.deepEqual(result.unpaid[0].extras,[{name:'Food',cents:40000}]);
const both=await dashboardOverview(db,'2026-12','2027-01');
assert.equal(both.carried_cents,0);
assert.equal(both.outstanding_cents,95000);
sql.exec("INSERT INTO transactions VALUES(6,6,150,'additional','income',0)");
assert.equal((await jan()).carried_cents,25000);
sql.exec("INSERT INTO transactions VALUES(6,6,250,'additional','income',0)");
assert.equal((await jan()).carried_cents,0);
assert.equal((await jan()).unpaid.length,2);
assert.equal((await jan()).received_cents,71500);
assert.equal((await jan()).gross_cents,result.gross_cents);
assert.equal('unpaid' in await dashboardOverview(db,null,null,false),false);
sql.exec("INSERT INTO transactions VALUES(1,1,250,'additional','income',0)");
assert.equal((await jan()).outstanding_cents,30000);
assert.equal('outstanding_cents' in await dashboardOverview(db,null,null,false),false);
