import {registeredMobile} from '../customer_phone.mjs';
import {rewardsEnabled} from './timeline.mjs';
import {requireAdmin} from './repository.mjs';
import {adminGuard,actorArgs} from '../stay_pass/repository.mjs';
import {fail,integer} from './rules.mjs';
export const profileEnabled=env=>rewardsEnabled(env)&&env.REWARDS_PORTAL_PREVIEW==='1';
export const familyCookie='__Host-lp-family';
export async function profileResourceKey(env,session,kind,id){return hmac(env,`family-resource:v1:${session.access_id}:${kind}:${id}`);}
export const defaultProfileSections=Object.freeze({membership:true,pets:true,health:false,wallet:true,passes:true,bookings:true,current:true,history:true,memories:true,birthday:true,cards:true,spending:false,historical_timelines:false});
export const fullProfileSections=Object.freeze(Object.fromEntries(Object.keys(defaultProfileSections).map(k=>[k,true])));
const encoder=new TextEncoder(),pattern=/^[A-Za-z0-9_-]{43}$/;
const base64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const decode=text=>Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
const token=()=>base64(crypto.getRandomValues(new Uint8Array(32)));
const bytes=value=>encoder.encode(value);
async function sha(value){return base64(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(value))));}
async function secretKey(env){if(typeof env.FAMILY_PROFILE_SECRET!=='string'||env.FAMILY_PROFILE_SECRET.length<32)fail('profile_not_configured');return crypto.subtle.importKey('raw',bytes(env.FAMILY_PROFILE_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
async function hmac(env,value){return base64(new Uint8Array(await crypto.subtle.sign('HMAC',await secretKey(env),bytes(value))));}
function phone(value){if(typeof value!=='string'||!/^[+\d\s()-]+$/.test(value))fail('phone_required');const n=value.replace(/\D/g,'');if(!/^\d{8,15}$/.test(n))fail('phone_required');return n;}
async function pinMaterial(pin,salt){const key=await crypto.subtle.importKey('raw',bytes(pin),'PBKDF2',false,['deriveBits']);return base64(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:decode(salt)},key,256)));}
async function verifier(env,id,pin,salt){return hmac(env,`family-pin:v1:${id}:${await pinMaterial(pin,salt)}`);}
function sections(input){if(!input||Object.keys(input).length!==Object.keys(defaultProfileSections).length||Object.keys(input).some(k=>!Object.hasOwn(defaultProfileSections,k)||typeof input[k]!=='boolean'))fail('invalid_profile_visibility');return input;}

