import {activeLink,activeCondition} from './timeline_scope.mjs';
import {normalizedPhone,registeredMobile} from './customer_phone.mjs';
import {profileEnabled,profileSession,familyCookie} from './rewards/profile_auth.mjs';
import {requireAdmin} from './rewards/repository.mjs';
import {adminGuard,actorArgs} from './stay_pass/repository.mjs';
const enc=new TextEncoder(),opaque=/^[A-Za-z0-9_-]{43}$/;
const b64=v=>btoa(String.fromCharCode(...v)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const decode=v=>Uint8Array.from(atob(v.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
export const portalEnabled=env=>profileEnabled(env)&&env.CUSTOMER_PASSWORD_LOGIN==='1';
export const passwordValid=p=>typeof p==='string'&&p.length>=6&&p.length<=128;
async function hash(s){return b64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))));}
async function secret(env){if(typeof env.FAMILY_PROFILE_SECRET!=='string'||env.FAMILY_PROFILE_SECRET.length<32)throw Error('not_configured');return crypto.subtle.importKey('raw',enc.encode(env.FAMILY_PROFILE_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
async function hmac(env,s){return b64(new Uint8Array(await crypto.subtle.sign('HMAC',await secret(env),enc.encode(s))));}
async function material(password,salt){const k=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);return b64(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:decode(salt)},k,256)));}
const fail=code=>{throw Object.assign(Error(code),{code});};
async function limit(env,request,identity,now){
 const window=Math.floor(now.getTime()/900000),ip=request.headers.get('CF-Connecting-IP')||'unknown-network',keys=await Promise.all([hmac(env,'portal-net:'+ip),hmac(env,'portal-account:'+identity)]);
 const r=await env.DB.batch([...keys.map(k=>env.DB.prepare('INSERT INTO family_profile_auth_attempts(bucket_key,window,attempts) VALUES(?,?,1) ON CONFLICT(bucket_key,window) DO UPDATE SET attempts=attempts+1').bind(k,window)),...keys.map(k=>env.DB.prepare('SELECT attempts FROM family_profile_auth_attempts WHERE bucket_key=? AND window=?').bind(k,window))]);
 return r[2].results[0].attempts<=25&&r[3].results[0].attempts<=5;
}
// Staff returns the raw token once, for manual sending through the known channel.
export async function issueCustomerPasswordLink(env,customerId,input,actor,now=new Date()){
 if(!portalEnabled(env))fail('not_found');await requireAdmin(env.DB,actor);
 if(!['activate','reset'].includes(input?.purpose)||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>500)fail('reason_required');
 const a=await env.DB.prepare('SELECT a.*,c.owner_phone FROM family_profile_access a JOIN customers c ON c.id=a.customer_id WHERE a.customer_id=? AND a.enabled=1 AND c.archived=0').bind(customerId).first();if(!a)fail('profile_access_required');
 let phone;try{phone=registeredMobile(a.owner_phone);}catch{fail('phone_required');}
 const others=(await env.DB.prepare('SELECT id,owner_phone FROM customers WHERE archived=0 AND id!=?').bind(customerId).all()).results;
 if(others.some(c=>{try{return registeredMobile(c.owner_phone)===phone;}catch{return false;}}))fail('duplicate_phone_review_required');
 const exists=await env.DB.prepare('SELECT customer_id FROM customer_portal_credentials WHERE customer_id=?').bind(customerId).first();if(input.purpose==='activate'&&exists)fail('already_activated');if(input.purpose==='reset'&&!exists)fail('activation_required');
 const raw=random(),tokenHash=await hash(raw),at=now.toISOString(),expires=new Date(now.getTime()+86400000).toISOString();
 const r=await env.DB.batch([
  env.DB.prepare(`UPDATE customer_portal_links SET consumed_at=?,consume_key='revoked' WHERE customer_id=? AND consumed_at IS NULL AND ${adminGuard}`).bind(at,customerId,...actorArgs(actor)),
  env.DB.prepare(`INSERT INTO customer_portal_links(token_hash,customer_id,access_id,access_version,phone,purpose,created_at,expires_at,actor_id) SELECT ?,a.customer_id,a.id,a.access_version,?,?,?,?,? FROM family_profile_access a JOIN customers c ON c.id=a.customer_id WHERE a.id=? AND a.access_version=? AND a.enabled=1 AND c.archived=0 AND c.owner_phone IS ? AND ${adminGuard}`).bind(tokenHash,phone,input.purpose,at,expires,actor.id,a.id,a.access_version,a.owner_phone,...actorArgs(actor)),
  env.DB.prepare(`INSERT INTO rewards_audit_logs(id,member_id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,m.id,?,?,?,?,?,? FROM rewards_memberships m WHERE m.customer_id=? AND EXISTS(SELECT 1 FROM customer_portal_links WHERE token_hash=?)`).bind(crypto.randomUUID(),'portal_link_'+input.purpose,input.reason.trim(),actor.id,at,'{}',JSON.stringify({purpose:input.purpose,expires_at:expires}),customerId,tokenHash)
 ]);if(!r[1].meta.changes)fail('conflict');
 const origin=new URL(env.TIMELINE_ORIGIN||env.PUBLIC_ORIGIN);if(origin.protocol!=='https:')fail('not_configured');return {status:'created',url:origin.origin+'/activate/'+raw,expires_at:expires,purpose:input.purpose};
}
export async function consumeCustomerPasswordLink(env,request,token,input,now=new Date()){
 if(!portalEnabled(env))return {status:'not_found'};if(request.headers.get('Origin')!==new URL(request.url).origin)return {status:'invalid_origin'};
 if(!opaque.test(token)||!await limit(env,request,'link:'+token,now))return {status:'invalid_or_expired'};
 if(!passwordValid(input?.password)||input.password!==input.confirm_password)return {status:'invalid_password'};
 const at=now.toISOString(),tokenHash=await hash(token),a=await env.DB.prepare('SELECT l.*,c.owner_phone FROM customer_portal_links l JOIN customers c ON c.id=l.customer_id JOIN family_profile_access a ON a.id=l.access_id WHERE l.token_hash=? AND l.consumed_at IS NULL AND l.expires_at>? AND a.enabled=1 AND a.access_version=l.access_version AND c.archived=0').bind(tokenHash,at).first();if(!a)return {status:'invalid_or_expired'};
 try{if(registeredMobile(a.owner_phone)!==a.phone)return {status:'invalid_or_expired'};}catch{return {status:'invalid_or_expired'};}
 const salt=random(),verifier=await hmac(env,'portal-password:'+a.customer_id+':'+await material(input.password,salt)),writeKey=crypto.randomUUID();
 const guard=`EXISTS(SELECT 1 FROM family_profile_access fa JOIN customers c ON c.id=fa.customer_id WHERE fa.id=customer_portal_links.access_id AND fa.access_version=customer_portal_links.access_version AND fa.enabled=1 AND c.archived=0 AND c.owner_phone IS ?)`;
 try{const r=await env.DB.batch([
  env.DB.prepare(`UPDATE customer_portal_links SET consumed_at=?,consume_key=? WHERE token_hash=? AND consumed_at IS NULL AND expires_at>? AND ${guard}`).bind(at,writeKey,tokenHash,at,a.owner_phone),
  env.DB.prepare(`INSERT INTO customer_portal_credentials(customer_id,phone,salt,verifier,updated_at,write_key) SELECT customer_id,phone,?,?,?,? FROM customer_portal_links WHERE token_hash=? AND consume_key=? ON CONFLICT(customer_id) DO UPDATE SET phone=excluded.phone,salt=excluded.salt,verifier=excluded.verifier,updated_at=excluded.updated_at,write_key=excluded.write_key`).bind(salt,verifier,at,writeKey,tokenHash,writeKey),
  env.DB.prepare(`UPDATE family_profile_access SET access_version=access_version+1,phone_fingerprint=? WHERE id=? AND EXISTS(SELECT 1 FROM customer_portal_credentials WHERE customer_id=? AND write_key=?)`).bind(await hmac(env,'family-phone:v1:'+a.owner_phone.replace(/\D/g,'')),a.access_id,a.customer_id,writeKey),
  env.DB.prepare(`UPDATE family_profile_sessions SET revoked_at=? WHERE access_id=? AND EXISTS(SELECT 1 FROM customer_portal_credentials WHERE customer_id=? AND write_key=?)`).bind(at,a.access_id,a.customer_id,writeKey),
  env.DB.prepare(`INSERT INTO rewards_audit_logs(id,member_id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,m.id,'portal_password_set','Customer used one-time staff-issued link',l.actor_id,?,'{}','{}' FROM rewards_memberships m JOIN customer_portal_links l ON l.customer_id=m.customer_id WHERE l.token_hash=? AND l.consume_key=?`).bind(crypto.randomUUID(),at,tokenHash,writeKey)
 ]);return {status:r[0].meta.changes&&r[1].meta.changes?'password_set':'invalid_or_expired'};}catch(e){if(/UNIQUE constraint/.test(e.message))return {status:'account_review_required'};throw e;}
}
export async function loginCustomerPortal(env,request,input,now=new Date()){
 if(!portalEnabled(env))return {status:'not_found'};if(request.headers.get('Origin')!==new URL(request.url).origin)return {status:'invalid_origin'};
 let phone;try{phone=normalizedPhone(input?.phone);}catch{return {status:'invalid_credentials'};}
 if(!await limit(env,request,'phone:'+phone,now))return {status:'rate_limited'};
 if(typeof input.password!=='string'||input.password.length>128)return {status:'invalid_credentials'};
 const a=await env.DB.prepare('SELECT p.*,a.id access_id,a.access_version,a.link_token,c.owner_phone FROM customer_portal_credentials p JOIN customers c ON c.id=p.customer_id JOIN family_profile_access a ON a.customer_id=c.id WHERE p.phone=? AND a.enabled=1 AND c.archived=0').bind(phone).first();
 const derived=await material(input.password,a?.salt||b64(new Uint8Array(32))),valid=a?await crypto.subtle.verify('HMAC',await secret(env),decode(a.verifier),enc.encode('portal-password:'+a.customer_id+':'+derived)):false;
 if(!valid)return {status:'invalid_credentials'};try{if(registeredMobile(a.owner_phone)!==phone)return {status:'invalid_credentials'};}catch{return {status:'invalid_credentials'};}
 return startSession(env,a,input,now);
}
async function startSession(env,a,input,now){
 const raw=random(),at=now.toISOString(),expires=new Date(now.getTime()+86400000).toISOString();
 const result=await env.DB.prepare(`INSERT INTO family_profile_sessions(token_hash,access_id,access_version,created_at,expires_at,remembered) SELECT ?,a.id,a.access_version,?,?,0 FROM family_profile_access a JOIN customers c ON c.id=a.customer_id JOIN customer_portal_credentials p ON p.customer_id=c.id WHERE a.id=? AND a.access_version=? AND a.enabled=1 AND c.archived=0 AND p.write_key=? AND c.owner_phone IS ?`).bind(await hash(raw),at,expires,a.access_id,a.access_version,a.write_key,a.owner_phone).run();if(!result.meta.changes)return {status:'invalid_credentials'};
 return {status:'authenticated',path:'/me?lang='+(input.lang==='en'?'en':'th')+(input.next==='booking'?'&next=booking':''),cookie:`${familyCookie}=${raw}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=86400`};
}
export async function customerPortalSession(env,request){
 if(!portalEnabled(env))return null;const matches=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(familyCookie+'='));if(matches.length!==1)return null;const raw=matches[0].slice(familyCookie.length+1);if(!opaque.test(raw))return null;
 const a=await env.DB.prepare('SELECT a.link_token FROM family_profile_sessions s JOIN family_profile_access a ON a.id=s.access_id WHERE s.token_hash=?').bind(await hash(raw)).first();return a?profileSession(env,request,a.link_token):null;
}

