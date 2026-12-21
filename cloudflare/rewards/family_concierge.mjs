import {petMilestones} from '../stay_journey.mjs';
import {ownedTrip,sessionGuard} from './family_experience.mjs';
import {profileResourceKey} from './profile_auth.mjs';
import {authorizedStaff} from '../stay_payments.mjs';

export const googleReviewUrl='https://g.page/r/CUHQjUu1DIMCECE/review';
const fail=code=>{throw Object.assign(Error(code),{code});};
const now=()=>new Date().toISOString();
const base64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export const guestHash=async token=>base64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))));
const resource=async(env,s,id)=>`stay-${id}-${await profileResourceKey(env,s,'experience-stay',id)}`;
const allowed=(s,key)=>{if(s.settings[key]!==true)fail('hidden');};
const rev=input=>{if(!Number.isSafeInteger(input.revision)||input.revision<0)fail('invalid_revision');return input.revision;};
function tripGuard(s,trip,status,permission){const g=sessionGuard(s,permission);g.sql+=' AND EXISTS(SELECT 1 FROM stays WHERE id=? AND customer_id=? AND status=? AND cancelled_at IS NULL)';g.args.push(trip.id,s.customer_id,status);return g;}
async function stay(env,s,key,status){const trip=await ownedTrip(env,s,key);if(trip.kind!=='stay'||status&&trip.status!==status)fail('closed');return trip;}
const pickupPublic=r=>r?{eta_minutes:r.eta_minutes,status:r.status,revision:r.revision,created_at:r.created_at,updated_at:r.updated_at}:null;

export async function pickup(env,s,key,input){allowed(s,'current');const trip=await stay(env,s,key,'checked_in');
 let row=await env.DB.prepare('SELECT * FROM family_pickups WHERE stay_id=? AND customer_id=?').bind(trip.id,s.customer_id).first();
 if(input){if(input.action==='submit'&&trip.checkout!==new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))fail('pickup_not_today');const revision=rev(input);if(!['submit','cancel'].includes(input.action)||!Number.isSafeInteger(input.eta_minutes)||![15,30,60].includes(input.eta_minutes)||!/^[a-f0-9]{32}$/.test(input.key||''))fail('invalid');
  if(row?.request_key===input.key){if(row.eta_minutes!==input.eta_minutes||(input.action==='cancel')!==(row.status==='cancelled'))fail('idempotency_conflict');return {status:'saved',pickup:pickupPublic(row),replayed:true};}
  if(input.action==='cancel'&&!row)fail('not_found');const g=tripGuard(s,trip,'checked_in','current'),time=now(),state=input.action==='cancel'?'cancelled':'submitted';
  const write=revision===0?env.DB.prepare(`INSERT OR IGNORE INTO family_pickups(stay_id,customer_id,eta_minutes,status,request_key,created_at,updated_at) SELECT ?,?,?,?,?,?,? WHERE ${g.sql}`).bind(trip.id,s.customer_id,input.eta_minutes,state,input.key,time,time,...g.args)
   :env.DB.prepare(`UPDATE family_pickups SET eta_minutes=?,status=?,request_key=?,revision=revision+1,created_at=?,updated_at=?,reviewed_by=NULL WHERE stay_id=? AND customer_id=? AND revision=? AND ${g.sql}`).bind(input.eta_minutes,state,input.key,time,time,trip.id,s.customer_id,revision,...g.args);
  const changed=(await write.run()).meta.changes;
  row=await env.DB.prepare(`SELECT * FROM family_pickups WHERE stay_id=? AND customer_id=? AND ${g.sql}`).bind(trip.id,s.customer_id,...g.args).first();
  if(!changed&&row?.request_key===input.key&&row.eta_minutes===input.eta_minutes&&(input.action==='cancel')===(row.status==='cancelled'))return {status:'saved',pickup:pickupPublic(row),replayed:true};
  if(!changed||!row)fail('conflict');
 }
 return {status:'ready',pickup:pickupPublic(row),reference:trip.reference};
}

