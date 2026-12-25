// Run against an empty application schema.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {saveStayExam} from './stay_edits.mjs';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(process.argv[2],'utf8'));
const db={prepare(query){
 const stmt=sql.prepare(query);
 return {bind:(...args)=>({first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})})};
}};
const actor={id:1,email:'staff@example.test'};
sql.exec(`
 INSERT INTO app_users(id,username,display_name,password_hash,is_admin,active,needs_password) VALUES(1,'staff','Staff','test',0,1,0);
 INSERT INTO staff_access_identities(email,user_id) VALUES('staff@example.test',1);
 INSERT INTO customers(id,name) VALUES(1,'Test');
 INSERT INTO stays(id,customer_id,checkin,checkout,status,intake,agreed_total)
 VALUES(1,1,'2026-12-25','2026-12-27','checked_in','{"food_packed":"1","scheduled_pickup":{"time":"18:00"},"service_type":"overnight"}',800);
`);
const read=()=>sql.prepare('SELECT * FROM stays WHERE id=1').get();
const original=read();
const form={revision:original.cloud_revision,exam:{exam_eyes:'normal',exam_skin:'abnormal',health_note:'Note'}};
const save=async(data,user=actor)=>(await saveStayExam(db,1,data,user)).status;
assert.equal(await save(form,{...actor,email:'other@example.test'}),'conflict');
assert.equal(await save({...form,exam:{food:'changed'}}),'invalid');
assert.equal(await save({...form,exam:{exam_eyes:'x'}}),'invalid');
assert.equal(await save({...form,exam:{staff_note:'x'.repeat(601)}}),'invalid');
assert.equal(await save(form),'saved');
assert.deepEqual(JSON.parse(read().intake),{...JSON.parse(original.intake),...form.exam});
assert.deepEqual({...read(),intake:original.intake,cloud_revision:original.cloud_revision},{...original});
assert.equal(await save(form),'conflict');
sql.exec("UPDATE stays SET status='completed'");
assert.equal(await save({revision:read().cloud_revision,exam:{exam_skin:'normal'}}),'saved');
assert.deepEqual(JSON.parse(read().intake),{...JSON.parse(original.intake),exam_skin:'normal'});
sql.exec("UPDATE stays SET status='cancelled'");
assert.equal(await save({revision:read().cloud_revision,exam:{}}),'conflict');
console.log('Exam edits passed: staff, completed stay, invalid fields, stale edits, preserved financial and intake details');
