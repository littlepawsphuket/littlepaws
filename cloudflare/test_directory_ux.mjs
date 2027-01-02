import {staySummary} from './stay_summary.mjs';
// Uses an explicit private local database copy only; never calls production.
import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFile} from 'node:fs/promises';
import {searchCustomers} from './customers.mjs';import {pendingBookings,bookingDetails,bookingCalendar} from './bookings.mjs';import {dashboardOverview} from './dashboard.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(await readFile(process.argv[2],'utf8'));
const db={prepare(query){let args=[];return {bind(...v){args=v;return this},async first(){return sql.prepare(query).get(...args)||null},async all(){return {results:sql.prepare(query).all(...args)}}};}};db.batch=statements=>Promise.all(statements.map(s=>s.all()));
for(let i=1;i<=55;i++)sql.prepare("INSERT INTO customers(id,name,registered_at) VALUES(?,?,'2026-12-02T00:00:00Z')").run(1000+i,'UXTEST customer '+i);
let ids=[];for(let page=1;page<=3;page++){const result=await searchCustomers(db,0,'uxtest',page);assert.equal(result.total,55);assert.equal(result.totalPages,3);assert.equal(result.customers.length,page<3?25:5);ids.push(...result.customers.map(c=>c.id));}assert.equal(new Set(ids).size,55);
assert.equal((await searchCustomers(db,0,'unmatched-uxtest',1)).total,0);
const owner=1001;sql.prepare("INSERT INTO dogs(id,customer_id,name,size,profile) VALUES(1001,?,'UXTEST dog','medium',?)").run(owner,JSON.stringify({gender:'female',neutered:'yes',birth_date:'2023-12-01',weight:'12.5'}));
for(let i=1;i<=32;i++){const id=1000+i,day=String(1+(32-i)%28).padStart(2,'0');sql.prepare("INSERT INTO appointments(id,booking_number,customer_id,checkin,checkout,charged_nights,agreed_total,service_type,booked_at) VALUES(?,?,? ,?,?,1,500,'overnight','2026-12-02T00:00:00Z')").run(id,'UXTEST'+i,owner,'2027-01-'+day,'2027-02-01');sql.prepare('INSERT INTO appointment_dogs(appointment_id,dog_id,nightly_rate_cents) VALUES(?,1001,50000)').run(id);}
let cursor=0,bookings=[];do{const result=await pendingBookings(db,cursor,'uxtest');bookings.push(...result.bookings);cursor=result.nextAfter;}while(cursor);
assert.equal(bookings.length,32);assert.equal(new Set(bookings.map(b=>b.id)).size,32);assert.deepEqual(bookings.map(b=>[b.checkin,b.id]),[...bookings].sort((a,b)=>a.checkin.localeCompare(b.checkin)||a.id-b.id).map(b=>[b.checkin,b.id]));assert(bookings.every(b=>Number.isInteger(b.days_until)));
const detail=await bookingDetails(db,1001);assert.equal(JSON.parse(detail.dogs[0].profile).weight,'12.5');
const overview=await dashboardOverview(db,'2026-12','2026-12');assert(overview.forecast.booking_count>=32);assert(overview.forecast_months.some(m=>m.month==='2027-01'));assert(overview.current.every(d=>typeof d.is_vip==='boolean'));assert(overview.upcoming.every(d=>typeof d.is_vip==='boolean'));
const sampleStay=sql.prepare('SELECT id FROM stays WHERE cancelled_at IS NULL LIMIT 1').get();if(sampleStay){const summary=await staySummary(db,sampleStay.id);assert(summary.dogs.every(d=>Object.hasOwn(d,'profile')));}
console.log('Directory UX passed: 55 customers across 3 bounded pages, totals, search, unique date/id booking pagination, countdown, pet facts, VIP flags and future booking forecast. No remote writes.');

const dec=overview.forecast_months.find(m=>m.month==='2026-12')?.balance_cents??0;
const jan=overview.forecast_months.find(m=>m.month==='2027-01').balance_cents;
assert.equal(overview.pending_cents,dec);
assert.equal(overview.gross_cents,overview.received_cents+overview.outstanding_cents+dec);
const both=await dashboardOverview(db,'2026-12','2027-01');
assert.equal(both.pending_cents,dec+jan);
assert.equal(both.gross_cents,both.received_cents+both.outstanding_cents+dec+jan);
const staffView=await dashboardOverview(db,null,null,false);
assert.deepEqual(Object.keys(staffView).sort(),['amounts_hidden','current','upcoming']);
assert.equal(staffView.upcoming.length,overview.upcoming.length);
assert(staffView.upcoming.every(d=>!('total_cents' in d)));
const list=await pendingBookings(db,0,'uxtest',false);
assert.equal(list.bookings.length,25);
assert(!list.forecast && list.bookings.every(b=>!('deposit_cents' in b)&&!('total_cents' in b)));
assert(!(await bookingCalendar(db,'2026-12-01','2026-12-31',false)).forecast);
console.log('Staff dashboard, pending bookings and calendar omit financial summaries.');
assert(staffView.upcoming.every(d=>!('paid_cents' in d)));
sql.exec(`INSERT INTO dogs(id,customer_id,name,size,profile) VALUES(1002,1001,'UXTEST second dog','medium','{}');
 INSERT INTO appointment_dogs(appointment_id,dog_id,nightly_rate_cents) VALUES(1001,1002,50000);
 UPDATE appointments SET agreed_total=1000 WHERE id=1001;
 INSERT INTO transactions(occurred_on,kind,category,description,amount,customer_id,deposit_appointment_id,payment_type,payment_key,received_time)
 VALUES('2026-12-03','income','ค่าฝากเลี้ยง','มัดจำ',350,1001,1001,'deposit','1234567890abcdef1234567890abcdef','09:00')`);
const arrivals=(await dashboardOverview(db,'2026-12','2026-12')).upcoming;
const family=arrivals.filter(row=>row.source==='booking'&&row.id===1001);
assert.equal(family.length,2);
assert(family.every(row=>row.total_cents===100000&&row.paid_cents===35000));
assert.equal((await bookingDetails(db,1001)).balance_cents,65000);
assert.equal(arrivals.find(row=>row.source==='booking'&&row.id===1002).paid_cents,0);
