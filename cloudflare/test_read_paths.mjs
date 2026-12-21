import {reportChoices} from "./reports.mjs";
import {experienceOverview,familyNotifications} from "./rewards/family_experience.mjs";
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ledgerList} from './ledger.mjs';
import {dailyCareOverview} from './daily_care.mjs';
import {familyPendingCount} from './family_experience_staff.mjs';
import {careNotifications} from './care_interactions.mjs';
import {pendingRequestCount} from './customer_booking.mjs';

const sql=new DatabaseSync(':memory:');
sql.exec(`
 CREATE TABLE app_users(id,active,display_name);
 CREATE TABLE staff_access_identities(user_id,email);
 INSERT INTO app_users VALUES(1,1,'Test');
 INSERT INTO staff_access_identities VALUES(1,'staff@example.test');
 CREATE TABLE customers(id,name,archived);
 CREATE TABLE dogs(id,customer_id,name,archived);
 CREATE TABLE dog_photos(dog_id);
 CREATE TABLE stays(id,status,customer_id,checkin,checkout,cancelled_at,actual_checkin_at,intake,stay_number);
 CREATE TABLE stay_dogs(stay_id,dog_id);
 INSERT INTO customers VALUES(1,'Test',0);
 INSERT INTO dogs VALUES(1,1,'Pup',0);
 INSERT INTO stays VALUES(1,'checked_in',1,'2026-01-01',date('now','+7 hours'),NULL,NULL,'{}','T1');
 INSERT INTO stay_dogs VALUES(1,1);
 CREATE TABLE transactions(id INTEGER PRIMARY KEY,occurred_on,kind,category,description,amount,customer_id,stay_id,merchant,payment_method,reference,note,receipt,cloud_ledger_revision,payment_type,auto_stay,payment_key,deposit_appointment_id);
 CREATE TABLE rewards_refund_effects(refund_transaction_id);
 CREATE TABLE rewards_refund_allocations(original_spending_id);
 CREATE TABLE rewards_spending_transactions(id,source_transaction_id);
 CREATE TABLE rewards_birthday_gifts(expense_transaction_id);
 WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<201)
 INSERT INTO transactions(id,occurred_on,kind,amount) SELECT i,'2026-01-10','income',i FROM n;
 INSERT INTO rewards_refund_effects VALUES(201);
 INSERT INTO rewards_refund_allocations VALUES(1);
 INSERT INTO rewards_spending_transactions VALUES(1,191);
 INSERT INTO rewards_birthday_gifts VALUES(177);
 CREATE TABLE family_pet_care(dog_id,customer_id,fields,revision,reviewed_revision);
 CREATE TABLE care_events(id,stay_id,dog_id,activity_label,kind,recorded_at,customer_visible);
 CREATE TABLE care_photos(event_id);
 CREATE TABLE care_videos(event_id);
 CREATE TABLE daily_care_tasks(day,actor_id);
 CREATE TABLE care_comments(id,event_id,parent_id,author_kind);
 CREATE TABLE care_comment_state(comment_id,deleted_at);
 CREATE TABLE care_comment_reads(comment_id,user_id);
 INSERT INTO care_events VALUES(1,1,1,NULL,'walk','2026-01-02',1);
 INSERT INTO care_comments VALUES(1,1,NULL,'guardian'),(2,1,NULL,'guardian'),(3,1,NULL,'guardian');
 INSERT INTO care_comment_state VALUES(2,'2026-01-02');
 INSERT INTO care_comment_reads VALUES(3,1);
 CREATE TABLE family_special_requests(id,customer_id,trip_id,trip_kind,category,body,status);
 CREATE TABLE appointments(id,customer_id,stay_id);
 CREATE TABLE family_pickups(stay_id,customer_id,status,created_at);
 CREATE TABLE family_home_feedback(stay_id,customer_id,status);
 CREATE TABLE customer_booking_requests(status);
 CREATE TABLE public_booking_intakes(status,converted_request_id);
 INSERT INTO family_pickups VALUES(1,1,'submitted','2026-01-02'),(1,1,'ready','2026-01-02');
 INSERT INTO customer_booking_requests VALUES('awaiting_confirmation');
 INSERT INTO public_booking_intakes VALUES('awaiting_confirmation',NULL),('awaiting_confirmation',1);
`);
let trips=0;
const db={
 prepare(query){
  let args=[];
  return {
   bind(...values){args=values;return this},
   async first(){trips++;return sql.prepare(query).get(...args)||null},
   rows(){return {results:sql.prepare(query).all(...args)}},
   async all(){trips++;return this.rows()}
  }
 },
 async batch(statements){trips++;return statements.map(stmt=>stmt.rows())}
};
const actor={id:1,email:'staff@example.test'},now=new Date('2026-01-02T03:00:00Z');
for(const limit of [25,200]){
 trips=0;
 const page=await ledgerList(db,new URLSearchParams({export:limit===200?'1':'0'}),now);
 assert.equal(page.transactions.length,limit);
 assert.deepEqual(page.transactions.filter(t=>t.managed).map(t=>t.id),[201,191,177]);
 assert.ok(trips<=3);
}
trips=0;
const overview=await dailyCareOverview(db,actor,now);
assert.equal(overview.dogs[0].latest_activity,'walk');
assert.equal(trips,2);
assert.equal((await careNotifications(db,actor,true)).unread_count,1);
assert.equal(await familyPendingCount(db,actor),1);
await assert.rejects(()=>familyPendingCount(db,{...actor,id:2}),/forbidden/);
assert.equal(await pendingRequestCount(db),2);
console.log('Passed ledger, daily care and notification summary checks');
trips=0;
for(const name of ['customers','coupons'])assert.deepEqual(await reportChoices(db,name),{customers:[],categories:[]});
assert.equal(trips,0);
assert.equal((await reportChoices(db,'finance')).customers.length,0);
assert.equal((await reportChoices(db,'boarding')).customers.length,1);
assert.equal(trips,2);

sql.exec(`
 ALTER TABLE family_pickups ADD COLUMN updated_at TEXT;
 UPDATE family_pickups SET updated_at=created_at;
 CREATE TABLE family_notice_state(customer_id,seen_at);
 INSERT INTO dogs VALUES(2,2,'Other family',0);
 INSERT INTO care_events VALUES(2,1,2,NULL,'walk','2026-01-02',1),(3,1,1,NULL,'walk','2026-01-02',0);
`);
const env={DB:db,FAMILY_PROFILE_SECRET:'synthetic-only-a-long-secret-32-characters'};
const session={customer_id:1,access_id:'test',settings:{current:true,pets:true}};
const profile=await experienceOverview(env,session);
assert.equal(profile.trips.length,1);
assert.deepEqual(profile.pets.map(p=>p.name),['Pup']);
assert.equal((await familyNotifications(env,session)).unread_count,2);
assert.equal((await familyNotifications(env,{...session,settings:{}})).items.length,0);
console.log('Passed report filter and family visibility checks');
