import {monthlyDays} from './stay_pass/collections.mjs';
import {bookingCustomerGuard,bookingCustomerArgs} from './booking_customer_auth.mjs';
import {bookingRates,bookingValues,saveBooking} from './booking_writes.mjs';
import {validDay} from './bookings.mjs';
import {quoteVipBooking} from './rewards/service_terms.mjs';
import {profileResourceKey} from './rewards/profile_auth.mjs';
import {breedDirectory} from './dog_breeds.mjs';
import {digest} from './stay_pass/repository.mjs';
import {guardianPetValues} from './booking_pet.mjs';
const fail=code=>{throw Object.assign(Error(code),{code});};
const authGuard=`EXISTS(SELECT 1 FROM family_profile_sessions s JOIN family_profile_access a ON a.id=s.access_id JOIN customers c ON c.id=a.customer_id WHERE s.token_hash=? AND a.id=? AND a.customer_id=? AND a.access_version=? AND s.access_version=a.access_version AND s.revoked_at IS NULL AND s.expires_at>? AND a.enabled=1 AND c.archived=0)`;
const guardFor=s=>s.booking_only?bookingCustomerGuard:authGuard;
const authArgs=s=>s.booking_only?bookingCustomerArgs(s):[s.session_hash,s.access_id,s.customer_id,s.access_version,new Date().toISOString()];
const requestKey=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
export async function customerBookingData(env,session){
 const customer=await env.DB.prepare('SELECT name,owner_phone FROM customers WHERE id=? AND archived=0').bind(session.customer_id).first();if(!customer)fail('not_found');
 const [{results:dogs},breeds]=await Promise.all([
  env.DB.prepare('SELECT d.id,d.name,d.size,d.profile,p.dog_id IS NOT NULL AS has_photo FROM dogs d LEFT JOIN dog_photos p ON p.dog_id=d.id WHERE d.customer_id=? AND d.archived=0 ORDER BY d.name,d.id').bind(session.customer_id).all(),
  breedDirectory(env.DB)
 ]);
 return {customer,pets:await Promise.all(dogs.map(async d=>({key:await profileResourceKey(env,session,'booking-pet',d.id),name:d.name,size:d.size,has_photo:!!d.has_photo,breed:JSON.parse(d.profile||'{}').breed||null}))),breeds};
}
export async function addCustomerBookingPet(env,session,input){
 const declared=guardianPetValues(input);
 const breed=await env.DB.prepare('SELECT id,name_th,size FROM dog_breeds WHERE id=? AND active=1').bind(input.breed_id).first();if(!breed)fail('breed_required');
 const profile=JSON.stringify({breed:breed.name_th,breed_id:breed.id,...declared.profile});
 await env.DB.prepare(`INSERT INTO dogs(customer_id,name,size,note,profile,cloud_create_key) SELECT ?,?,?,'',?,? WHERE ${guardFor(session)} AND (SELECT COUNT(*) FROM dogs WHERE customer_id=? AND archived=0)<30 ON CONFLICT(customer_id,cloud_create_key) DO NOTHING`).bind(session.customer_id,input.name.trim(),declared.size??breed.size,profile,input.key,...authArgs(session),session.customer_id).run();
 const dog=await env.DB.prepare('SELECT id,name,size,profile FROM dogs WHERE customer_id=? AND cloud_create_key=? AND archived=0').bind(session.customer_id,input.key).first();if(!dog)fail('pet_limit_or_session_changed');
 if(dog.name!==input.name.trim()||dog.profile!==profile||dog.size!==(declared.size??breed.size))fail('idempotency_conflict');
 return {status:'saved',pet:{key:await profileResourceKey(env,session,'booking-pet',dog.id),name:dog.name,size:dog.size,breed:breed.name_th}};
}
export function validatedDates(input){
 if(!input||!['overnight','daycare','monthly'].includes(input.service)||!validDay(input.checkin)||!validDay(input.checkout)||![input.checkinTime,input.checkoutTime].every(s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)))fail('invalid');
 const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10),minutes=(Date.parse(input.checkout+'T'+input.checkoutTime+':00+07:00')-Date.parse(input.checkin+'T'+input.checkinTime+':00+07:00'))/60000;
 if(input.checkin<today||input.checkin>new Date(Date.now()+366*86400000).toISOString().slice(0,10)||minutes<=0||minutes>366*1440)fail('invalid_dates');
 let service=input.service,quantity100;
 if(service==='daycare'&&minutes>720)service='overnight';
 if(service==='monthly'){if(minutes%(monthlyDays*1440))fail('monthly_full_cycles_required');quantity100=minutes/(monthlyDays*1440)*100;}
 else quantity100=service==='daycare'?100:Math.max(1,Math.floor((Date.parse(input.checkout)-Date.parse(input.checkin))/86400000))*100;
 return {service,quantity100};
}
export async function customerBookingQuote(env,session,input){
 if(Object.keys(input||{}).some(k=>!['service','checkin','checkout','checkinTime','checkoutTime','pets','note','key','quote_hash'].includes(k)))fail('invalid');
 const dates=validatedDates(input);if(!Array.isArray(input.pets)||!input.pets.length||input.pets.length>30||new Set(input.pets).size!==input.pets.length||typeof input.note!=='string'||input.note.length>800)fail('invalid');
 const owned=(await env.DB.prepare('SELECT id,name,size FROM dogs WHERE customer_id=? AND archived=0').bind(session.customer_id).all()).results,selected=[];
 for(const dog of owned)if(input.pets.includes(await profileResourceKey(env,session,'booking-pet',dog.id)))selected.push(dog);
 if(selected.length!==input.pets.length)fail('pet_not_owned');
 const rates=await bookingRates(env.DB),dogs=selected.map(d=>{const rate=rates[dates.service]?.[d.size];if(!Number.isFinite(rate)||rate<=0)fail('rate_unavailable');return {id:d.id,rate:Math.round(rate*100)};});
 let form={customerId:session.customer_id,service:dates.service,quantity100:dates.quantity100,checkin:input.checkin,checkout:input.checkout,checkinTime:input.checkinTime,checkoutTime:input.checkoutTime,dogs,discountCents:0,note:input.note.trim(),pricingVersion:1,wholeBaht:false};
 const vip=await quoteVipBooking(env.DB,form);if(vip.status==='ready')form={...vip.form,rewardsQuoteHash:vip.quote_hash};
 const data=bookingValues(form);if(!data||data.quotePending)fail('invalid');
 const quote={service:form.service,quantity100:form.quantity100,subtotal_cents:data.subtotal,discount_cents:form.discountCents,late_fee_cents:data.pricing?.fee_cents||0,total_cents:data.netCents,lines:selected.map(d=>({name:d.name,size:d.size,rate_cents:dogs.find(x=>x.id===d.id).rate}))};
 return {form,quote,quote_hash:await digest({form,quote})};
}
export async function submitCustomerBooking(env,session,input){
 if(!requestKey(input?.key))fail('invalid');
 const hash=await digest(input),existing=await env.DB.prepare('SELECT reference,request_hash,status FROM customer_booking_requests WHERE customer_id=? AND request_key=?').bind(session.customer_id,input.key).first();
 if(existing){if(existing.request_hash!==hash)fail('idempotency_conflict');return {status:existing.status,reference:existing.reference,replayed:true};}
 const priced=await customerBookingQuote(env,session,input);if(priced.quote_hash!==input.quote_hash)return {status:'quote_changed',quote:priced.quote,quote_hash:priced.quote_hash};
 const reference='RQ-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase(),at=new Date().toISOString();
 await env.DB.prepare(`INSERT INTO customer_booking_requests(reference,customer_id,access_id,request_key,request_hash,form,quote,created_at) SELECT ?,?,?,?,?,?,?,? WHERE ${guardFor(session)} AND (SELECT COUNT(*) FROM customer_booking_requests WHERE customer_id=? AND julianday(created_at)>=julianday('now','-1 day'))<20 ON CONFLICT(customer_id,request_key) DO NOTHING`).bind(reference,session.customer_id,session.access_id,input.key,hash,JSON.stringify(priced.form),JSON.stringify({...priced.quote,hash:priced.quote_hash}),at,...authArgs(session),session.customer_id).run();
 const row=await env.DB.prepare('SELECT reference,request_hash,status FROM customer_booking_requests WHERE customer_id=? AND request_key=?').bind(session.customer_id,input.key).first();if(!row)fail('request_limit_or_session_changed');if(row.request_hash!==hash)fail('idempotency_conflict');return {status:row.status,reference:row.reference};
}
function pendingCountStatement(db){
 return db.prepare("SELECT (SELECT COUNT(*) FROM customer_booking_requests WHERE status='awaiting_confirmation')+(SELECT COUNT(*) FROM public_booking_intakes WHERE status='awaiting_confirmation' AND converted_request_id IS NULL) AS n").bind();
}
export async function pendingRequestCount(db){
 return (await pendingCountStatement(db).first()).n;
}
export async function pendingCustomerRequests(db,{start=null,end=null,after=0,limit=50,showFinance=true}={}){
 if(!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(limit)||limit<1||limit>1000)fail('invalid');
 const [{results:rows},totals]=await db.batch([
  db.prepare(`SELECT * FROM (
 SELECT r.id*2 AS cursor,r.id AS id,r.reference,r.customer_id,c.name AS customer,c.owner_phone,r.form,r.quote,r.created_at FROM customer_booking_requests r JOIN customers c ON c.id=r.customer_id WHERE r.status='awaiting_confirmation'
 UNION ALL SELECT r.id*2+1 AS cursor,'new-'||r.id AS id,r.reference,r.customer_id,json_extract(r.payload,'$.customer.name') AS customer,json_extract(r.payload,'$.customer.phone') AS owner_phone,COALESCE(json_extract(r.payload,'$.form'),'{}') AS form,r.quote,r.created_at FROM public_booking_intakes r WHERE r.status='awaiting_confirmation' AND r.converted_request_id IS NULL
 ) WHERE cursor>? AND (? IS NULL OR json_extract(form,'$.checkout')>=?) AND (? IS NULL OR json_extract(form,'$.checkin')<=?) ORDER BY cursor LIMIT ${limit+1}`).bind(after,start,start,end,end),
  pendingCountStatement(db)
 ]);
 const count=totals.results[0].n;
 return {count,items:rows.slice(0,limit).map(r=>{
  const form=JSON.parse(r.form),quote=JSON.parse(r.quote);
  if(showFinance)return {...r,form,quote};
  return {...r,form:{checkin:form.checkin,checkout:form.checkout},quote:{lines:(quote?.lines||[]).map(({name})=>({name}))}};
 }),nextAfter:rows.length>limit?rows[limit-1].cursor:null};
}
export async function customerRequestDetail(db,id){
 if(!Number.isSafeInteger(id)||id<1)return null;
 const r=await db.prepare('SELECT r.*,c.name AS customer,c.owner_phone FROM customer_booking_requests r JOIN customers c ON c.id=r.customer_id WHERE r.id=?').bind(id).first();return r?{id:r.id,reference:r.reference,customer:r.customer,owner_phone:r.owner_phone,form:JSON.parse(r.form),quote:JSON.parse(r.quote),status:r.status,booking_id:r.booking_id,created_at:r.created_at}:null;
}
export async function reviewCustomerRequest(db,id,input,actor,rewards=true){
 if(!actor.is_admin)return {status:'forbidden'};
 if(!Number.isSafeInteger(id)||id<1||!input||typeof input!=='object')return {status:'invalid'};
 if(!await db.prepare('SELECT 1 FROM app_users u JOIN staff_access_identities a ON a.user_id=u.id WHERE u.id=? AND a.email=? AND u.active=1 AND u.is_admin=1').bind(actor.id,actor.email).first())return {status:'forbidden'};
 const request=await db.prepare('SELECT * FROM customer_booking_requests WHERE id=?').bind(id).first();if(!request)return {status:'not_found'};
 if(request.status==='confirmed')return {status:'saved',id:request.booking_id,replayed:true};
 if(request.status!=='awaiting_confirmation')return {status:'conflict'};
 if(input.action==='decline'){
  if(typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>500)return {status:'invalid'};
  // Never race a successful writer: once the deterministic booking key exists,
  // reconcile it as confirmed instead of marking the request declined.
  const key=(await digest('customer-request:'+id)).slice(0,32);
  const row=await db.prepare('SELECT id FROM appointments WHERE create_key=?').bind(key).first();
  if(row)return {status:'conflict'};
  const changed=await db.prepare("UPDATE customer_booking_requests SET status='declined',reviewed_at=?,reviewed_by=?,review_note=? WHERE id=? AND status='awaiting_confirmation' AND NOT EXISTS(SELECT 1 FROM appointments WHERE create_key=?) AND EXISTS(SELECT 1 FROM app_users WHERE id=? AND active=1 AND is_admin=1)").bind(new Date().toISOString(),actor.id,input.reason.trim(),id,key,actor.id).run();return {status:changed.meta.changes?'saved':'conflict'};
 }
 if(input.action!=='approve')return {status:'invalid'};
 const original=JSON.parse(request.form),rates=await bookingRates(db),dogs=(await db.prepare('SELECT id,size FROM dogs WHERE customer_id=? AND archived=0').bind(request.customer_id).all()).results;
 if(original.dogs.some(d=>!dogs.some(p=>p.id===d.id)))return {status:'pet_review_required'};
 let form={...original,discountCents:0,rewardsApplyVip:false,rewardsQuoteHash:undefined,dogs:original.dogs.map(d=>{const p=dogs.find(p=>p.id===d.id),rate=rates[original.service]?.[p.size];return {id:p.id,rate:Number.isFinite(rate)&&rate>0?Math.round(rate*100):null};})};
 if(form.dogs.some(d=>d.rate===null))return {status:'rate_unavailable'};
 const vip=await quoteVipBooking(db,form);if(vip.status==='ready')form={...vip.form,rewardsQuoteHash:vip.quote_hash};
 const data=bookingValues(form),reviewHash=await digest(form),originalQuote=JSON.parse(request.quote);
 if(originalQuote.total_cents!==data.netCents&&input.review_hash!==reviewHash)return {status:'price_changed',total_cents:data.netCents,original_cents:originalQuote.total_cents,review_hash:reviewHash};
 form={...form,key:(await digest('customer-request:'+id)).slice(0,32),warningToken:input.warningToken};
 const result=await saveBooking(db,null,form,actor,rewards,{sql:"EXISTS(SELECT 1 FROM customer_booking_requests WHERE id=? AND status='awaiting_confirmation') AND EXISTS(SELECT 1 FROM app_users WHERE id=? AND active=1 AND is_admin=1)",args:[id,actor.id]});if(!['created','saved'].includes(result.status))return result;
 await db.prepare("UPDATE customer_booking_requests SET status='confirmed',booking_id=?,reviewed_at=?,reviewed_by=?,review_note=? WHERE id=? AND status='awaiting_confirmation'").bind(result.id,new Date().toISOString(),actor.id,'Confirmed using the existing booking workflow',id).run();
 return {status:'saved',id:result.id};
}
