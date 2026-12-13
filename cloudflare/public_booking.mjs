import {normalizedPhone} from './customer_phone.mjs';
export {normalizedPhone};
import {breedDirectory} from './dog_breeds.mjs';
import {guardianPetValues} from './booking_pet.mjs';
import {bookingRates,bookingValues} from './booking_writes.mjs';
import {validatedDates} from './customer_booking.mjs';
import {digest} from './stay_pass/repository.mjs';
const fail=code=>{throw Object.assign(Error(code),{code});},cookieName='__Host-lp-book';
const opaque=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
async function signed(env,text){if(typeof env.FAMILY_PROFILE_SECRET!=='string'||env.FAMILY_PROFILE_SECRET.length<32)fail('unavailable');const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(env.FAMILY_PROFILE_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function publicBookingLimit(env,request,kind,max){const bucket=await signed(env,'public-booking:'+kind+':'+(request.headers.get('CF-Connecting-IP')||'local-network')),window=Math.floor(Date.now()/86400000);await env.DB.prepare('INSERT INTO public_booking_limits(bucket,window,count) VALUES(?,?,1) ON CONFLICT(bucket,window) DO UPDATE SET count=count+1').bind(bucket,window).run();const row=await env.DB.prepare('SELECT count FROM public_booking_limits WHERE bucket=? AND window=?').bind(bucket,window).first();if(row.count>max)fail('rate_limited');}
export async function publicBookingSession(env,request){
 const values=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(cookieName+'='));if(values.length!==1)return null;
 const raw=values[0].slice(cookieName.length+1),parts=raw.split('.');if(parts.length!==2||!parts.every(x=>/^[A-Za-z0-9_-]{43}$/.test(x)))return null;
 return env.DB.prepare('SELECT * FROM public_booking_drafts WHERE id=? AND secret_hash=? AND expires_at>?').bind(parts[0],await signed(env,'draft:'+parts[1]),new Date().toISOString()).first();
}
export async function startPublicBooking(env,request){
 let session=await publicBookingSession(env,request);if(session&&!await env.DB.prepare('SELECT id FROM public_booking_intakes WHERE draft_id=?').bind(session.id).first())return {status:'ready'};
 await publicBookingLimit(env,request,'session',40);const id=opaque(),secret=opaque(),at=new Date().toISOString(),expires=new Date(Date.now()+86400000).toISOString();await env.DB.prepare('INSERT INTO public_booking_drafts(id,secret_hash,created_at,expires_at) VALUES(?,?,?,?)').bind(id,await signed(env,'draft:'+secret),at,expires).run();return {status:'ready',cookie:`${cookieName}=${id}.${secret}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=86400`};
}
export async function publicBookingData(env,session){
 const photos=(await env.DB.prepare('SELECT pet_key FROM public_booking_draft_photos WHERE draft_id=?').bind(session.id).all()).results;
 const retry=await env.DB.prepare('SELECT r.prefill,i.reference FROM public_booking_retries r JOIN public_booking_intakes i ON i.id=r.source_intake_id WHERE r.draft_id=?').bind(session.id).first(),prefill=retry?JSON.parse(retry.prefill):null;
 return {customer:{name:prefill?.customer.name||'',owner_phone:prefill?.customer.phone||'',line_id:prefill?.customer.line_id||''},prefill:prefill?{...prefill.booking,pets:prefill.pets,previous_reference:retry.reference}:null,pets:JSON.parse(session.pets).map(p=>({key:p.key,name:p.name,size:p.size,breed:p.breed,has_photo:photos.some(f=>f.pet_key===p.key)})),breeds:await breedDirectory(env.DB)};
}
export async function retryPublicBooking(env,request,session,input){
 if(!input||Object.keys(input).length)fail('invalid');
 const source=await env.DB.prepare("SELECT * FROM public_booking_intakes WHERE draft_id=? AND kind='registration' AND status='declined'").bind(session.id).first();if(!source)fail('retry_not_available');
 // A customer created during a previous staff review should use Profile access;
 // never create a second account or infer identity from an anonymous request.
 if(source.customer_id)return {status:'use_profile_required'};
 const encoded=hex=>btoa(String.fromCharCode(...hex.match(/../g).map(x=>parseInt(x,16)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
 const id=encoded(await signed(env,'retry-id:'+session.id+':'+session.secret_hash)),secret=encoded(await signed(env,'retry-secret:'+session.id+':'+session.secret_hash)),secretHash=await signed(env,'draft:'+secret),at=new Date().toISOString();
 let draft=await env.DB.prepare('SELECT * FROM public_booking_drafts WHERE id=?').bind(id).first();
 if(!draft){
  await publicBookingLimit(env,request,'retry',20);const payload=JSON.parse(source.payload),f=payload.form,keys=payload.pets.map(p=>p.key),prefill={customer:payload.customer,pets:keys,booking:Object.fromEntries(['service','checkin','checkout','checkinTime','checkoutTime','note'].map(k=>[k,f[k]]))},expires=new Date(Date.now()+86400000).toISOString();
  await env.DB.batch([
   env.DB.prepare(`INSERT INTO public_booking_drafts(id,secret_hash,created_at,expires_at,pets) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM public_booking_intakes i JOIN public_booking_drafts d ON d.id=i.draft_id WHERE i.id=? AND i.draft_id=? AND i.kind='registration' AND i.status='declined' AND i.customer_id IS NULL AND d.secret_hash=? AND d.expires_at>?) ON CONFLICT(id) DO NOTHING`).bind(id,secretHash,at,expires,JSON.stringify(payload.pets),source.id,session.id,session.secret_hash,at),
   env.DB.prepare(`INSERT INTO public_booking_retries(source_intake_id,draft_id,prefill) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM public_booking_drafts WHERE id=? AND secret_hash=?) ON CONFLICT(source_intake_id) DO NOTHING`).bind(source.id,id,JSON.stringify(prefill),id,secretHash)
  ]);
  draft=await env.DB.prepare('SELECT * FROM public_booking_drafts WHERE id=?').bind(id).first();
 }
 if(!draft||draft.secret_hash!==secretHash||draft.expires_at<=at)fail('retry_expired');
 if(!await env.DB.prepare('SELECT source_intake_id FROM public_booking_retries WHERE source_intake_id=? AND draft_id=?').bind(source.id,id).first())fail('retry_not_available');
 if(!await env.DB.prepare('SELECT id FROM public_booking_intakes WHERE draft_id=?').bind(id).first()){
  const pets=JSON.parse(draft.pets),photos=(await env.DB.prepare('SELECT * FROM public_booking_draft_photos WHERE draft_id=?').bind(session.id).all()).results;
  for(const photo of photos.filter(p=>pets.some(pet=>pet.key===p.pet_key))){
   if(await env.DB.prepare('SELECT pet_key FROM public_booking_draft_photos WHERE draft_id=? AND pet_key=?').bind(id,photo.pet_key).first())continue;
   if(!photo.object_key.startsWith('booking-intakes/'+session.id+'/')||!env.MEDIA)fail('photo_unavailable');const object=await env.MEDIA.get(photo.object_key);if(!object)fail('photo_unavailable');
   const objectKey=`booking-intakes/${id}/${photo.pet_key}/retry.jpg`;await env.MEDIA.put(objectKey,object.body,{httpMetadata:{contentType:'image/jpeg'}});
   await env.DB.prepare('INSERT INTO public_booking_draft_photos(draft_id,pet_key,object_key,sha256) VALUES(?,?,?,?) ON CONFLICT(draft_id,pet_key) DO NOTHING').bind(id,photo.pet_key,objectKey,photo.sha256).run();
  }
 }
 return {status:'ready',cookie:`${cookieName}=${id}.${secret}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${Math.max(1,Math.floor((Date.parse(draft.expires_at)-Date.now())/1000))}`};
}
export async function addPublicBookingPet(env,session,input){
 const pet=guardianPetValues(input),breed=await env.DB.prepare('SELECT id,name_th,size FROM dog_breeds WHERE id=? AND active=1').bind(pet.breed_id).first();if(!breed)fail('breed_required');
 const ready={...pet,size:pet.size??breed.size,breed:breed.name_th,profile:{breed_id:breed.id,breed:breed.name_th,...pet.profile}};
 for(let attempt=0;attempt<4;attempt++){
  const current=await env.DB.prepare('SELECT * FROM public_booking_drafts WHERE id=? AND secret_hash=? AND expires_at>? AND NOT EXISTS(SELECT 1 FROM public_booking_intakes WHERE draft_id=public_booking_drafts.id)').bind(session.id,session.secret_hash,new Date().toISOString()).first();if(!current)fail('draft_closed');const pets=JSON.parse(current.pets),old=pets.find(p=>p.key===pet.key);
  if(old){if(await digest(old)!==await digest(ready))fail('idempotency_conflict');return {status:'saved',pet:{key:old.key,name:old.name,size:old.size,breed:old.breed}};}
  if(pets.length>=10)fail('pet_limit');const result=await env.DB.prepare('UPDATE public_booking_drafts SET pets=?,revision=revision+1 WHERE id=? AND revision=? AND expires_at>? AND NOT EXISTS(SELECT 1 FROM public_booking_intakes WHERE draft_id=public_booking_drafts.id)').bind(JSON.stringify([...pets,ready]),session.id,current.revision,new Date().toISOString()).run();if(result.meta.changes)return {status:'saved',pet:{key:pet.key,name:pet.name,size:ready.size,breed:ready.breed}};
 }fail('conflict');
}
function contact(input){if(!input||Object.keys(input).some(k=>!['name','phone','line_id'].includes(k))||typeof input.name!=='string'||!input.name.trim()||input.name.length>120||input.name.includes('\0')||typeof input.line_id!=='string'||input.line_id.length>120||input.line_id.includes('\0'))fail('invalid_contact');return {name:input.name.trim(),phone:normalizedPhone(input.phone),line_id:input.line_id.trim()};}
export async function publicBookingQuote(env,session,input){
 if(!input||Object.keys(input).some(k=>!['customer','service','checkin','checkout','checkinTime','checkoutTime','pets','note','key','quote_hash'].includes(k)))fail('invalid');
 const customer=contact(input.customer),dates=validatedDates(input),all=JSON.parse(session.pets);if(!Array.isArray(input.pets)||!input.pets.length||input.pets.length>10||new Set(input.pets).size!==input.pets.length||typeof input.note!=='string'||input.note.length>800)fail('invalid');const pets=input.pets.map(k=>all.find(p=>p.key===k));if(pets.some(p=>!p))fail('pet_not_owned');
 const rates=await bookingRates(env.DB),catalog=await breedDirectory(env.DB);const current=pets.map(p=>{const b=catalog.find(b=>b.id===p.breed_id);if(!b)fail('breed_required');return {...p,size:p.size??b.size,breed:b.name_th,profile:{...p.profile,breed:b.name_th}};});
 const dogs=current.map((p,i)=>{const r=rates[dates.service]?.[p.size];if(!Number.isFinite(r)||r<=0)fail('rate_unavailable');return {id:i+1,rate:Math.round(r*100)};});
 const form={customerId:1,...dates,checkin:input.checkin,checkout:input.checkout,checkinTime:input.checkinTime,checkoutTime:input.checkoutTime,discountCents:0,note:input.note.trim(),pricingVersion:1,wholeBaht:false,dogs},priced=bookingValues(form);if(!priced)fail('invalid');
 const quote={service:form.service,quantity100:form.quantity100,subtotal_cents:priced.subtotal,discount_cents:0,late_fee_cents:priced.pricing?.fee_cents||0,total_cents:priced.netCents,lines:current.map((p,i)=>({name:p.name,size:p.size,rate_cents:dogs[i].rate}))};
 const payload={customer,pets:current,form:{...form}};delete payload.form.customerId;return {payload,quote,quote_hash:await digest({payload,quote})};
}
export async function submitPublicBooking(env,request,session,input,{access=false}={}){
 const old=await env.DB.prepare('SELECT reference,request_hash FROM public_booking_intakes WHERE draft_id=?').bind(session.id).first(),hash=await digest(input);if(old){if(old.request_hash!==hash)fail('idempotency_conflict');return {status:'awaiting_confirmation',reference:old.reference,replayed:true};}
 let payload,quote;if(access){payload={customer:contact(input.customer)};quote={lines:[],total_cents:0};}else{const priced=await publicBookingQuote(env,session,input);if(priced.quote_hash!==input.quote_hash)return {status:'quote_changed',quote:priced.quote,quote_hash:priced.quote_hash};payload=priced.payload;quote=priced.quote;}
 await publicBookingLimit(env,request,'submit',20);const reference='RQ-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
 await env.DB.prepare(`INSERT INTO public_booking_intakes(reference,draft_id,kind,payload,quote,phone_key,request_hash,created_at) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM public_booking_drafts WHERE id=? AND secret_hash=? AND revision=? AND expires_at>?) ON CONFLICT(draft_id) DO NOTHING`).bind(reference,session.id,access?'access':'registration',JSON.stringify(payload),JSON.stringify(quote),await signed(env,'phone:'+payload.customer.phone),hash,new Date().toISOString(),session.id,session.secret_hash,session.revision,new Date().toISOString()).run();
 const row=await env.DB.prepare('SELECT reference,request_hash FROM public_booking_intakes WHERE draft_id=?').bind(session.id).first();if(!row)fail('draft_changed');if(row.request_hash!==hash)fail('idempotency_conflict');return {status:'awaiting_confirmation',reference:row.reference};
}
export async function matchingCustomers(db,phone){const rows=(await db.prepare('SELECT id,name,owner_phone FROM customers WHERE archived=0').all()).results;return rows.filter(r=>{try{return normalizedPhone(r.owner_phone)===phone;}catch{return false;}}).map(r=>({id:r.id,name:r.name}));}