export async function configureProfileAccess(env,customerId,input,actor,now=new Date()){
 if(!profileEnabled(env))fail('not_found');
 await requireAdmin(env.DB,actor);integer(customerId,1);if(!['create','reset','enable','disable','revoke','visibility','refresh_phone'].includes(input?.action))fail('invalid_profile_action');
 const db=env.DB,customer=await db.prepare('SELECT id,owner_phone FROM customers WHERE id=? AND archived=0').bind(customerId).first();if(!customer)fail('not_found');
 if(!await db.prepare('SELECT id FROM rewards_memberships WHERE customer_id=?').bind(customerId).first())fail('membership_required');
 const existing=await db.prepare('SELECT * FROM family_profile_access WHERE customer_id=?').bind(customerId).first(),at=now.toISOString();
 const reason=typeof input.reason==='string'?input.reason.trim():'';if(!reason||reason.length>500)fail('reason_required');
 if(input.action==='create'&&existing)return {status:'saved',link_token:existing.link_token,version:existing.access_version,enabled:!!existing.enabled,settings:JSON.parse(existing.settings),replayed:true};
 if(!existing&&input.action!=='create')fail('not_found');
 if(existing&&input.version!==existing.access_version)fail('conflict');
 const updated={...(existing||{}),id:existing?.id||crypto.randomUUID(),customer_id:customerId,updated_at:at,actor_id:actor.id};
 if(['create','reset','refresh_phone'].includes(input.action)){
  let number;try{number=phone(customer.owner_phone);}catch(error){if((input.action!=='create'||input.open_all!==true)&&input.action!=='refresh_phone')throw error;number=null;}updated.link_token=input.action==='refresh_phone'?existing.link_token:token();updated.pin_salt=base64(crypto.getRandomValues(new Uint8Array(16)));updated.pin_digest=await verifier(env,updated.id,number?number.slice(-4):token(),updated.pin_salt);updated.phone_fingerprint=await hmac(env,number?'family-phone:v1:'+number:'family-phone:missing:v1:'+updated.id);
  updated.enabled=input.action==='create'?Number(input.open_all===true):existing.enabled;updated.settings=existing?.settings||JSON.stringify(input.open_all===true?fullProfileSections:defaultProfileSections);updated.access_version=(existing?.access_version||0)+1;updated.config_revision=existing?.config_revision||1;
 }else if(input.action==='visibility'){
  if(input.config_revision!==existing.config_revision)fail('conflict');updated.settings=JSON.stringify(sections(input.sections));updated.config_revision=existing.config_revision+1;
 }else{
  if(input.action==='enable'&&await hmac(env,'family-phone:v1:'+phone(customer.owner_phone))!==existing.phone_fingerprint)fail('phone_reset_required');
  updated.enabled=input.action==='enable'?1:input.action==='disable'?0:existing.enabled;updated.access_version=existing.access_version+1;
 }
 const auditId=crypto.randomUUID(),writeToken=crypto.randomUUID(),writes=[];
 if(!existing)writes.push(db.prepare(`INSERT INTO family_profile_access(id,customer_id,link_token,enabled,access_version,pin_salt,pin_digest,phone_fingerprint,settings,created_at,updated_at,actor_id,write_token)
  SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE ${adminGuard} AND EXISTS(SELECT 1 FROM customers WHERE id=? AND owner_phone IS ? AND archived=0)`).bind(updated.id,customerId,updated.link_token,updated.enabled,updated.access_version,updated.pin_salt,updated.pin_digest,updated.phone_fingerprint,updated.settings,at,at,actor.id,writeToken,...actorArgs(actor),customerId,customer.owner_phone));
 else writes.push(db.prepare(`UPDATE family_profile_access SET link_token=?,enabled=?,access_version=?,pin_salt=?,pin_digest=?,phone_fingerprint=?,settings=?,config_revision=?,updated_at=?,actor_id=?,write_token=?
  WHERE id=? AND access_version=? AND config_revision=? AND ${adminGuard} AND EXISTS(SELECT 1 FROM customers WHERE id=? AND owner_phone IS ? AND archived=0)`).bind(updated.link_token,updated.enabled,updated.access_version,updated.pin_salt,updated.pin_digest,updated.phone_fingerprint,updated.settings,updated.config_revision,at,actor.id,writeToken,existing.id,existing.access_version,existing.config_revision,...actorArgs(actor),customerId,customer.owner_phone));
 writes.push(db.prepare(`INSERT INTO rewards_audit_logs(id,member_id,action,reason,actor_id,recorded_at,before_data,after_data)
  SELECT ?,m.id,?,?,?,? ,?,? FROM rewards_memberships m JOIN family_profile_access a ON a.customer_id=m.customer_id
  WHERE m.customer_id=? AND a.id=? AND a.write_token=?`).bind(auditId,'profile_'+input.action,reason,actor.id,at,JSON.stringify({enabled:existing?.enabled??null,version:existing?.access_version??null}),JSON.stringify({enabled:updated.enabled,version:updated.access_version,settings:JSON.parse(updated.settings)}),customerId,updated.id,writeToken));
 const result=await db.batch(writes);if(!result[0].meta.changes)fail('conflict');return {status:'saved',link_token:updated.link_token,version:updated.access_version,config_revision:updated.config_revision,enabled:!!updated.enabled,settings:JSON.parse(updated.settings)};
}