export async function homeFeedback(env,s,key,input){allowed(s,'history');const trip=await stay(env,s,key,'completed');if(!trip.actual_checkout_at)fail('closed');
 let row=await env.DB.prepare('SELECT feeling,body,contact_requested,status,reply,revision,updated_at FROM family_home_feedback WHERE stay_id=? AND customer_id=?').bind(trip.id,s.customer_id).first();
 if(input){const revision=rev(input);if(!['happy','needs_help'].includes(input.feeling)||typeof input.body!=='string'||input.body.length>1000||input.body.includes('\0')||typeof input.contact_requested!=='boolean')fail('invalid');
  const g=tripGuard(s,trip,'completed','history'),time=now(),write=revision===0?env.DB.prepare(`INSERT OR IGNORE INTO family_home_feedback(stay_id,customer_id,feeling,body,contact_requested,created_at,updated_at) SELECT ?,?,?,?,?,?,? WHERE ${g.sql}`).bind(trip.id,s.customer_id,input.feeling,input.body.trim(),Number(input.contact_requested),time,time,...g.args)
   :env.DB.prepare(`UPDATE family_home_feedback SET feeling=?,body=?,contact_requested=?,status='submitted',reply='',reviewed_by=NULL,revision=revision+1,updated_at=? WHERE stay_id=? AND customer_id=? AND revision=? AND ${g.sql}`).bind(input.feeling,input.body.trim(),Number(input.contact_requested),time,trip.id,s.customer_id,revision,...g.args);
  if(!(await write.run()).meta.changes)fail('conflict');return homeFeedback(env,s,key);
 }
 return {status:'ready',feedback:row?{...row,contact_requested:!!row.contact_requested}:null,reference:trip.reference,review_url:googleReviewUrl};
}

export async function familyInvites(env,s,key,input){allowed(s,'memories');const trip=await stay(env,s,key);allowed(s,trip.status==='checked_in'?'current':'history');const permission=trip.status==='checked_in'?'current':'history';
 if(input){const g=tripGuard(s,trip,trip.status,permission),mem=sessionGuard(s,'memories');g.sql+=' AND '+mem.sql;g.args.push(...mem.args);
  if(input.action==='revoke'){if(typeof input.id!=='string'||input.id.length>50)fail('invalid');await env.DB.prepare(`UPDATE family_guest_invites SET revoked_at=? WHERE id=? AND customer_id=? AND stay_id=? AND revoked_at IS NULL AND ${g.sql}`).bind(now(),input.id,s.customer_id,trip.id,...g.args).run();}
  else if(input.action==='create'){
   if(typeof input.label!=='string'||!input.label.trim()||input.label.length>60||input.label.includes('\0')||![1,3,7,30].includes(input.days))fail('invalid');
   const token=base64(crypto.getRandomValues(new Uint8Array(32))),id=crypto.randomUUID(),time=now(),expires=new Date(Date.now()+input.days*86400000).toISOString();
   const result=await env.DB.prepare(`INSERT INTO family_guest_invites(id,customer_id,stay_id,access_id,access_version,token_hash,label,created_at,expires_at) SELECT ?,?,?,?,?,?,?,?,? WHERE ${g.sql} AND (SELECT COUNT(*) FROM family_guest_invites WHERE customer_id=? AND stay_id=? AND revoked_at IS NULL AND expires_at>?)<5`).bind(id,s.customer_id,trip.id,s.access_id,s.access_version,await guestHash(token),input.label.trim(),time,expires,...g.args,s.customer_id,trip.id,time).run();
   if(!result.meta.changes)fail('invite_limit_or_session_changed');return {status:'created',path:'/family-visit/'+token,expires_at:expires};
  }else fail('invalid');
 }
 return {status:'ready',invites:(await env.DB.prepare('SELECT id,label,created_at,expires_at,revoked_at FROM family_guest_invites WHERE customer_id=? AND stay_id=? ORDER BY created_at DESC LIMIT 20').bind(s.customer_id,trip.id).all()).results};
}

