import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extensionFixture,extensionClock as clock} from './test_extensions.mjs';
import {db,sqlite,actor,key} from './test_foundation.mjs';
import {quoteSale,recordPaidSale} from './sales.mjs';
import {quotePassBooking,convertPassBooking} from './booking.mjs';
import {quotePassCheckin,checkInPassBooking} from './checkin.mjs';
import {checkInTerms} from '../check_in.mjs';
import {quotePassExtension,confirmPassExtension} from './extensions.mjs';
import {quotePassCheckout,confirmPassCheckout} from './checkout.mjs';
import {balances} from './credits.mjs';
import {savePlan,savePrice} from './repository.mjs';
import {initialPlan} from './pricing.mjs';
const schema=JSON.parse(await readFile(new URL('../../tests/fixtures/stay-pass-schema.json',import.meta.url),'utf8'));for(const r of schema.filter(r=>r.type==='table'))sqlite.exec(r.sql.replace(/^CREATE TABLE /i,'CREATE TABLE IF NOT EXISTS '));
for(const [table,column,type] of [['appointments','booked_at','TEXT'],['appointments','note',"TEXT DEFAULT ''"],['dogs','profile',"TEXT DEFAULT '{}'"]])if(!sqlite.prepare('PRAGMA table_info('+table+')').all().some(c=>c.name===column))sqlite.exec('ALTER TABLE '+table+' ADD COLUMN '+column+' '+type);
for(const name of ['024_planned_early_return.sql','026_pending_booking_changes.sql'])sqlite.exec(await readFile(new URL('./migrations/'+name,import.meta.url),'utf8'));
const migration=await readFile(new URL('./migrations/027_multi_pass.sql',import.meta.url),'utf8');sqlite.exec(migration);sqlite.exec(migration);
sqlite.exec("UPDATE system_settings SET value='0' WHERE key='capacity';DELETE FROM shop_holidays");
const seed=await extensionFixture({quantity:1}),p=sqlite.prepare('SELECT * FROM stay_passes WHERE id=?').get(seed.passId),dog=990001;sqlite.prepare("INSERT INTO dogs(id,customer_id,name,size,archived) VALUES(?,1,'Multi independent pet','small',0)").run(dog);
const purchasePlan=await savePlan(db,{planId:null,code:'MULTI-SERVICE',expectedRevision:0,config:{...initialPlan(),policy_version:'1.9.1',sales_limit:100},key:key(),reason:'Synthetic multi service plan'},actor,clock);await savePrice(db,{planId:purchasePlan.planId,planVersionId:purchasePlan.id,expectedRevision:1,effectiveAt:null,key:key(),reason:'Synthetic multi prices'},actor,clock);
async function buy(dogId=dog){const base={planId:purchasePlan.planId,customerId:1,size:'small',dogIds:[dogId]};const q=await quoteSale(db,base,actor,clock);return (await recordPaidSale(db,{...base,key:key(),quoteHash:q.quote_hash,paidCents:510000,paymentMethod:'cash',reference:'TEST',reason:'Synthetic multi pass',acceptance:{confirmed:true,channel:'document',evidence:'TEST',acceptedAt:clock.toISOString()}},actor,clock)).passId;}
// Complete seed so the actual nineteen-day booking is not an overlapping service.
const seedOut={stayId:seed.stayId,actualCheckoutAt:'2027-08-02T14:00:00+07:00'},seedNow=new Date('2027-08-02T07:00:00Z'),sq=await quotePassCheckout(db,seedOut,actor,seedNow);await confirmPassCheckout(db,{...seedOut,key:key(),quoteHash:sq.quote_hash,confirmed:true,reason:'Close seed',amountCents:0,paymentDate:'2027-08-02',receivedTime:'14:00'},actor,seedNow);
const a=await buy(),b=await buy();
const bookingId=9000;sqlite.prepare("INSERT INTO appointments(id,booking_number,customer_id,checkin,checkout,charged_nights,service_type,agreed_total,cloud_revision) VALUES(?,'MULTI19',1,'2027-08-02','2027-08-21',19,'overnight',7600,?)").run(bookingId,crypto.randomUUID());sqlite.prepare('INSERT INTO appointment_dogs VALUES(?,?,40000)').run(bookingId,dog);sqlite.prepare('INSERT INTO boarding_charges(appointment_id,details) VALUES(?,?)').run(bookingId,JSON.stringify({version:1,checkin_time:'14:00',checkout_time:'14:00'}));
const input={passId:a,passSelections:[{passId:a},{passId:b}],bookingId,convert:true},q=await quotePassBooking(db,input,actor,clock);assert.deepEqual(q.pass_usage.map(p=>p.units),[60,16]);assert.equal(q.settlement.cash_cents,0);
const form={...input,key:key(),quoteHash:q.quote_hash,reason:'Nineteen days across independent cards'};assert.equal((await convertPassBooking(db,form,actor,clock)).status,'saved');assert.equal((await convertPassBooking(db,form,actor,clock)).replayed,true);
assert.equal((await balances(db,a)).reserved_units,60);assert.equal((await balances(db,b)).reserved_units,16);
const ci=await quotePassCheckin(db,bookingId,actor,clock),stay=await checkInPassBooking(db,bookingId,{accepted:true,language:'th',version:checkInTerms('th').version,signature:[[[10,10],[70,70]]],revision:ci.booking_revision,arrivalDay:'2027-08-02',arrivalTime:'14:00',pickupDay:'2027-08-21',pickupTime:'14:00',quantity100:1900,pricingVersion:1,expectedBalance:0,amountCents:0,paymentDate:'2027-08-02',receivedTime:'14:00',key:key(),intake:{},passQuoteHash:ci.quote_hash},actor,seedNow);assert.equal(stay.status,'created');
assert.equal((await balances(db,a)).remaining_units,0);assert.equal((await balances(db,b)).remaining_units,44);
const extra=await buy(),ex={stayId:stay.stayId,checkout:'2027-08-25',checkoutTime:'14:00',passSelections:[{passId:extra}]},eq=await quotePassExtension(db,ex,actor,clock);assert.equal(eq.review.settlement.extra_covered_units,16);assert.equal(eq.added_cents,0);assert.equal((await confirmPassExtension(db,{...ex,key:key(),quoteHash:eq.quote_hash,reason:'New independent card for extension'},actor,clock)).status,'saved');assert.equal((await balances(db,extra)).remaining_units,44);
const early={stayId:stay.stayId,actualCheckoutAt:'2027-08-17T14:00:00+07:00'},earlyNow=new Date('2027-08-17T07:00:00Z'),earlyQ=await quotePassCheckout(db,early,actor,earlyNow);assert.equal(earlyQ.settlement.restored_units,32);assert.equal((await confirmPassCheckout(db,{...early,key:key(),quoteHash:earlyQ.quote_hash,confirmed:true,reason:'Actual fifteen-day return',amountCents:0,paymentDate:'2027-08-17',receivedTime:'14:00'},actor,earlyNow)).status,'completed');assert.equal((await balances(db,a)).remaining_units,0);assert.equal((await balances(db,b)).remaining_units,60);assert.equal((await balances(db,extra)).remaining_units,60);assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(),[]);
console.log('Multi Pass: 19=15+4, independent extension, exact LIFO restoration and replay passed.');
// Cash-first: keep the five-day negotiated price and apply a pass to five added days only.
const cashDog=990002;sqlite.prepare("INSERT INTO dogs(id,customer_id,name,size,archived) VALUES(?,1,'Cash plus Pass pet','small',0)").run(cashDog);const cashPass=await buy(cashDog),cashStay=9900;
sqlite.prepare("INSERT INTO stays(id,customer_id,checkin,checkout,charged_nights,agreed_total,status,actual_checkin_at,intake,payment_tracking) VALUES(?,1,'2027-08-01','2027-08-06',5,1900,'checked_in','2027-08-01T07:00:00.000Z',?,1)").run(cashStay,JSON.stringify({service_type:'overnight',arrival_time:'14:00',pickup_time:'14:00'}));
sqlite.prepare('INSERT INTO stay_dogs(stay_id,dog_id,nightly_rate_cents) VALUES(?,?,40000)').run(cashStay,cashDog);sqlite.prepare('INSERT INTO boarding_charges(stay_id,details) VALUES(?,?)').run(cashStay,JSON.stringify({version:1,service:'overnight',checkin_time:'14:00',checkout_time:'14:00',base_days:5,base_cents:190000,fee_cents:0}));
const cashInput={stayId:cashStay,checkout:'2027-08-11',checkoutTime:'14:00',passSelections:[{passId:cashPass}]},cashQ=await quotePassExtension(db,cashInput,actor,clock);assert.equal(cashQ.old_total_cents,190000);assert.equal(cashQ.total_cents,190000);assert.equal(cashQ.review.settlement.extra_covered_units,20);
const cashForm={...cashInput,key:key(),quoteHash:cashQ.quote_hash,reason:'Preserve five regular days; use Pass for added five'};assert.equal((await confirmPassExtension(db,cashForm,actor,clock)).status,'saved');assert.equal((await confirmPassExtension(db,cashForm,actor,clock)).replayed,true);assert.equal((await balances(db,cashPass)).remaining_units,40);
assert.equal(sqlite.prepare('SELECT agreed_total FROM stays WHERE id=?').get(cashStay).agreed_total,1900);
const cashEarly={stayId:cashStay,actualCheckoutAt:'2027-08-08T14:00:00+07:00'},cashEarlyNow=new Date('2027-08-08T07:00:00Z'),cashEarlyQ=await quotePassCheckout(db,cashEarly,actor,cashEarlyNow);assert.equal(cashEarlyQ.settlement.cash_cents,190000);assert.equal(cashEarlyQ.settlement.restored_units,12);assert.equal((await confirmPassCheckout(db,{...cashEarly,key:key(),quoteHash:cashEarlyQ.quote_hash,confirmed:true,reason:'Return after seven actual days',amountCents:0,paymentDate:'2027-08-08',receivedTime:'14:00'},actor,cashEarlyNow)).status,'completed');assert.equal((await balances(db,cashPass)).remaining_units,52);
assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(),[]);console.log('Cash + Pass: original discounted cash preserved, five added days covered, replay and exact early return passed.');
import {quotePendingPassChange,confirmPendingPassChange,quotePendingPassDelete,confirmPendingPassDelete} from './pending_changes.mjs';
const pendingDog=990003;sqlite.prepare("INSERT INTO dogs(id,customer_id,name,size,archived) VALUES(?,1,'Pending multi pet','small',0)").run(pendingDog);const pa=await buy(pendingDog),pb=await buy(pendingDog),pendingId=9901;
sqlite.prepare("INSERT INTO appointments(id,booking_number,customer_id,checkin,checkout,charged_nights,service_type,agreed_total,cloud_revision,note) VALUES(?,'PENDING-MULTI',1,'2027-09-01','2027-09-20',19,'overnight',7600,?,'')").run(pendingId,crypto.randomUUID());sqlite.prepare('INSERT INTO appointment_dogs VALUES(?,?,40000)').run(pendingId,pendingDog);sqlite.prepare('INSERT INTO boarding_charges(appointment_id,details) VALUES(?,?)').run(pendingId,JSON.stringify({version:1,checkin_time:'14:00',checkout_time:'14:00'}));
const pendingInput={passId:pa,passSelections:[{passId:pa},{passId:pb}],bookingId:pendingId,convert:true},pendingQ=await quotePassBooking(db,pendingInput,actor,clock),pendingForm={...pendingInput,key:key(),quoteHash:pendingQ.quote_hash,reason:'Pending multi card booking'};
const beforeA=await balances(db,pa),beforeB=await balances(db,pb);sqlite.exec("CREATE TRIGGER multi_fail BEFORE INSERT ON stay_pass_audit_logs WHEN NEW.action='reservation_hold' BEGIN SELECT RAISE(ABORT,'multi_failure');END");await assert.rejects(()=>convertPassBooking(db,pendingForm,actor,clock),/multi_failure/);assert.deepEqual(await balances(db,pa),beforeA);assert.deepEqual(await balances(db,pb),beforeB);sqlite.exec('DROP TRIGGER multi_fail');assert.equal((await convertPassBooking(db,pendingForm,actor,clock)).status,'saved');
const change={bookingId:pendingId,form:{customerId:1,service:'overnight',checkin:'2027-09-01',checkout:'2027-09-17',quantity100:1600,discountCents:0,pricingVersion:1,checkinTime:'14:00',checkoutTime:'14:00',dogs:[{id:pendingDog,rate:40000}],note:'Adjusted multi booking',revision:sqlite.prepare('SELECT cloud_revision FROM appointments WHERE id=?').get(pendingId).cloud_revision,wholeBaht:false}},changeQ=await quotePendingPassChange(db,change,actor,clock);assert.equal(changeQ.held_after_units,64);assert.equal((await confirmPendingPassChange(db,{...change,key:key(),quoteHash:changeQ.quote_hash,reason:'Actual pending dates',confirmed:true},actor,clock)).status,'saved');assert.equal((await balances(db,pa)).reserved_units,60);assert.equal((await balances(db,pb)).reserved_units,4);
const deletion=await quotePendingPassDelete(db,{bookingId:pendingId},actor,clock);assert.equal(deletion.quote.release_units,64);assert.equal((await confirmPendingPassDelete(db,{...deletion.request,key:key(),quoteHash:deletion.quote.quote_hash,reason:'Remove pending booking',confirmed:true},actor,clock)).status,'saved');assert.equal((await balances(db,pa)).reserved_units,0);assert.equal((await balances(db,pb)).reserved_units,0);assert.equal((await balances(db,pa)).remaining_units,60);assert.equal((await balances(db,pb)).remaining_units,60);
assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(),[]);console.log('Multi Pass safety: atomic rollback, pending date edit and cancellation restore both cards exactly.');
export {pa,pb,pendingDog,cashPass,cashDog,clock};

