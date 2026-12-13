import {bookingCustomerGuard,bookingCustomerArgs} from './booking_customer_auth.mjs';
import {validJpeg,photoLimit} from './dog_photos.mjs';
import {profileResourceKey,profileSession} from './rewards/profile_auth.mjs';
import {validDogPhotoKey} from './timeline.mjs';
const fail=code=>{throw Object.assign(Error(code),{code});};
export async function boundedBookingPhoto(request){
 if(request.headers.get('Content-Type')?.split(';')[0]!=='image/jpeg')fail('invalid_photo');const reader=request.body?.getReader();if(!reader)fail('invalid_photo');let size=0;const chunks=[];
 try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>photoLimit){await reader.cancel();fail('photo_too_large');}chunks.push(part.value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let n=0;for(const c of chunks){bytes.set(c,n);n+=c.length;}if(!validJpeg(bytes))fail('invalid_photo');return bytes;
}
export async function familyBookingPhoto(env,request,session,resource){
 const dogs=(await env.DB.prepare('SELECT d.id,d.profile,p.object_key FROM dogs d LEFT JOIN dog_photos p ON p.dog_id=d.id WHERE d.customer_id=? AND d.archived=0').bind(session.customer_id).all()).results;let dog;
 for(const row of dogs)if(await profileResourceKey(env,session,'booking-pet',row.id)===resource){dog=row;break;}if(!dog)fail('not_found');
 if(request.method==='GET'){if(!validDogPhotoKey(dog.object_key,dog.id))fail('not_found');return env.MEDIA?.get(dog.object_key);}
 const bytes=await boundedBookingPhoto(request);if(!JSON.parse(dog.profile||'{}').customer_registered)fail('photo_review_required');
 const hash=await photoHash(bytes);if(dog.object_key){const old=await env.MEDIA?.get(dog.object_key);if(old&&await photoHash(new Uint8Array(await new Response(old.body).arrayBuffer()))===hash)return {status:'saved'};fail('photo_review_required');}
 if(!env.MEDIA)fail('unavailable');const objectKey=`dogs/${dog.id}/${crypto.randomUUID()}.jpg`;await env.MEDIA.put(objectKey,bytes,{httpMetadata:{contentType:'image/jpeg'}});
 const result=await env.DB.prepare(`INSERT INTO dog_photos(dog_id,object_key) SELECT d.id,? FROM dogs d JOIN customers c ON c.id=d.customer_id WHERE d.id=? AND d.customer_id=? AND d.archived=0 AND c.archived=0 AND (${session.booking_only?bookingCustomerGuard:`EXISTS(SELECT 1 FROM family_profile_sessions s JOIN family_profile_access a ON a.id=s.access_id WHERE s.token_hash=? AND a.id=? AND a.access_version=? AND a.enabled=1 AND s.access_version=a.access_version AND s.revoked_at IS NULL AND s.expires_at>?)`}) ON CONFLICT(dog_id) DO NOTHING`).bind(objectKey,dog.id,session.customer_id,...(session.booking_only?bookingCustomerArgs(session):[session.session_hash,session.access_id,session.access_version,new Date().toISOString()])).run();
 if(!result.meta.changes){await env.MEDIA.delete(objectKey);fail('photo_conflict');}return {status:'saved'};
}
export async function photoHash(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');}
export async function draftBookingPhoto(env,request,session,resource){
 if(!JSON.parse(session.pets).some(p=>p.key===resource))fail('not_found');const old=await env.DB.prepare('SELECT object_key,sha256 FROM public_booking_draft_photos WHERE draft_id=? AND pet_key=?').bind(session.id,resource).first();
 if(request.method==='GET'){if(!old)fail('not_found');return env.MEDIA?.get(old.object_key);}
 if(await env.DB.prepare('SELECT id FROM public_booking_intakes WHERE draft_id=?').bind(session.id).first())fail('draft_closed');const bytes=await boundedBookingPhoto(request),hash=await photoHash(bytes);if(old){if(old.sha256===hash)return {status:'saved'};fail('photo_conflict');}
 if(!env.MEDIA)fail('unavailable');const objectKey=`booking-intakes/${session.id}/${resource}/${crypto.randomUUID()}.jpg`;await env.MEDIA.put(objectKey,bytes,{httpMetadata:{contentType:'image/jpeg'}});
 const saved=await env.DB.prepare(`INSERT INTO public_booking_draft_photos(draft_id,pet_key,object_key,sha256) SELECT id,?,?,? FROM public_booking_drafts WHERE id=? AND secret_hash=? AND expires_at>? AND NOT EXISTS(SELECT 1 FROM public_booking_intakes WHERE draft_id=public_booking_drafts.id) ON CONFLICT(draft_id,pet_key) DO NOTHING`).bind(resource,objectKey,hash,session.id,session.secret_hash,new Date().toISOString()).run();if(!saved.meta.changes){await env.MEDIA.delete(objectKey);fail('photo_conflict');}return {status:'saved'};
}