export async function familyMedals(env,s){
 allowed(s,'history');allowed(s,'pets');
 return {status:'ready',achievements:await petMilestones(env.DB,s.customer_id,null,id=>profileResourceKey(env,s,'pet',id))};
}
export async function passport(env,s,{offset=0}={}){allowed(s,'history');if(!Number.isSafeInteger(offset)||offset<0||offset>10000)fail('invalid');
 const total=(await env.DB.prepare("SELECT COUNT(*) count FROM stays WHERE customer_id=? AND cancelled_at IS NULL AND status='completed' AND actual_checkout_at IS NOT NULL").bind(s.customer_id).first()).count;
 const rows=(await env.DB.prepare(`SELECT s.id,s.stay_number reference,s.checkin,s.checkout,s.actual_checkout_at,
 (SELECT group_concat(d.name,' · ') FROM stay_dogs sd JOIN dogs d ON d.id=sd.dog_id WHERE sd.stay_id=s.id AND d.customer_id=s.customer_id) pets,
 (SELECT COUNT(*) FROM care_events e JOIN dogs d ON d.id=e.dog_id WHERE e.stay_id=s.id AND e.customer_visible=1 AND d.customer_id=s.customer_id) activities,
 (SELECT p.id FROM care_photos p JOIN care_events e ON e.id=p.event_id JOIN dogs d ON d.id=e.dog_id WHERE e.stay_id=s.id AND e.customer_visible=1 AND d.customer_id=s.customer_id ORDER BY EXISTS(SELECT 1 FROM family_photo_favorites f WHERE f.customer_id=s.customer_id AND f.photo_id=p.id) DESC,e.recorded_at DESC,p.id DESC LIMIT 1) photo
 FROM stays s WHERE s.customer_id=? AND s.cancelled_at IS NULL AND s.status='completed' AND s.actual_checkout_at IS NOT NULL ORDER BY s.actual_checkout_at DESC,s.id DESC LIMIT 13 OFFSET ?`).bind(s.customer_id,offset).all()).results;
 const achievements=!offset&&s.settings.pets?await petMilestones(env.DB,s.customer_id,null,id=>profileResourceKey(env,s,'pet',id)).catch(()=>[]):[];
 return {status:'ready',achievements,total,entries:await Promise.all(rows.slice(0,12).map(async(r,i)=>({resource:await resource(env,s,r.id),number:total-offset-i,reference:r.reference,checkin:r.checkin,checkout:r.checkout,pets:r.pets||'',activities:r.activities,photo:s.settings.memories&&r.photo?`photo-${r.photo}-${await profileResourceKey(env,s,'experience-photo',r.photo)}`:null}))),next_offset:rows.length>12?offset+12:null};
}

export async function conciergeContext(env,s){
 const result={status:'ready',welcome:null,home:null};
 if(s.settings.bookings&&s.settings.pets){const next=await env.DB.prepare("SELECT id,booking_number reference,checkin FROM appointments WHERE customer_id=? AND status='pending' AND stay_id IS NULL AND checkin>=date('now','+7 hours') ORDER BY checkin,id LIMIT 1").bind(s.customer_id).first();
  if(next){const pets=(await env.DB.prepare(`SELECT d.id,d.name,f.revision,f.reviewed_revision FROM appointment_dogs ad JOIN dogs d ON d.id=ad.dog_id LEFT JOIN family_pet_care f ON f.dog_id=d.id AND f.customer_id=d.customer_id WHERE ad.appointment_id=? AND d.customer_id=? AND d.archived=0 AND EXISTS(SELECT 1 FROM stay_dogs sd JOIN stays st ON st.id=sd.stay_id WHERE sd.dog_id=d.id AND st.customer_id=d.customer_id AND st.status='completed' AND st.cancelled_at IS NULL) ORDER BY d.name`).bind(next.id,s.customer_id).all()).results;
   if(pets.length)result.welcome={reference:next.reference,checkin:next.checkin,pets:await Promise.all(pets.map(async p=>({name:p.name,resource:await profileResourceKey(env,s,'pet',p.id),has_notebook:!!p.revision,awaiting_review:!!p.revision&&p.reviewed_revision<p.revision})))};
  }
 }
 if(s.settings.history){const r=await env.DB.prepare("SELECT s.id,s.stay_number reference,s.actual_checkout_at FROM stays s WHERE s.customer_id=? AND s.status='completed' AND s.cancelled_at IS NULL AND s.actual_checkout_at IS NOT NULL AND julianday(s.actual_checkout_at)>=julianday('now','-7 days') AND NOT EXISTS(SELECT 1 FROM family_home_feedback f WHERE f.stay_id=s.id AND f.customer_id=s.customer_id) ORDER BY s.actual_checkout_at DESC LIMIT 1").bind(s.customer_id).first();if(r)result.home={reference:r.reference,resource:await resource(env,s,r.id)};}
 return result;
}