if(process.env.MULTI_PASS_PREVIEW_DIR){const {mkdir,writeFile}=await import('node:fs/promises');await mkdir(process.env.MULTI_PASS_PREVIEW_DIR,{recursive:true});await writeFile(process.env.MULTI_PASS_PREVIEW_DIR+'/fixtures.json',JSON.stringify({booking:q,extension:eq,cash:cashQ}));}
// A -> B -> A must restore the latest segment of A before the earlier B coverage.
const orderedDog=990004;sqlite.prepare("INSERT INTO dogs(id,customer_id,name,size,archived) VALUES(?,1,'Interleaved card pet','small',0)").run(orderedDog);const oa=await buy(orderedDog),ob=await buy(orderedDog),orderedId=9910;
sqlite.prepare("INSERT INTO appointments(id,booking_number,customer_id,checkin,checkout,charged_nights,service_type,agreed_total,cloud_revision) VALUES(?,'ORDERED',1,'2027-08-01','2027-08-11',10,'overnight',4000,?)").run(orderedId,crypto.randomUUID());sqlite.prepare('INSERT INTO appointment_dogs VALUES(?,?,40000)').run(orderedId,orderedDog);sqlite.prepare('INSERT INTO boarding_charges(appointment_id,details) VALUES(?,?)').run(orderedId,JSON.stringify({version:1,checkin_time:'14:00',checkout_time:'14:00'}));
const orderedInput={passId:oa,passSelections:[{passId:oa,units:20},{passId:ob,units:20}],bookingId:orderedId,convert:true},oq=await quotePassBooking(db,orderedInput,actor,clock);assert.equal(oq.settlement.available_after_units,80);await convertPassBooking(db,{...orderedInput,key:key(),quoteHash:oq.quote_hash,reason:'Five days from each card'},actor,clock);
const oci=await quotePassCheckin(db,orderedId,actor,clock),os=await checkInPassBooking(db,orderedId,{accepted:true,language:'th',version:checkInTerms('th').version,signature:[[[10,10],[70,70]]],revision:oci.booking_revision,arrivalDay:'2027-08-01',arrivalTime:'14:00',pickupDay:'2027-08-11',pickupTime:'14:00',quantity100:1000,pricingVersion:1,expectedBalance:0,amountCents:0,paymentDate:'2027-08-01',receivedTime:'14:00',key:key(),intake:{},passQuoteHash:oci.quote_hash},actor,clock);assert.equal(os.status,'created');
const ox={stayId:os.stayId,checkout:'2027-08-16',checkoutTime:'14:00',passSelections:[{passId:oa,units:20}]},oxq=await quotePassExtension(db,ox,actor,clock);await confirmPassExtension(db,{...ox,key:key(),quoteHash:oxq.quote_hash,reason:'Five more days from original card'},actor,clock);
const oo={stayId:os.stayId,actualCheckoutAt:'2027-08-10T14:00:00+07:00'},oon=new Date('2027-08-10T07:00:00Z'),ooq=await quotePassCheckout(db,oo,actor,oon);assert.equal(ooq.settlement.restored_units,24);await confirmPassCheckout(db,{...oo,key:key(),quoteHash:ooq.quote_hash,confirmed:true,reason:'Return after nine actual days',amountCents:0,paymentDate:'2027-08-10',receivedTime:'14:00'},actor,oon);assert.equal((await balances(db,oa)).remaining_units,40);assert.equal((await balances(db,ob)).remaining_units,44);
assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(),[]);console.log('Segment ordering passed: A→B→A restores A5+B1, preserving actual A5+B4 usage; capped selections retain honest available balances.');
// Portable recovery must retain the new operation participants and service ordering.
const {cloudSnapshot}=await import('../cloud_backup.mjs'),{storedArchive}=await import('../portable_archive.mjs'),{mkdtemp,writeFile,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{execFileSync}=await import('node:child_process'),recovery=await mkdtemp(join(tmpdir(),'multi-pass-recovery-'));
try{const snapshot=await cloudSnapshot(db);assert(snapshot.rows.stay_pass_operation_members.length>0);assert(snapshot.rows.stay_pass_service_segments.length>0);assert(snapshot.rows.stay_pass_regular_baselines.length>0);const archive=join(recovery,'fixture.zip');await writeFile(archive,new Uint8Array(await storedArchive({'snapshot.json':JSON.stringify(snapshot),'objects.json':'[]'}).arrayBuffer()));execFileSync('python3',['-m','cloudflare.restore_backup',archive,join(recovery,'restored')],{cwd:new URL('../../',import.meta.url),stdio:'pipe'});execFileSync('python3',['-c',"import sqlite3,sys;d=sqlite3.connect(sys.argv[1]);assert not d.execute('pragma foreign_key_check').fetchall();assert d.execute('select count(*) from stay_pass_service_segments').fetchone()[0]>0;assert d.execute('select count(*) from stay_pass_regular_baselines').fetchone()[0]>0;assert d.execute(\"select count(*) from sqlite_master where name='stay_pass_member_guard'\").fetchone()[0]==1",join(recovery,'restored','cloud-recovery.sqlite3')],{stdio:'pipe'});console.log('Multi Pass recovery passed: original cash, individual credit provenance, segment ordering, protective triggers and foreign keys survive portable backup.');}finally{await rm(recovery,{recursive:true,force:true});}

// An empty selection explicitly reserves no new credits. A missing selection would
// instead automatically consume credits on the linked cards.
const {recordStayPayment,stayBalance}=await import('../stay_payments.mjs');
sqlite.exec("ALTER TABLE transactions ADD COLUMN auto_stay INTEGER DEFAULT 0; CREATE TABLE IF NOT EXISTS stay_payment_deletions(stay_id,payment_key)");
for(const quantity of [15,14]){
 const {stayId,passId}=await extensionFixture({quantity});
 const before=await balances(db,passId);
 const counts=()=>sqlite.prepare('SELECT (SELECT COUNT(*) FROM transactions WHERE stay_id=?) receipts,(SELECT COUNT(*) FROM stay_pass_credit_transactions WHERE pass_id=?) entries').get(stayId,passId);
 const originalCounts=counts();
 const request={stayId,checkout:'2027-08-18',checkoutTime:'14:00',passSelections:[]};
 const quote=await quotePassExtension(db,request,actor,clock);
 const due=(17-quantity)*40000;
 assert.equal(quote.review.settlement.extra_covered_units,0);
 assert.equal(quote.added_cents,due);
 assert.equal(quote.due_cents,due);
 const form={...request,key:key(),quoteHash:quote.quote_hash,reason:'Pay the extra days on pickup',payment:null};
 const saved=await confirmPassExtension(db,form,actor,clock);
 assert.equal(saved.status,'saved');
 assert.equal(saved.due_cents,due);
 assert.equal((await confirmPassExtension(db,form,actor,clock)).replayed,true);
 assert.deepEqual(counts(),originalCounts);
 assert.equal((await balances(db,passId)).remaining_units,before.remaining_units);
 const stay=sqlite.prepare("SELECT s.checkout,s.status,json_extract(s.intake,'$.pickup_time') pickup,"+stayBalance+" due FROM stays s WHERE s.id=?").get(stayId);
 assert.deepEqual({...stay},{checkout:request.checkout,status:'checked_in',pickup:'14:00',due});
 const pickup=new Date('2027-08-18T07:00:00Z'),out={stayId,actualCheckoutAt:'2027-08-18T14:00:00+07:00'};
 assert.equal((await quotePassCheckout(db,out,actor,pickup)).settlement.balance_cents,due);
 const receipt=await recordStayPayment(db,stayId,{key:key(),amountCents:due,paymentDate:'2027-08-18',receivedTime:'14:00'},actor,pickup);
 assert.deepEqual(receipt,{status:'saved',due_cents:0});
 assert.equal((await quotePassCheckout(db,out,actor,pickup)).settlement.balance_cents,0);
}
console.log('Deferred daily extensions: exhausted or unselected pass, unchanged credits, existing balance and later receipt reconciled.');

const creditMigration=await readFile(new URL('./migrations/028_extension_credit.sql',import.meta.url),'utf8');
sqlite.exec(creditMigration);sqlite.exec(creditMigration);
for(const paid of [0,25000]){
 const {stayId,passId}=await extensionFixture({quantity:15});
 const dogId=sqlite.prepare('SELECT dog_id FROM stay_dogs WHERE stay_id=?').get(stayId).dog_id;
 const base={stayId,checkout:'2027-08-18',checkoutTime:'14:00'};
 const extend={...base,passSelections:[]},q=await quotePassExtension(db,extend,actor,clock);
 const deferred=await confirmPassExtension(db,{...extend,key:key(),quoteHash:q.quote_hash,reason:'Pay later',payment:null},actor,clock);
 assert.equal(deferred.due_cents,80000);
 const newPass=await buy(dogId);
 const apply={...base,applyToBalance:true,passSelections:[{passId:newPass}]};
 const preview=await quotePassExtension(db,apply,actor,clock);
 assert.equal(preview.covered_cents,80000);
 assert.equal(preview.due_cents,0);
 const form={...apply,key:key(),quoteHash:preview.quote_hash,reason:'Use new card on outstanding days',payment:null};
 await assert.rejects(()=>quotePassExtension(db,{...apply,checkout:'2027-08-19'},actor,clock),/invalid_extension/);
 await assert.rejects(()=>quotePassExtension(db,{...apply,passSelections:[{passId:a}]},actor,clock),/ineligible_pet/);
 await assert.rejects(()=>confirmPassExtension(db,{...form,payment:{amountCents:100}},actor,clock),/invalid_extension_payment/);
 if(paid){
  assert.equal((await recordStayPayment(db,stayId,{key:key(),amountCents:paid,paymentDate:'2027-08-01',receivedTime:'14:00'},actor,clock)).status,'saved');
  await assert.rejects(()=>confirmPassExtension(db,form,actor,clock),/extension_confirmation_required/);
  form.quoteHash=(await quotePassExtension(db,apply,actor,clock)).quote_hash;
 }
 const receipts=()=>sqlite.prepare('SELECT count(*) n FROM transactions WHERE stay_id=?').get(stayId).n;
 const before=receipts();
 sqlite.exec("CREATE TRIGGER credit_fail BEFORE INSERT ON stay_pass_audit_logs WHEN NEW.action='extension_credit' BEGIN SELECT RAISE(ABORT,'credit_rollback');END");
 await assert.rejects(()=>confirmPassExtension(db,form,actor,clock),/credit_rollback/);
 assert.equal((await balances(db,newPass)).remaining_units,60);
 sqlite.exec('DROP TRIGGER credit_fail');
 const result=await confirmPassExtension(db,form,actor,clock);
 assert.equal(result.status,'saved');
 assert.equal(result.due_cents,paid?5000:0);
 assert.equal((await confirmPassExtension(db,form,actor,clock)).replayed,true);
 assert.equal(receipts(),before);
 assert.equal((await balances(db,newPass)).remaining_units,paid?55:52);
 assert.equal((await balances(db,passId)).remaining_units,0);
 const row=sqlite.prepare("SELECT s.status,s.checkout,json_extract(s.intake,'$.pickup_time') pickup,"+stayBalance+" due FROM stays s WHERE s.id=?").get(stayId);
 assert.deepEqual({...row},{status:'checked_in',checkout:base.checkout,pickup:'14:00',due:result.due_cents});
 await assert.rejects(()=>quotePassExtension(db,apply,actor,clock),/no_extension_balance/);
 const follow=await quotePassExtension(db,{...extend,checkout:'2027-08-19'},actor,clock);
 assert.equal(follow.added_cents,40000);
 const out={stayId,actualCheckoutAt:'2027-08-18T14:00:00+07:00'};
 assert.equal((await quotePassCheckout(db,out,actor,new Date('2027-08-18T07:00:00Z'))).settlement.balance_cents,result.due_cents);
 const early={stayId,actualCheckoutAt:'2027-08-16T14:00:00+07:00'};
 const earlyQuote=await quotePassCheckout(db,early,actor,new Date('2027-08-16T07:00:00Z'));
 assert.equal(earlyQuote.settlement.restored_units,paid?5:8);
}
{
 const {stayId,passId}=await extensionFixture({quantity:15});
 const dogId=sqlite.prepare('SELECT dog_id FROM stay_dogs WHERE stay_id=?').get(stayId).dog_id;
 const base={stayId,checkout:'2027-08-18',checkoutTime:'14:00'};
 async function save(request){
  const preview=await quotePassExtension(db,request,actor,clock);
  return confirmPassExtension(db,{...request,key:key(),quoteHash:preview.quote_hash,reason:'Split extension',payment:null},actor,clock);
 }
 assert.equal((await save({...base,passSelections:[]})).due_cents,80000);
 const first=await buy(dogId),second=await buy(dogId);
 assert.equal((await save({...base,applyToBalance:true,passSelections:[{passId:first,units:4}]})).due_cents,40000);
 assert.equal((await save({...base,applyToBalance:true,passSelections:[{passId:second}]})).due_cents,0);
 const remaining=()=>Promise.all([passId,first,second].map(async id=>(await balances(db,id)).remaining_units));
 assert.deepEqual(await remaining(),[0,56,56]);
 const early={stayId,actualCheckoutAt:'2027-08-17T14:00:00+07:00'},now=new Date('2027-08-17T07:00:00Z');
 const preview=await quotePassCheckout(db,early,actor,now);
 assert.equal(preview.settlement.restored_units,4);
 const result=await confirmPassCheckout(db,{...early,key:key(),quoteHash:preview.quote_hash,confirmed:true,reason:'Picked up one day early',amountCents:0,paymentDate:'2027-08-17',receivedTime:'14:00'},actor,now);
 assert.equal(result.status,'completed');
 assert.deepEqual(await remaining(),[0,56,60]);
 assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(),[]);
}
console.log('Extension credit: new pass against unpaid days, no duplicate cash, partial receipts preserved, no date changes, rollback, replay, checkout and early restoration passed.');

