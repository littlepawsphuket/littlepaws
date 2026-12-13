import {matchingCustomers,publicBookingQuote} from './public_booking.mjs';
import {digest,adminGuard,actorArgs} from './stay_pass/repository.mjs';
import {newCustomerRewards} from './rewards/hooks.mjs';
import {reviewCustomerRequest} from './customer_booking.mjs';
import {portalEnabled,issueCustomerPasswordLink} from './customer_portal_auth.mjs';
export async function publicIntakeDetail(db,id){
 const r=await db.prepare('SELECT * FROM public_booking_intakes WHERE id=?').bind(id).first();if(!r)return null;const payload=JSON.parse(r.payload),quote=JSON.parse(r.quote),photos=(await db.prepare('SELECT pet_key FROM public_booking_draft_photos WHERE draft_id=?').bind(r.draft_id).all()).results;
 return {id:'new-'+r.id,reference:r.reference,registration:true,access_request:r.kind==='access',customer:payload.customer.name,owner_phone:payload.customer.phone,line_id:payload.customer.line_id,form:payload.form||{checkin:'',checkout:'',checkinTime:'',checkoutTime:'',service:'access',quantity100:0,note:''},quote,status:r.status,customer_id:r.customer_id,converted_request_id:r.converted_request_id,matching_customers:await matchingCustomers(db,payload.customer.phone),pets:(payload.pets||[]).map(p=>({key:p.key,name:p.name,size:p.size,profile:p.profile,has_photo:photos.some(f=>f.pet_key===p.key)}))};
}
export async function publicIntakePhoto(env,id,key){const r=await env.DB.prepare('SELECT p.object_key FROM public_booking_intakes i JOIN public_booking_draft_photos p ON p.draft_id=i.draft_id WHERE i.id=? AND p.pet_key=?').bind(id,key).first();return r?env.MEDIA?.get(r.object_key):null;}
const phoneSql=`CASE WHEN substr(replace(replace(replace(replace(replace(owner_phone,'+',''),' ',''),'-',''),'(',''),')',''),1,2)='66' AND length(replace(replace(replace(replace(replace(owner_phone,'+',''),' ',''),'-',''),'(',''),')',''))=11 THEN '0'||substr(replace(replace(replace(replace(replace(owner_phone,'+',''),' ',''),'-',''),'(',''),')',''),3) ELSE replace(replace(replace(replace(replace(owner_phone,'+',''),' ',''),'-',''),'(',''),')','') END`;
export async function reviewPublicIntake(env,id,input,actor){
 const db=env.DB;if(!actor.is_admin||!await db.prepare('SELECT 1 WHERE '+adminGuard).bind(...actorArgs(actor)).first())return {status:'forbidden'};
 const row=await db.prepare('SELECT * FROM public_booking_intakes WHERE id=?').bind(id).first();if(!row)return {status:'not_found'};if(row.status==='confirmed'&&row.converted_request_id){const r=await db.prepare('SELECT booking_id FROM customer_booking_requests WHERE id=?').bind(row.converted_request_id).first();return {status:'saved',id:r.booking_id};}if(row.status!=='awaiting_confirmation')return {status:'conflict'};
 const at=new Date().toISOString(),payload=JSON.parse(row.payload);
 if(input.action==='decline'){
  if(!input.reason?.trim()||input.reason.length>500)return {status:'invalid'};
  if(row.converted_request_id){const r=await reviewCustomerRequest(db,row.converted_request_id,input,actor);if(r.status!=='saved')return r;}
  const changed=await db.prepare(`UPDATE public_booking_intakes SET status='declined',reviewed_at=?,reviewed_by=?,review_note=? WHERE id=? AND status='awaiting_confirmation' AND ${adminGuard} AND (converted_request_id IS NULL OR EXISTS(SELECT 1 FROM customer_booking_requests c WHERE c.id=converted_request_id AND c.status='declined'))`).bind(at,actor.id,input.reason.trim(),id,...actorArgs(actor)).run();return {status:changed.meta.changes?'saved':'conflict'};
 }
 if(input.action!=='approve')return {status:'invalid'};
 if(input.contact_verified!==true)return {status:'contact_review_required'};
 const customerKey=(await digest('public-customer:'+id)).slice(0,32),own=await db.prepare('SELECT id FROM customers WHERE cloud_create_key=?').bind(customerKey).first(),matches=(await matchingCustomers(db,payload.customer.phone)).filter(c=>c.id!==own?.id);
 if(row.kind==='access'){
  if(matches.length!==1)return {status:'existing_customer_review_required',customers:matches};
  const changed=await db.prepare(`UPDATE public_booking_intakes SET status='access_ready',customer_id=?,reviewed_at=?,reviewed_by=?,review_note=? WHERE id=? AND status='awaiting_confirmation' AND ${adminGuard}`).bind(matches[0].id,at,actor.id,'Staff reviewed contact request. Send private link via registered channel.',id,...actorArgs(actor)).run();return changed.meta.changes?{status:'access_ready',customer_id:matches[0].id}:{status:'conflict'};
 }
 if(matches.length)return {status:'existing_customer_review_required',customers:matches};
 if(!row.converted_request_id){
  const draft=await db.prepare('SELECT * FROM public_booking_drafts WHERE id=?').bind(row.draft_id).first(),check=await publicBookingQuote(env,draft,{customer:payload.customer,service:payload.form.service,checkin:payload.form.checkin,checkout:payload.form.checkout,checkinTime:payload.form.checkinTime,checkoutTime:payload.form.checkoutTime,note:payload.form.note,pets:payload.pets.map(p=>p.key)});
  // Only the server's fields are used below. The public quote is an estimate;
  // changed prices must be explicitly reviewed before registration is committed.
  const reviewHash=await digest(check.quote);if(check.quote.total_cents!==JSON.parse(row.quote).total_cents&&input.review_hash!==reviewHash)return {status:'price_changed',original_cents:JSON.parse(row.quote).total_cents,total_cents:check.quote.total_cents,review_hash:reviewHash};
  const guard=`EXISTS(SELECT 1 FROM public_booking_intakes WHERE id=? AND status='awaiting_confirmation') AND ${adminGuard}`,guardArgs=[id,...actorArgs(actor)],writes=[
   db.prepare(`INSERT INTO public_booking_phone_claims(phone_key,intake_id) SELECT ?,? WHERE ${guard} ON CONFLICT(phone_key) DO NOTHING`).bind(row.phone_key,id,...guardArgs),
   db.prepare(`INSERT INTO customers(name,owner_phone,line_id,emergency_address,note,registered_at,cloud_create_key) SELECT ?,?,?,'','',?,? WHERE ${guard} AND EXISTS(SELECT 1 FROM public_booking_phone_claims WHERE phone_key=? AND intake_id=?) AND NOT EXISTS(SELECT 1 FROM customers WHERE archived=0 AND (${phoneSql})=? AND cloud_create_key IS NOT ?) ON CONFLICT(cloud_create_key) DO NOTHING`).bind(payload.customer.name,payload.customer.phone,payload.customer.line_id,at,customerKey,...guardArgs,row.phone_key,id,payload.customer.phone,customerKey)
  ];
  for(const pet of check.payload.pets){const dogKey=(await digest('public-dog:'+id+':'+pet.key)).slice(0,32);writes.push(db.prepare(`INSERT INTO dogs(name,size,note,profile,customer_id,cloud_create_key) SELECT ?,?,'',?,c.id,? FROM customers c WHERE c.cloud_create_key=? AND ${guard} ON CONFLICT(customer_id,cloud_create_key) DO NOTHING`).bind(pet.name,pet.size,JSON.stringify(pet.profile),dogKey,customerKey,...guardArgs));}
  writes.push(db.prepare(`UPDATE public_booking_intakes SET customer_id=(SELECT id FROM customers WHERE cloud_create_key=?) WHERE id=? AND status='awaiting_confirmation' AND ${adminGuard}`).bind(customerKey,id,...actorArgs(actor)));await db.batch(writes);
  const customer=await db.prepare('SELECT id FROM customers WHERE cloud_create_key=?').bind(customerKey).first();if(!customer)return {status:'existing_customer_review_required',customers:await matchingCustomers(db,payload.customer.phone)};
  const rewards=await newCustomerRewards(env,customer.id,actor);if(rewards?.status!=='ready')return {status:'profile_setup_pending'};
  const access=await db.prepare('SELECT id FROM family_profile_access WHERE customer_id=?').bind(customer.id).first();if(!access)return {status:'profile_setup_pending'};
  const dogRows=[];for(const pet of check.payload.pets){const dogKey=(await digest('public-dog:'+id+':'+pet.key)).slice(0,32),dog=await db.prepare('SELECT id FROM dogs WHERE customer_id=? AND cloud_create_key=?').bind(customer.id,dogKey).first();if(!dog)return {status:'pet_review_required'};dogRows.push({id:dog.id,rate:check.payload.form.dogs[dogRows.length].rate});
   const photo=await db.prepare('SELECT object_key FROM public_booking_draft_photos WHERE draft_id=? AND pet_key=?').bind(row.draft_id,pet.key).first();if(photo&&!await db.prepare('SELECT dog_id FROM dog_photos WHERE dog_id=?').bind(dog.id).first()){
    const source=await env.MEDIA?.get(photo.object_key);if(!source)return {status:'photo_review_required'};const hash=await digest('public-photo:'+id+':'+pet.key),uuid=hash.slice(0,8)+'-'+hash.slice(8,12)+'-'+hash.slice(12,16)+'-'+hash.slice(16,20)+'-'+hash.slice(20,32),key=`dogs/${dog.id}/${uuid}.jpg`;await env.MEDIA.put(key,source.body,{httpMetadata:{contentType:'image/jpeg'}});await db.prepare('INSERT INTO dog_photos(dog_id,object_key) VALUES(?,?) ON CONFLICT(dog_id) DO NOTHING').bind(dog.id,key).run();
   }
  }
  const form={...check.payload.form,customerId:customer.id,dogs:dogRows},key=(await digest('public-request:'+id)).slice(0,32);await db.batch([
   db.prepare(`INSERT INTO customer_booking_requests(reference,customer_id,access_id,request_key,request_hash,form,quote,created_at) SELECT ?,?,?,?,?,?,?,? WHERE ${guard} ON CONFLICT(customer_id,request_key) DO NOTHING`).bind(row.reference,customer.id,access.id,key,await digest(form),JSON.stringify(form),JSON.stringify(check.quote),row.created_at,...guardArgs),
   db.prepare(`UPDATE public_booking_intakes SET converted_request_id=(SELECT id FROM customer_booking_requests WHERE customer_id=? AND request_key=?) WHERE id=? AND status='awaiting_confirmation' AND ${adminGuard}`).bind(customer.id,key,id,...actorArgs(actor))
  ]);
 }
 const current=await db.prepare('SELECT converted_request_id FROM public_booking_intakes WHERE id=?').bind(id).first();if(!current.converted_request_id)return {status:'conflict'};const result=await reviewCustomerRequest(db,current.converted_request_id,input,actor,true);
 if(result.status==='saved'){
  await db.prepare("UPDATE public_booking_intakes SET status='confirmed',reviewed_at=?,reviewed_by=?,review_note='Registration and booking confirmed by staff' WHERE id=? AND status='awaiting_confirmation'").bind(at,actor.id,id).run();
  const owner=portalEnabled(env)?await db.prepare('SELECT customer_id FROM public_booking_intakes WHERE id=?').bind(id).first():null;
  if(owner&&!await db.prepare('SELECT customer_id FROM customer_portal_credentials WHERE customer_id=?').bind(owner.customer_id).first()){
   try{const link=await issueCustomerPasswordLink(env,owner.customer_id,{purpose:'activate',reason:'Staff approved registration and verified guardian contact'},actor);result.password_setup_url=link.url;result.password_setup_expires_at=link.expires_at;}catch{result.password_setup_pending=true;}
  }
 }return result;
}
