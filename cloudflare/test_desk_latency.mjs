import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {checkoutState} from './stay_summary.mjs';
import {queueServiceRewards} from './rewards/hooks.mjs';
const sql=new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE stays(id INTEGER PRIMARY KEY,status TEXT,cancelled_at TEXT);
 CREATE TABLE boarding_charges(stay_id INTEGER,details TEXT);
 INSERT INTO stays VALUES(1,'checked_in',NULL),(2,'checked_in',NULL),(3,'completed',NULL);
 INSERT INTO boarding_charges VALUES(2,'{"version":1,"stay_pass":{}}');`);
const db={prepare:q=>({bind:id=>({first:()=>sql.prepare(q).get(id)})})};
assert.deepEqual(await checkoutState(db,1),{status:'checked_in',cancelled_at:null,stay_pass:false});
assert.equal((await checkoutState(db,2)).stay_pass,true);
assert.equal((await checkoutState(db,3)).status,'completed');
assert.equal(await checkoutState(db,4),null);
sql.close();
for(const target of [{stayId:1},{bookingId:2}]){
 let stored=false,background,release,finished=false;
 const gate=new Promise(resolve=>{release=resolve});
 const env={REWARDS_ENVIRONMENT:'staging',REWARDS_PREVIEW:'1',REWARDS_WRITES:'1',REWARDS_SERVICE_WRITES:'1',
 DB:{prepare:q=>({first:async()=>null,bind:()=>({
  async run(){assert.match(q,/INSERT INTO rewards_reconciliation_jobs/);await Promise.resolve();stored=true;},
  async first(){await gate;return q.includes('sqlite_master')?null:{ok:1};},
  async all(){finished=true;return {results:[]};}
 })})}};
 const ctx={waitUntil(p){assert.ok(stored);background=p;}};
 await queueServiceRewards(env,target,{id:1,email:'test@example.test',is_admin:true},ctx);
 assert.ok(stored&&background&&!finished);
 release();await background;assert.ok(finished);
}
console.log('Checkout routing and durable enqueue before background processing passed.');