export async function conciergeNotices(env,s){const items=[];if(s.settings.current){const rows=(await env.DB.prepare("SELECT p.stay_id,p.status,p.updated_at,s.stay_number reference FROM family_pickups p JOIN stays s ON s.id=p.stay_id AND s.customer_id=p.customer_id WHERE p.customer_id=? AND s.status='checked_in' AND s.checkout=date('now','+7 hours') AND s.cancelled_at IS NULL AND p.status='ready' ORDER BY p.updated_at DESC LIMIT 5").bind(s.customer_id).all()).results;for(const r of rows)items.push({kind:'pickup',at:r.updated_at,reference:r.reference,status:r.status,target:'pickup',trip:await resource(env,s,r.stay_id)});}
 if(s.settings.history){const rows=(await env.DB.prepare("SELECT f.stay_id,f.status,f.reply,f.updated_at,s.stay_number reference FROM family_home_feedback f JOIN stays s ON s.id=f.stay_id AND s.customer_id=f.customer_id WHERE f.customer_id=? AND s.status='completed' AND s.cancelled_at IS NULL AND f.status='acknowledged' ORDER BY f.updated_at DESC LIMIT 5").bind(s.customer_id).all()).results;for(const r of rows)items.push({kind:'home',at:r.updated_at,reference:r.reference,reply:r.reply,target:'home',trip:await resource(env,s,r.stay_id)});const context=await conciergeContext(env,{...s,settings:{...s.settings,bookings:false}});if(context.home)items.push({kind:'home',at:now(),reference:context.home.reference,target:'home',trip:context.home.resource,unread:false});}
 return items;
}

export async function staffConcierge(env,actor){const auth=await env.DB.prepare(`SELECT 1 WHERE ${authorizedStaff}`).bind(actor.id,actor.email).first();if(!auth)fail('forbidden');
 const [{results:pickups},{results:feedback}]=await Promise.all([
  env.DB.prepare("SELECT p.*,c.name customer,s.stay_number reference FROM family_pickups p JOIN customers c ON c.id=p.customer_id JOIN stays s ON s.id=p.stay_id AND s.customer_id=p.customer_id WHERE s.status='checked_in' AND s.checkout=date('now','+7 hours') AND s.cancelled_at IS NULL AND p.status IN('submitted','ready') ORDER BY p.created_at LIMIT 50").all(),
  env.DB.prepare("SELECT f.*,c.name customer,s.stay_number reference FROM family_home_feedback f JOIN customers c ON c.id=f.customer_id JOIN stays s ON s.id=f.stay_id AND s.customer_id=f.customer_id WHERE s.status='completed' AND s.cancelled_at IS NULL AND f.status='submitted' ORDER BY f.contact_requested DESC,f.updated_at LIMIT 50").all()
 ]);
 return {pickups,feedback};
}
export async function reviewConcierge(env,actor,input){if(!Number.isSafeInteger(input.stay_id)||input.stay_id<1||!Number.isSafeInteger(input.revision)||input.revision<1)fail('invalid');let write;
 if(input.action==='pickup_ready'||input.action==='pickup_cancel')write=env.DB.prepare(`UPDATE family_pickups SET status=?,revision=revision+1,updated_at=?,reviewed_by=? WHERE stay_id=? AND revision=? AND status IN('submitted','ready') AND EXISTS(SELECT 1 FROM stays s WHERE s.id=family_pickups.stay_id AND s.customer_id=family_pickups.customer_id AND s.status='checked_in' AND s.cancelled_at IS NULL) AND ${authorizedStaff}`).bind(input.action==='pickup_ready'?'ready':'cancelled',now(),actor.id,input.stay_id,input.revision,actor.id,actor.email);
 else if(input.action==='home_acknowledge'){if(typeof input.reply!=='string'||input.reply.length>1000||input.reply.includes('\0'))fail('invalid');write=env.DB.prepare(`UPDATE family_home_feedback SET status='acknowledged',reply=?,revision=revision+1,updated_at=?,reviewed_by=? WHERE stay_id=? AND revision=? AND status='submitted' AND EXISTS(SELECT 1 FROM stays s WHERE s.id=family_home_feedback.stay_id AND s.customer_id=family_home_feedback.customer_id AND s.status='completed' AND s.cancelled_at IS NULL) AND ${authorizedStaff}`).bind(input.reply.trim(),now(),actor.id,input.stay_id,input.revision,actor.id,actor.email);}
 else fail('invalid');if(!(await write.run()).meta.changes)fail('conflict');return {status:'saved'};
}
