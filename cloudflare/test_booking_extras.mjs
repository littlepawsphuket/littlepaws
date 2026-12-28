import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import{DatabaseSync}from'node:sqlite';
import{saveBooking}from'./booking_writes.mjs';import{bookingDetails,receiveBookingDeposit,bookingForecast}from'./bookings.mjs';
import{writeBookingExtra,bookingExtras}from'./booking_extras.mjs';import{saveSystemSetting,systemSettings}from'./system_settings.mjs';
import{enrollMember,walletBalance}from'./rewards/repository.mjs';import{reconcileServiceRewards}from'./rewards/service_earning.mjs';
import{checkInBooking,checkInTerms,previewBookedPrice}from'./check_in.mjs';import{staySummary}from'./stay_summary.mjs';import{receiveStayPayment}from'./stay_payments.mjs';
import{documentHtml}from'./document_layout.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(await readFile(process.argv[2],'utf8'));
const db={prepare(q){let args=[];const o={bind(...a){args=a;return o;},async first(){return sql.prepare(q).get(...args)||null;},async all(){return{results:sql.prepare(q).all(...args)};},async run(){const stmt=sql.prepare(q);if(stmt.columns().length)return{results:stmt.all(...args),meta:{changes:0}};const r=stmt.run(...args);return{results:[],meta:{changes:r.changes,last_row_id:r.lastInsertRowid}};}};return o;},async batch(writes){sql.exec('BEGIN IMMEDIATE');try{const r=[];for(const w of writes)r.push(await w.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}}};
const actor={id:900001,email:'extras-admin@example.test',is_admin:1},key=()=>crypto.randomUUID().replaceAll('-',''),today=new Date(Date.now()+7*3600000).toISOString().slice(0,10),tomorrow=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
sql.exec("INSERT INTO app_users(id,username,display_name,password_hash,is_admin,active,needs_password) VALUES(900001,'extras-test','Synthetic extras admin','test',1,1,0);INSERT INTO staff_access_identities(email,user_id) VALUES('extras-admin@example.test',900001);INSERT INTO customers(id,name,owner_phone) VALUES(900001,'Synthetic extras family','0800001234');INSERT INTO dogs(id,customer_id,name,size,profile) VALUES(900001,900001,'Synthetic dog','small','{}');");
const member=(await enrollMember(db,900001,actor,new Date(Date.now()-86400000))).member.id;
let settings=await systemSettings(db);const type={id:key(),name:'Transport <test>',amount_cents:20000,active:true};assert.equal(await saveSystemSetting(db,{section:'extras',revisions:settings.revisions,extra_charge_types:[type]},actor),'saved');assert.equal(await saveSystemSetting(db,{section:'extras',revisions:settings.revisions,extra_charge_types:[type]},actor),'conflict');
const base={customerId:900001,service:'overnight',checkin:today,checkout:tomorrow,checkinTime:'09:00',checkoutTime:'09:00',quantity100:100,discountCents:0,dogs:[{id:900001,rate:40000}],note:'Synthetic only',pricingVersion:1,wholeBaht:false,key:key()};
const saved=await saveBooking(db,null,base,actor,true);assert.equal(saved.status,'created');const id=saved.id;
let d=await bookingDetails(db,id);const input={action:'add',key:key(),type_id:type.id,amount_cents:30000,revision:d.cloud_revision,snapshot:d.extra_snapshot};assert.equal((await writeBookingExtra(db,id,input,actor)).status,'saved');assert((await writeBookingExtra(db,id,input,actor)).replayed);assert.equal((await writeBookingExtra(db,id,{...input,amount_cents:1},actor)).status,'conflict');
d=await bookingDetails(db,id);assert.equal(d.boarding_cents,40000);assert.equal(d.total_cents,70000);assert.equal(d.balance_cents,70000);assert.equal(d.extra_charges[0].amount_cents,30000);
const forecast=await bookingForecast(db);assert(forecast.total_cents>=70000);
settings=await systemSettings(db);assert.equal(await saveSystemSetting(db,{section:'extras',revisions:settings.revisions,extra_charge_types:[{...type,name:'Changed default',amount_cents:99000}]},actor),'saved');assert.equal((await bookingExtras(db,id))[0].name,type.name);
assert.equal((await writeBookingExtra(db,id,{...input,key:key(),snapshot:d.extra_snapshot},{...actor,email:'wrong@example.test'})).status,'not_found');
assert.equal(await receiveBookingDeposit(db,id,{amountCents:50000,paymentDate:today,receivedTime:'09:00',key:key()},actor),'saved');assert.equal(await receiveBookingDeposit(db,id,{amountCents:20001,paymentDate:today,receivedTime:'09:00',key:key()},actor),'balance_exceeded');
let r=await reconcileServiceRewards(db,{bookingId:id},actor,new Date());assert.equal(r.status,'ready');assert.equal((await walletBalance(db,member,new Date().toISOString())).balance_units,0);assert.equal(sql.prepare('SELECT SUM(amount_cents) n FROM rewards_spending_transactions WHERE member_id=?').get(member).n,50000);
assert.equal((await writeBookingExtra(db,id,{action:'void',id:input.key,key:key(),revision:d.cloud_revision,snapshot:d.extra_snapshot},actor)).status,'payment_exceeds');
const form={accepted:true,language:'th',version:checkInTerms('th').version,signature:[[[10,10],[70,70]]],revision:d.cloud_revision,arrivalDay:today,arrivalTime:'09:00',pickupDay:tomorrow,pickupTime:'09:00',quantity100:100,pricingVersion:1,expectedBalance:20000,amountCents:20000,paymentDate:today,receivedTime:'09:01',key:key(),intake:{}};
const preview=await previewBookedPrice(db,{...form,bookingId:id},actor);assert.equal(preview.total_cents,70000);assert.equal(preview.balance_cents,20000);
const checked=await checkInBooking(db,id,form,actor);assert.equal(checked.status,'created');const stay=await staySummary(db,checked.stayId);assert.equal(stay.total_cents,70000);assert.equal(stay.boarding_cents,40000);assert.equal(stay.due_cents,0);assert.equal(stay.extra_charges[0].name,type.name);assert.equal(sql.prepare('SELECT agreed_total FROM stays WHERE id=?').get(stay.id).agreed_total,400);
assert.equal(await receiveStayPayment(db,stay.id,{amountCents:1,paymentDate:today,receivedTime:'09:02',key:key()},actor),'balance_exceeded');
import {addStayExtra} from './booking_extras.mjs';
const charge={action:'add',key:key(),type_id:null,name:'Bath',amount_cents:12500,revision:stay.stay_revision,snapshot:stay.stay_extra_snapshot};
assert.equal(stay.can_add_extra,1);
const add=(changes={},who=actor)=>addStayExtra(db,stay.id,{...charge,...changes},who);
assert.equal((await add({amount_cents:0})).status,'invalid');
assert.equal((await add({},{...actor,email:'wrong@example.test'})).status,'not_found');
assert.equal((await add()).status,'saved');
assert.equal((await add()).replayed,true);
assert.equal((await add({key:key()})).status,'conflict');
const billed=await bookingDetails(db,id),updated=await staySummary(db,stay.id);
assert.equal(billed.can_add_extra,1);
assert.equal(billed.stay_id,stay.id);
// A stay extension must be visible from both dialogs without rewriting the reservation.
assert.equal(d.checkout,tomorrow);
assert.equal(d.charged_nights,1);
try {
 sql.prepare("UPDATE stays SET checkout=date(checkout,'+1 day'),charged_nights=2 WHERE id=?").run(stay.id);
 const extended=await staySummary(db,stay.id),details=await bookingDetails(db,id);
 assert.notEqual(extended.checkout,tomorrow);
 assert.equal(details.checkout,extended.checkout);
 assert.equal(details.charged_nights,2);
 assert.equal(details.balance_cents,billed.balance_cents);
 const original=sql.prepare('SELECT checkout,charged_nights FROM appointments WHERE id=?').get(id);
 assert.equal(original.checkout,tomorrow);
 assert.equal(original.charged_nights,1);
} finally {sql.prepare('UPDATE stays SET checkout=?,charged_nights=1 WHERE id=?').run(tomorrow,stay.id);}
assert.equal(billed.stay_extra_snapshot,updated.stay_extra_snapshot);
assert.equal(billed.balance_cents,12500);
assert.equal(updated.total_cents,82500);
assert.equal(updated.paid_cents,70000);
assert.equal(updated.due_cents,12500);
assert.equal(updated.extra_charges.length,2);
assert.equal(updated.boarding_cents,40000);
assert.equal(await receiveStayPayment(db,stay.id,{amountCents:12500,paymentDate:today,receivedTime:'09:05',key:key()},actor),'saved');
assert.equal((await staySummary(db,stay.id)).due_cents,0);
const paidStay=await staySummary(db,stay.id);
assert.equal((await correctStayExtra(db,stay.id,{action:'void',key:key(),id:charge.key,
 revision:paidStay.stay_revision,snapshot:paidStay.stay_extra_snapshot},actor)).status,'payment_exceeds');
sql.prepare("UPDATE stays SET status='completed',actual_checkout_at=? WHERE id=?").run(tomorrow+'T02:00:00.000Z',stay.id);r=await reconcileServiceRewards(db,{stayId:stay.id},actor,new Date(tomorrow+'T04:00:00Z'));assert.equal(r.status,'ready');assert.equal(r.earning.awarded_units,10000);assert.equal(sql.prepare('SELECT SUM(amount_cents) n FROM rewards_spending_transactions WHERE member_id=?').get(member).n,82500);
assert.equal((await add({key:key()})).status,'stay_closed');
// Voiding a payment leaves a zero-value transaction for audit.
sql.prepare("INSERT INTO transactions(occurred_on,kind,category,description,amount,customer_id,stay_id,payment_type,received_time) VALUES(?,'income','test','void',0,?,?,'additional','07:13')").run(today,base.customerId,stay.id);
const active=await bookingDetails(db,id);
assert(!active.payments.some(p=>p.received_time==='07:13'));
assert.equal(active.paid_cents,82500);
const extensions=[
 {before:{checkout:today,time:'12:00'},after:{checkout:today,time:'14:00'},added_cents:10000},
 {before:{checkout:today,time:'14:00'},after:{checkout:tomorrow,time:'15:00'},added_cents:50000}
];
for(const lang of ['th','en'])for(const format of ['png','html']){
 const output=documentHtml({...active,kind:'booking',format,lang,theme:'classic',dogs:[],contact:'0800000000 / A & B (Facebook)',
   pricing:{...active.pricing,checkout_time:'18:00',extensions}});
 assert(output.includes('aria-label="Facebook"') && output.includes('A &amp; B') && !output.includes('(Facebook)'));
 assert(!output.includes('07:13'));
 assert(output.includes('14:00') && !output.includes('15:00'));
 assert(output.split('18:00').length>=3);
 assert.equal(extensions[1].after.time,'15:00');
}
for(const lang of ['th','en']){
 const image=documentHtml({...active,kind:'booking',format:'png',lang,theme:'classic',dogs:[],contact:'',
  boarding_cents:140000,total_cents:140000,paid_cents:100000,balance_cents:40000,discount_cents:0,extra_charges:[],
  pricing:{...active.pricing,base_days:3,base_cents:120000,fee_cents:20000,extra_minutes:540,percent:50,
    rows:[{rate_cents:40000,fee_cents:20000}],checkout_time:'18:00',extensions}});
 assert(image.includes(lang==='th'?'ค่ารับกลับล่าช้า':'Late pickup'));
 for(const amount of ['1,200.00','200.00','1,400.00','400.00'])assert(image.includes(amount));
 assert(image.includes('50%')&&!image.includes('15:00'));
}
const html=documentHtml({...await bookingDetails(db,id),kind:'booking',format:'html',lang:'en',theme:'classic',dogs:[],refunds:[],logo:null,mascot:null,font:null,qr:null,contact:''});assert(html.includes('Transport &lt;test&gt;'));assert(html.includes('825.00'));assert(html.includes('300.00'));
assert(html.includes('125.00'));
assert.equal((await writeBookingExtra(db,id,{...input,key:key()},actor)).status,'booking_closed');
assert.equal(sql.prepare('PRAGMA foreign_key_check').all().length,0);
console.log('Booking extras passed: defaults/CAS, override/frozen snapshot, replay, authorization, grand total/forecast/deposit limits, paid-removal guard, check-in carryover/full payment, documents escaping, VIP spend 825 vs boarding 400 and exactly 1 Paws Point, closed booking and FK integrity. Synthetic in-memory records only.');
export const fixture={db,sql,actor,id,member};
const walkInId=sql.prepare(`INSERT INTO stays(customer_id,checkin,checkout,status,payment_tracking,agreed_total)
 SELECT customer_id,checkin,checkout,'checked_in',1,400 FROM stays WHERE id=?`).run(stay.id).lastInsertRowid;
const walkIn=await staySummary(db,walkInId);
assert.equal((await addStayExtra(db,walkInId,{...charge,key:key(),revision:walkIn.stay_revision,
 snapshot:walkIn.stay_extra_snapshot,type_id:type.id},actor)).status,'saved');
const direct=await staySummary(db,walkInId);
assert.equal(direct.due_cents,52500);
assert.equal(direct.extra_charges[0].name,'Changed default');

import {correctStayExtra} from './booking_extras.mjs';
const correct=(record,item,changes={})=>correctStayExtra(db,record.id,{action:'void',id:item.id,key:key(),
 revision:record.stay_revision,snapshot:record.stay_extra_snapshot,...changes},actor);
const bath=direct.extra_charges[0];
assert.equal((await correct(updated,updated.extra_charges[1])).status,'stay_closed');
assert.equal((await correct(direct,bath,{action:'edit',name:'Bath',amount_cents:0})).status,'invalid');
assert.equal((await correct(direct,bath,{action:'edit',name:'Grooming',amount_cents:7500})).status,'saved');
assert.equal((await correct(direct,bath)).status,'conflict');
const edited=await staySummary(db,walkInId);
assert.equal(edited.due_cents,47500);
assert.equal(edited.extra_charges[0].name,'Grooming');
assert.equal(edited.extra_charges[0].history[0].amount_cents,12500);
assert.equal((await correct(edited,bath)).status,'saved');
const removed=await staySummary(db,walkInId);
assert.equal(removed.due_cents,40000);
assert.equal(removed.extra_charges[0].voided_by,actor.id);
assert.equal((await correct(removed,bath)).status,'conflict');