async function reserveLogin(env,link,request,now){
 const window=Math.floor(now.getTime()/900000),ip=request.headers.get('CF-Connecting-IP')||'unknown-network';
 const keys=await Promise.all([hmac(env,'family-attempt:v1:'+link),hmac(env,'family-network:v1:'+ip)]);
 const result=await env.DB.batch([
  ...keys.map(key=>env.DB.prepare(`INSERT INTO family_profile_auth_attempts(bucket_key,window,attempts) VALUES(?,?,1) ON CONFLICT(bucket_key,window) DO UPDATE SET attempts=attempts+1`).bind(key,window)),
  ...keys.map(key=>env.DB.prepare('SELECT attempts FROM family_profile_auth_attempts WHERE bucket_key=? AND window=?').bind(key,window))
 ]);
 return {allowed:result[2].results[0].attempts<=5&&result[3].results[0].attempts<=25,retry_after:Math.ceil(((window+1)*900000-now.getTime())/1000)};
}
export async function loginProfile(env,request,link,input,now=new Date()){
 if(!profileEnabled(env))return {status:'not_found'};
 if(env.CUSTOMER_PASSWORD_LOGIN==='1')return {status:'password_required'};
 if(request.headers.get('Origin')!==new URL(request.url).origin)return {status:'invalid_origin'};
 if(!pattern.test(link))return {status:'invalid_credentials'};
 const attempt=await reserveLogin(env,link,request,now);if(!attempt.allowed)return {status:'rate_limited',retry_after:attempt.retry_after};
 if(typeof input?.pin!=='string'||!/^\d{4}$/.test(input.pin)||input.remember!==undefined&&typeof input.remember!=='boolean')return {status:'invalid_credentials'};
 const a=await env.DB.prepare('SELECT a.*,c.owner_phone FROM family_profile_access a JOIN customers c ON c.id=a.customer_id WHERE a.link_token=? AND a.enabled=1 AND c.archived=0').bind(link).first();if(!a)return {status:'invalid_credentials'};
 let currentPhone;try{currentPhone=phone(a.owner_phone);}catch{return {status:'invalid_credentials'};}
 if(await hmac(env,'family-phone:v1:'+currentPhone)!==a.phone_fingerprint)return {status:'invalid_credentials'};
 const material=`family-pin:v1:${a.id}:${await pinMaterial(input.pin,a.pin_salt)}`;
 if(!await crypto.subtle.verify('HMAC',await secretKey(env),decode(a.pin_digest),bytes(material)))return {status:'invalid_credentials'};
 const raw=token(),hash=await sha(raw),seconds=input.remember?30*86400:86400,at=now.toISOString(),expires=new Date(now.getTime()+seconds*1000).toISOString();
 const result=await env.DB.prepare(`INSERT INTO family_profile_sessions(token_hash,access_id,access_version,created_at,expires_at,remembered)
  SELECT ?,a.id,a.access_version,?,?,? FROM family_profile_access a JOIN customers c ON c.id=a.customer_id WHERE a.id=? AND a.access_version=? AND a.enabled=1 AND c.owner_phone IS ? AND c.archived=0`).bind(hash,at,expires,Number(!!input.remember),a.id,a.access_version,a.owner_phone).run();
 if(!result.meta.changes)return {status:'invalid_credentials'};
 return {status:'authenticated',cookie:`${familyCookie}=${raw}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${seconds}`,expires_at:expires};
}
export async function profileSession(env,request,link,now=new Date()){
 if(!profileEnabled(env)||!pattern.test(link))return null;
 const matches=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(familyCookie+'='));if(matches.length!==1)return null;
 const raw=matches[0].slice(familyCookie.length+1);if(!pattern.test(raw))return null;
 const a=await env.DB.prepare(`SELECT a.*,c.owner_phone,s.token_hash session_hash,s.created_at session_created_at FROM family_profile_sessions s JOIN family_profile_access a ON a.id=s.access_id JOIN customers c ON c.id=a.customer_id
  WHERE s.token_hash=? AND a.link_token=? AND s.access_version=a.access_version AND s.revoked_at IS NULL AND s.expires_at>? AND a.enabled=1 AND c.archived=0`).bind(await sha(raw),link,now.toISOString()).first();if(!a)return null;
 if(env.CUSTOMER_PASSWORD_LOGIN==='1'){const credential=await env.DB.prepare('SELECT phone FROM customer_portal_credentials WHERE customer_id=? AND updated_at<=?').bind(a.customer_id,a.session_created_at).first();try{if(!credential||registeredMobile(a.owner_phone)!==credential.phone)return null;}catch{return null;}}
 else try{if(await hmac(env,'family-phone:v1:'+phone(a.owner_phone))!==a.phone_fingerprint)return null;}catch{return null;}
 return {customer_id:a.customer_id,access_id:a.id,access_version:a.access_version,settings:sections(JSON.parse(a.settings)),link_token:a.link_token,session_hash:a.session_hash};
}
export async function logoutProfile(env,request,link,now=new Date()){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return {status:'invalid_origin'};
 const session=await profileSession(env,request,link,now);if(session)await env.DB.prepare('UPDATE family_profile_sessions SET revoked_at=? WHERE token_hash=? AND access_id=?').bind(now.toISOString(),session.session_hash,session.access_id).run();
 return {status:'logged_out',cookie:`${familyCookie}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0`};
}

// Only called by authenticated staff save/background migration, never Timeline GET.
export async function ensureCustomerProfile(env,customerId,actor,{openExisting=false,now=new Date()}={}){
 if(!profileEnabled(env))return {status:'disabled'};
 await requireAdmin(env.DB,actor);
 const row=await env.DB.prepare('SELECT * FROM family_profile_access WHERE customer_id=?').bind(customerId).first();
 const reason='Owner-approved automatic family profile provisioning';
 if(!row){const created=await configureProfileAccess(env,customerId,{action:'create',open_all:true,reason},actor,now);const customer=await env.DB.prepare('SELECT owner_phone FROM customers WHERE id=?').bind(customerId).first();try{phone(customer.owner_phone);}catch{return {...created,status:'phone_required'};}return created;}
 const customer=await env.DB.prepare('SELECT owner_phone FROM customers WHERE id=? AND archived=0').bind(customerId).first();if(!customer)fail('not_found');
 let current={...row,version:row.access_version};
 let number;try{number=phone(customer.owner_phone);}catch{if(row.phone_fingerprint!==await hmac(env,'family-phone:missing:v1:'+row.id))await configureProfileAccess(env,customerId,{action:'refresh_phone',version:row.access_version,reason},actor,now);return {status:'phone_required',link_token:row.link_token};}
 if(await hmac(env,'family-phone:v1:'+number)!==row.phone_fingerprint)current=await configureProfileAccess(env,customerId,{action:'refresh_phone',version:current.version,reason},actor,now);
 if(openExisting){
  const latest=await env.DB.prepare('SELECT * FROM family_profile_access WHERE customer_id=?').bind(customerId).first();
  if(JSON.stringify(JSON.parse(latest.settings))!==JSON.stringify(fullProfileSections))await configureProfileAccess(env,customerId,{action:'visibility',version:latest.access_version,config_revision:latest.config_revision,sections:fullProfileSections,reason},actor,now);
  if(!latest.enabled)current=await configureProfileAccess(env,customerId,{action:'enable',version:latest.access_version,reason},actor,now);
 }
 return {status:'saved',link_token:row.link_token,replayed:true};
}
