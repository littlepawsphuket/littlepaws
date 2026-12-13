import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {fixtureSql,sqliteAdapter} from './test_rewards.mjs';
import {enrollMember} from './repository.mjs';
import {familyProfileSection} from './profile_data.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(fixtureSql+`
 CREATE TABLE system_settings(key TEXT PRIMARY KEY,value TEXT);
 CREATE TABLE appointments(id INTEGER PRIMARY KEY,customer_id INTEGER,booking_number TEXT,checkin TEXT,checkout TEXT,service_type TEXT,status TEXT,stay_id INTEGER);
 CREATE TABLE appointment_dogs(appointment_id INTEGER,dog_id INTEGER);
 CREATE TABLE boarding_charges(appointment_id INTEGER,details TEXT);
 CREATE TABLE stays(id INTEGER PRIMARY KEY,customer_id INTEGER,stay_number TEXT,checkin TEXT,checkout TEXT,charged_nights REAL,status TEXT,cancelled_at TEXT,actual_checkin_at TEXT,actual_checkout_at TEXT,intake TEXT);
 CREATE TABLE stay_dogs(stay_id INTEGER,dog_id INTEGER);
 CREATE TABLE care_share_links(stay_id INTEGER,dog_id INTEGER,token TEXT);
 INSERT INTO appointments VALUES(1,1,'BK-SYNTHETIC','2026-12-01','2026-12-03','overnight','pending',NULL),(2,2,'OTHER-FAMILY','2026-12-01','2026-12-02','overnight','pending',NULL);
 INSERT INTO appointment_dogs VALUES(1,1),(2,2);INSERT INTO boarding_charges VALUES(1,'{"checkin_time":"10:00","checkout_time":"11:00","private_note":"INTERNAL"}');
 INSERT INTO stays VALUES(1,1,'ST-CURRENT','2026-11-28','2026-11-30',2,'checked_in',NULL,'2026-11-28T03:00:00Z',NULL,'{}'),
 (2,1,'ST-PAST','2026-01-01','2026-01-04',3,'completed',NULL,'2026-01-01T03:00:00Z','2026-01-04T03:00:00Z','{}'),
 (3,1,'ST-DAYCARE','2026-01-05','2026-01-06',1,'completed',NULL,'2026-01-05T03:00:00Z','2026-01-05T13:00:00Z','{"service_type":"daycare"}'),
 (4,1,'ST-CANCELLED','2026-01-01','2026-01-08',7,'completed','2026-01-02',NULL,NULL,'{}'),
 (5,2,'ST-OTHER','2026-01-01','2026-01-11',10,'completed',NULL,NULL,'2026-01-11T03:00:00Z','{}');
 INSERT INTO stay_dogs VALUES(1,1),(2,1),(3,1),(4,1),(5,2);
 INSERT INTO care_share_links VALUES(1,1,'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'),(2,1,'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB');
`);
for(const n of ['001_foundation.sql','002_membership_periods.sql'])sql.exec(await readFile(new URL('./migrations/'+n,import.meta.url),'utf8'));
const db=sqliteAdapter(sql);await enrollMember(db,1,{id:1,email:'admin@example.test',is_admin:1});const env={DB:db},session={customer_id:1,settings:{bookings:true,current:true,history:true,memories:true}},before=sql.prepare('SELECT total_changes() n').get().n;
const bookings=await familyProfileSection(env,session,'bookings');assert.equal(bookings.bookings.length,1);assert.equal(bookings.bookings[0].checkin_time,'10:00');assert(!JSON.stringify(bookings).includes('INTERNAL'));assert(!JSON.stringify(bookings).includes('OTHER-FAMILY'));
const current=await familyProfileSection(env,session,'current');assert.equal(current.stays.length,1);assert.equal(current.stays[0].timelines[0].path,'/updates/'+'A'.repeat(43));assert(!Object.hasOwn(current.stays[0],'id'));
const past=await familyProfileSection(env,session,'history');assert.equal(past.stays.length,2);assert(past.stays.every(s=>!Object.hasOwn(s,'timelines')));
const historyAllowed=await familyProfileSection(env,{...session,settings:{...session.settings,historical_timelines:true}},'history');assert(historyAllowed.stays.every(s=>s.timelines.length===0));
const memories=await familyProfileSection(env,session,'memories');assert.equal(memories.completed_stays,2);assert.equal(memories.boarding_pet_nights,3);assert.equal(memories.daycare_pet_days,1);assert.equal(sql.prepare('SELECT total_changes() n').get().n,before);
console.log('Family Profile booking/history/memories passed: own family, existing Timeline expiry, server-side historical visibility, cancelled/other-family exclusion, explicit pet-night/day units and no writes.');
