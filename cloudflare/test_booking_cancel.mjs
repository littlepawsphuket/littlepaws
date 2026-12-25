import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {cancelBooking} from './booking_cancel.mjs';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(process.argv[2],'utf8'));
sql.exec(readFileSync(new URL("./customer_advances.sql",import.meta.url),"utf8"));
sql.exec(`INSERT INTO app_users(id,username,password_hash,display_name,is_admin) VALUES(1,'test','-','Test',1);
INSERT INTO staff_access_identities VALUES('test@example.com',1);
INSERT INTO customers(id,name) VALUES(1,'Test');`);
const db={
  prepare:q=>({bind:(...args)=>()=>({meta:sql.prepare(q).run(...args)})}),
  batch(writes){
    sql.exec('BEGIN');
    try{const result=writes.map(run=>run());sql.exec('COMMIT');return result;}
    catch(e){sql.exec('ROLLBACK');throw e;}
  }
};
const actor={id:1,email:'test@example.com',is_admin:true};
const get=q=>Object.values(sql.prepare(q).get())[0];
for(const [index,[mode,paid,refund]] of [['keep',0,0],['keep',100000,0],['refund',100000,25025],['refund',100000,100000],['credit',100000,0],['credit',100000,0]].entries()){
  const id=index+1;
  sql.exec(`INSERT INTO appointments(id,customer_id,checkin,checkout,charged_nights,agreed_total) VALUES(${id},1,'2027-01-02','2027-01-03',1,1700)`);
  if(paid)for(const amount of [300,700])sql.exec(`INSERT INTO transactions(occurred_on,kind,category,description,amount,customer_id,deposit_appointment_id,payment_type,payment_key)
    VALUES('2027-01-01','income','test','test',${amount},1,${id},'deposit','${id}-${amount}')`);
  const run=(patch={},user=actor)=>cancelBooking(db,id,user,{customer:1,revision:null,reason:'test',mode,paid,refund,...patch});
  assert.equal(await run({},{...actor,is_admin:false}),403);
  assert.equal(await run({mode:'refund',refund:paid+1}),400);
  assert.equal(await run({revision:'stale'}),409);
  assert.equal(await run({paid:paid+1}),409);
  if(id===6){
    sql.exec("CREATE TRIGGER fail BEFORE INSERT ON customer_advance_ledger BEGIN SELECT RAISE(ABORT,'failure');END;");
    await assert.rejects(run(),/failure/);
    assert.equal(get('SELECT status FROM appointments WHERE id=6'),'pending');
    assert.equal(get('SELECT count(*) FROM customer_advance_lots'),2);
    break;
  }
  assert.equal(await run(),200);
  assert.equal(await run(),409);
  assert.equal(get('SELECT status FROM appointments WHERE id='+id),'cancelled');
  assert.equal(get("SELECT coalesce(sum(round(amount*100)),0) FROM transactions WHERE kind='refund' AND deposit_appointment_id="+id),refund);
  assert.equal(get("SELECT coalesce(sum(round(amount*100)),0) FROM transactions WHERE kind='income' AND deposit_appointment_id="+id),paid);
}
assert.equal(get('SELECT balance_cents FROM customer_advance_accounts'),100000);
console.log('Cancellation tests passed');
