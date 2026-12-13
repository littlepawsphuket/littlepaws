import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {configureProfileAccess} from './rewards/profile_auth.mjs';
import {loginBookingCustomer,bookingCustomerSession} from './booking_customer_auth.mjs';
import {publicBookingRoute} from './public_booking_routes.mjs';
import {familyProfileRoute} from './rewards/profile_routes.mjs';
import {bookingCustomerLoginPage} from './booking_customer_page.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(await readFile(process.argv[2],'utf8'));sql.exec(await readFile(new URL('./rewards/migrations/013_customer_booking_requests.sql',import.meta.url),'utf8'));
sql.exec(await readFile(new URL('./rewards/migrations/014_public_booking_registration.sql',import.meta.url),'utf8'));
const db={prepare(query){let args=[];return {bind(...v){args=v;return this;},async first(){return sql.prepare(query).get(...args)||null;},async run(){return {meta:{changes:sql.prepare(query).run(...args).changes}};},async all(){return /^\s*(SELECT|WITH|PRAGMA)/i.test(query)?{results:sql.prepare(query).all(...args)}:{results:[],meta:{changes:sql.prepare(query).run(...args).changes}};}}},async batch(statements){sql.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.all());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}};
sql.exec(await readFile(new URL('./rewards/migrations/015_booking_only_access.sql',import.meta.url),'utf8'));
const actor={id:1,email:sql.prepare('SELECT email FROM staff_access_identities WHERE user_id=1 LIMIT 1').get().email,is_admin:1},env={DB:db,REWARDS_PREVIEW:'1',REWARDS_ENVIRONMENT:'development',REWARDS_PORTAL_PREVIEW:'1',FAMILY_PROFILE_SECRET:'local-synthetic-booking-test-secret-only'},origin='https://family.test';
// Test only synthetic families in an in-memory database. Never remote.
sql.exec("UPDATE family_profile_access SET enabled=0; INSERT INTO customers(id,name,owner_phone,registered_at) VALUES(9001,'Secret owner','0800001234','2026-12-03T00:00:00Z'),(9002,'Other secret owner','0800005678','2026-12-03T00:00:00Z'); INSERT INTO dogs(id,customer_id,name,size,profile,note) VALUES(9001,9001,'Existing pet','small','{}','INTERNAL SECRET'),(9002,9002,'Foreign pet','large','{}','');");
const {enrollMember}=await import('./rewards/repository.mjs');await enrollMember(db,9001,actor);await enrollMember(db,9002,actor);
const access=await configureProfileAccess(env,9001,{action:'create',open_all:true,reason:'Local test'},actor);await configureProfileAccess(env,9002,{action:'create',open_all:true,reason:'Local test'},actor);
const req=(path,body,cookie='',ip='192.0.2.1')=>new Request(origin+path,{method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,'CF-Connecting-IP':ip},...(body?{body:JSON.stringify(body)}:{})});
assert.equal((await publicBookingRoute(req('/book/returning/booking/data'),env)).status,401);
let r=await publicBookingRoute(req('/book/returning-auth',{pin:'1234'}),env);assert.equal(r.status,200);const login=await r.json();assert.equal(login.status,'verified');assert(!JSON.stringify(login).includes(access.link_token));const cookie=r.headers.get('Set-Cookie').split(';')[0];assert(cookie.startsWith('__Host-lp-booking='));assert(r.headers.get('Set-Cookie').includes('HttpOnly'));
const session=await bookingCustomerSession(env,req('/book/returning',null,cookie));assert(session);assert.equal(session.customer_id,9001);
r=await publicBookingRoute(req('/book/returning/booking/data',null,cookie),env);const data=await r.json();assert.equal(data.pets.length,1);assert.equal(data.pets[0].name,'Existing pet');for(const secret of ['Secret owner','0800001234','INTERNAL SECRET',access.link_token,'customer_id','stamp_balance'])assert(!JSON.stringify(data).includes(secret));
assert.equal((await familyProfileRoute(req('/family/'+access.link_token+'/data',null,cookie),env)).status,401);
assert.equal((await publicBookingRoute(req('/book/booking/data',null,cookie),env)).status,401);
const day=new Date(Date.now()+20*86400000).toISOString().slice(0,10),next=new Date(Date.parse(day)+86400000).toISOString().slice(0,10),input={service:'overnight',checkin:day,checkout:next,checkinTime:'09:00',checkoutTime:'09:00',pets:[data.pets[0].key],note:''};
r=await publicBookingRoute(req('/book/returning/booking/quote',input,cookie),env);let quote=await r.json();assert.equal(quote.quote.total_cents,40000);
assert.equal((await publicBookingRoute(req('/book/returning/booking/quote',{...input,total_cents:1},cookie),env)).status,400);
assert.equal((await publicBookingRoute(req('/book/returning/booking/quote',{...input,pets:['foreign']},cookie),env)).status,400);
const before=Object.fromEntries(['dogs','customers','appointments','transactions','rewards_stamp_transactions'].map(t=>[t,sql.prepare('SELECT COUNT(*) n FROM '+t).get().n]));
const submit={...input,key:crypto.randomUUID().replaceAll('-',''),quote_hash:quote.quote_hash};r=await publicBookingRoute(req('/book/returning/booking/submit',submit,cookie),env);assert.equal((await r.json()).status,'awaiting_confirmation');assert.equal((await (await publicBookingRoute(req('/book/returning/booking/submit',submit,cookie),env)).json()).replayed,true);
for(const [t,n] of Object.entries(before))assert.equal(sql.prepare('SELECT COUNT(*) n FROM '+t).get().n,n);
const pet={key:crypto.randomUUID().replaceAll('-',''),name:'New booking pet',breed_id:sql.prepare('SELECT id FROM dog_breeds WHERE active=1 LIMIT 1').get().id,gender:'',neutered:'',weight:'',birth_date:'',vaccinated:'unknown',rabies:'unknown',flea_tick:'unknown'};
r=await publicBookingRoute(req('/book/returning/booking/pets',pet,cookie),env);assert.equal(r.status,200);assert.equal((await r.json()).status,'saved');
// Booking-scoped reads show an existing photo but reject foreign pet resources.
sql.exec("INSERT INTO dog_photos(dog_id,object_key) VALUES(9001,'dogs/9001.jpg')");env.MEDIA={async get(k){return k==='dogs/9001.jpg'?{body:new Uint8Array([255,216,255,217])}:null;}};
r=await publicBookingRoute(req('/book/returning/booking/pets/'+data.pets[0].key+'/photo',null,cookie),env);assert.equal(r.status,200);assert.equal((await r.arrayBuffer()).byteLength,4);
r=await publicBookingRoute(req('/book/returning/booking/pets/'+'x'.repeat(43)+'/photo',null,cookie),env);assert.equal(r.status,404);
const another=await loginBookingCustomer(env,req('/book/returning-auth',{pin:'1234'},'','192.0.2.8'),{pin:'1234'}),anotherCookie=another.cookie.split(';')[0];r=await publicBookingRoute(req('/book/returning/logout',{},anotherCookie),env);assert.equal((await r.json()).status,'logged_out');assert.equal(await bookingCustomerSession(env,req('/book/returning',null,anotherCookie)),null);
// Revocation/phone change/expiration are checked on every API read.
sql.exec("UPDATE customers SET owner_phone='0800009999' WHERE id=9001");assert.equal(await bookingCustomerSession(env,req('/book/returning',null,cookie)),null);sql.exec("UPDATE customers SET owner_phone='0800001234' WHERE id=9001");
assert.equal(await bookingCustomerSession(env,req('/book/returning',null,cookie),new Date(Date.now()+25*3600000)),null);
sql.exec("UPDATE family_profile_access SET access_version=access_version+1 WHERE customer_id=9001");assert.equal(await bookingCustomerSession(env,req('/book/returning',null,cookie)),null);
// A suffix collision must never reveal candidate accounts or auto-select one.
sql.exec("UPDATE customers SET owner_phone='0811111234' WHERE id=9002");
let l=await loginBookingCustomer(env,req('/book/returning-auth',{pin:'1234'},'','192.0.2.2'),{pin:'1234'});assert.deepEqual(l,{status:'pet_name_required'});
l=await loginBookingCustomer(env,req('/book/returning-auth',{pin:'1234'},'','192.0.2.2'),{pin:'1234',pet_name:'Existing pet'});assert.equal(l.status,'verified');
sql.exec("UPDATE dogs SET name='Existing pet' WHERE id=9002");l=await loginBookingCustomer(env,req('/book/returning-auth',{pin:'1234'},'','192.0.2.3'),{pin:'1234',pet_name:'Existing pet'});assert.deepEqual(l,{status:'manual_review_required'});
for(let i=0;i<6;i++)l=await loginBookingCustomer(env,req('/book/returning-auth',{pin:'0000'},'','192.0.2.4'),{pin:'0000'});assert.equal(l.status,'rate_limited');
assert.equal((await publicBookingRoute(new Request(origin+'/book/returning-auth',{method:'POST',headers:{Origin:'https://evil.test','Content-Type':'application/json'},body:'{"pin":"1234"}'}),env)).status,403);
for(const lang of ['th','en']){const page=await bookingCustomerLoginPage(lang,'classic').text();new Function(page.match(/<script>([\s\S]*?)<\/script>/)[1]);assert(page.includes('maxlength="4"'));}
assert.equal(sql.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(sql.prepare('PRAGMA foreign_key_check').all().length,0);
console.log('Booking-only auth passed: direct last-four login without family cookie/device, existing pets, server-redacted owner/profile data, separate session scope, collision disambiguation, server pricing, owned-pet checks, idempotent pending request, no financial/points writes, pet creation, rate/origin limits, phone change/revocation/expiry, TH/EN scripts. Local memory only.');