// A forwarded timeline must never become a password reset link.
const signupScope = `${activeLink}
 JOIN family_profile_access a ON a.customer_id=s.customer_id
 JOIN customers c ON c.id=a.customer_id
 WHERE ${activeCondition} AND d.customer_id=s.customer_id AND a.link_token=?
 AND a.enabled=1 AND c.archived=0
 AND NOT EXISTS(SELECT 1 FROM customer_portal_credentials p WHERE p.customer_id=c.id)`;

export async function timelineSignupAccount(env,link,from){
 if(!portalEnabled(env)||!opaque.test(from||''))return null;
 const a=await env.DB.prepare(`SELECT a.id access_id,a.access_version,a.customer_id,a.phone_fingerprint,c.owner_phone ${signupScope}`).bind(from,link).first();
 if(!a?.owner_phone||a.phone_fingerprint!==await hmac(env,'family-phone:v1:'+a.owner_phone.replace(/\D/g,'')))return null;
 try{a.phone=registeredMobile(a.owner_phone);}catch{return null;}
 return a;
}

export async function timelineSignup(env,request,link,from,input,now=new Date()){
 const invalid={status:'invalid_or_expired'};
 const a=await timelineSignupAccount(env,link,from);
 if(!a)return invalid;
 const {step,password,nonce,deadline,proof}=input;
 if(!['verify','password','login'].includes(step))return invalid;
 if(!await limit(env,request,'timeline:'+a.customer_id+':'+step,now))return {status:'rate_limited'};
 // Only short-lived signed proofs leave the server. Commit nothing until full sign-in.
 const message=(id,end,p=null)=>JSON.stringify(['timeline-signup',link,from,a.access_id,a.access_version,a.phone_fingerprint,id,end,p]);
 if(step==='verify'){
  if(typeof input.pin!=='string'||input.pin!==a.phone.slice(-4))return {status:'invalid_pin'};
  const id=random(),end=now.getTime()+600000;
  return {status:'verified',nonce:id,deadline:end,proof:await hmac(env,message(id,end))};
 }
 if(!Number.isSafeInteger(deadline)||deadline<=now.getTime()||!opaque.test(nonce)||!opaque.test(proof)||!passwordValid(password))return invalid;
 const valid=await crypto.subtle.verify('HMAC',await secret(env),decode(proof),enc.encode(message(nonce,deadline,step==='login'?password:null)));
 if(step==='password'){
  if(!valid||password!==input.confirm_password)return invalid;
  return {status:'ready',nonce,deadline,proof:await hmac(env,message(nonce,deadline,password))};
 }
 let phone;
 try{phone=normalizedPhone(input.phone);}catch{return {status:'invalid_credentials'};}
 if(!valid||a.phone!==phone)return {status:'invalid_credentials'};
 const others=(await env.DB.prepare('SELECT owner_phone FROM customers WHERE archived=0 AND id!=?').bind(a.customer_id).all()).results;
 if(others.some(c=>{try{return registeredMobile(c.owner_phone)===phone;}catch{return false;}}))return {status:'account_review_required'};
 const salt=random(),verifier=await hmac(env,'portal-password:'+a.customer_id+':'+await material(password,salt));
 const key=crypto.randomUUID(),at=now.toISOString();
 const written='EXISTS(SELECT 1 FROM customer_portal_credentials WHERE customer_id=? AND write_key=?)';
 const [insert]=await env.DB.batch([
  env.DB.prepare(`INSERT INTO customer_portal_credentials(customer_id,phone,salt,verifier,updated_at,write_key)
   SELECT c.id,?,?,?,?,? ${signupScope} AND a.access_version=? AND c.owner_phone IS ? ON CONFLICT DO NOTHING`)
   .bind(phone,salt,verifier,at,key,from,link,a.access_version,a.owner_phone),
  env.DB.prepare(`UPDATE family_profile_access SET access_version=access_version+1 WHERE id=? AND ${written}`).bind(a.access_id,a.customer_id,key),
  env.DB.prepare(`UPDATE family_profile_sessions SET revoked_at=? WHERE access_id=? AND ${written}`).bind(at,a.access_id,a.customer_id,key)
 ]);
 if(!insert.meta.changes)return invalid;
 return startSession(env,{...a,access_version:a.access_version+1,write_key:key},{lang:input.lang},now);
}