// Replacing discounted cash with new credits must clear only the discounted balance.
{
 const {stayId}=await extensionFixture({quantity:15});
 const dogId=sqlite.prepare('SELECT dog_id FROM stay_dogs WHERE stay_id=?').get(stayId).dog_id;
 const newPass=await buy(dogId);
 sqlite.exec(`INSERT OR IGNORE INTO rewards_memberships(customer_id,joined_at) VALUES(1,'2027-01-01T00:00:00.000Z');
 UPDATE rewards_memberships SET tier='vip',vip_starts_at='2027-01-01T00:00:00.000Z',vip_expires_at='2028-01-01T00:00:00.000Z' WHERE customer_id=1;
 INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
 SELECT 'vip-case',id,'vip-case','demo','fixture',revision,1,vip_starts_at,'Synthetic' FROM rewards_memberships WHERE customer_id=1;
 INSERT INTO rewards_membership_periods(id,member_id,starts_at,expires_at,kind,source_operation_id,qualification_floor,start_sequence,threshold_cents)
 SELECT 'vip-period',id,vip_starts_at,vip_expires_at,'migration','vip-case',vip_starts_at,0,1500000 FROM rewards_memberships WHERE customer_id=1;`);
 const base={stayId,checkout:'2027-08-18',checkoutTime:'18:00'};
 async function save(input){
  const q=await quotePassExtension(db,input,actor,clock);
  return confirmPassExtension(db,{...input,key:key(),quoteHash:q.quote_hash,reason:'Synthetic VIP test'},actor,clock);
 }
 assert.equal((await save({...base,passSelections:[]})).due_cents,85500);
 assert.equal((await save({...base,applyToBalance:true,passSelections:[{passId:newPass,units:4}]})).due_cents,47500);
 assert.equal((await save({...base,applyToBalance:true,passSelections:[{passId:newPass}]})).due_cents,0);
 const out=await quotePassCheckout(db,{stayId,actualCheckoutAt:'2027-08-18T18:00:00+07:00'},actor,new Date('2027-08-18T11:00:00Z'));
 assert.equal(out.settlement.cash_cents,0);
 console.log('VIP discounted cash replaced by partial and full Pass credits, zero due at checkout.');
}
