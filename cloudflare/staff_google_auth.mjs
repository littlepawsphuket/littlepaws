import {createRemoteJWKSet,jwtVerify} from 'jose';
const enc=new TextEncoder(),opaque=/^[a-f0-9]{64}$/,cookieName='__Host-lp_staff',challengeName='__Host-lp_staff_challenge';
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
export async function authHash(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value))),x=>x.toString(16).padStart(2,'0')).join('');}
function cookie(request,name){const values=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='));return values.length===1?values[0].slice(name.length+1):'';}
const setCookie=(name,value,maxAge)=>`${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
export function googleEnabled(env,request){return env.STAFF_GOOGLE_LOGIN==='1'&&/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(env.STAFF_GOOGLE_CLIENT_ID||'')&&/^https:\/\/[a-z0-9.-]+$/.test(env.STAFF_LOGIN_ORIGIN||'')&&new URL(request.url).origin===env.STAFF_LOGIN_ORIGIN;}
let keys;
export async function verifyGoogleCredential(token,clientId,nonce,keySet){
 if(typeof token!=='string'||token.length>16384||!nonce)return null;
 try{keys??=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'),{timeoutDuration:5000});const {payload:p}=await jwtVerify(token,keySet||keys,{algorithms:['RS256'],issuer:['accounts.google.com','https://accounts.google.com'],audience:clientId,requiredClaims:['exp','iat','sub','email','email_verified','nonce'],maxTokenAge:'10m',clockTolerance:30});
 if(p.nonce!==nonce||p.email_verified!==true||typeof p.sub!=='string'||!p.sub||p.sub.length>255||typeof p.email!=='string'||p.email.length>254)return null;
 const email=p.email.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return null;
 return {sub:p.sub,email,authoritative:email.endsWith('@gmail.com')||(typeof p.hd==='string'&&!!p.hd)};}catch{return null;}}
export async function googleSession(env,request,now=new Date()){
 if(!googleEnabled(env,request))return null;const raw=cookie(request,cookieName);if(!opaque.test(raw))return null;
 const u=await env.DB.prepare(`SELECT u.id,u.display_name,u.is_admin,u.session_version,a.email,g.email google_email,g.care_only FROM staff_google_sessions s JOIN app_users u ON u.id=s.user_id JOIN staff_google_identities i ON i.user_id=u.id AND i.subject=s.subject JOIN staff_google_allowlist g ON g.user_id=u.id AND g.enabled=1 AND g.email=i.email JOIN staff_access_identities a ON a.user_id=u.id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND s.session_version=u.session_version AND u.active=1`).bind(await authHash(raw),now.toISOString()).first();return u?{...u,needs_password:0,auth_method:'google',care_only:!u.is_admin&&!!u.care_only}:null;
}
async function rate(env,request,now){const window=Math.floor(now.getTime()/60000),bucket=await authHash('staff-google:'+ (request.headers.get('CF-Connecting-IP')||'unknown'));const r=await env.DB.prepare('INSERT INTO staff_google_attempts(bucket_key,window,attempts) VALUES(?,?,1) ON CONFLICT(bucket_key,window) DO UPDATE SET attempts=attempts+1 RETURNING attempts').bind(bucket,window).first();return r.attempts<=20;}
export async function createGoogleChallenge(env,request,now=new Date()){
 if(!googleEnabled(env,request)||!await rate(env,request,now))return null;const raw=random(),nonce=random();await env.DB.batch([env.DB.prepare('DELETE FROM staff_google_sessions WHERE expires_at<?').bind(new Date(now.getTime()-86400000).toISOString()),env.DB.prepare('DELETE FROM staff_google_challenges WHERE expires_at<?').bind(now.toISOString()),env.DB.prepare('DELETE FROM staff_google_attempts WHERE window<?').bind(Math.floor(now.getTime()/60000)-30),env.DB.prepare('INSERT INTO staff_google_challenges(token_hash,nonce,expires_at) VALUES(?,?,?)').bind(await authHash(raw),nonce,new Date(now.getTime()+600000).toISOString())]);return {nonce,cookie:setCookie(challengeName,raw,600)};
}
export async function finishGoogleLogin(env,request,input,now=new Date(),keySet){
 if(!googleEnabled(env,request))return {status:'not_configured'};if(request.headers.get('Origin')!==env.STAFF_LOGIN_ORIGIN)return {status:'invalid_origin'};if(!await rate(env,request,now))return {status:'rate_limited'};
 const raw=cookie(request,challengeName);if(!opaque.test(raw))return {status:'login_expired'};const hash=await authHash(raw),at=now.toISOString(),challenge=await env.DB.prepare('SELECT nonce FROM staff_google_challenges WHERE token_hash=? AND consumed_at IS NULL AND expires_at>?').bind(hash,at).first();if(!challenge)return {status:'login_expired'};
 const google=await verifyGoogleCredential(input?.credential,env.STAFF_GOOGLE_CLIENT_ID,challenge.nonce,keySet);if(!google)return {status:'invalid_identity'};
 const user=await env.DB.prepare(`SELECT u.id,u.session_version,g.care_only,i.subject FROM staff_google_allowlist g JOIN staff_access_identities a ON a.user_id=g.user_id JOIN app_users u ON u.id=g.user_id LEFT JOIN staff_google_identities i ON i.user_id=u.id WHERE g.email=? AND g.enabled=1 AND u.active=1`).bind(google.email).first();if(!user||user.subject&&user.subject!==google.sub||!google.authoritative&&!user.subject)return {status:'not_allowed'};
 const token=random(),sessionHash=await authHash(token),claim=crypto.randomUUID(),expiry=new Date(now.getTime()+12*3600000).toISOString();
 try{await env.DB.batch([
 env.DB.prepare('UPDATE staff_google_challenges SET consumed_at=?,claim_key=? WHERE token_hash=? AND consumed_at IS NULL AND expires_at>?').bind(at,claim,hash,at),
 env.DB.prepare(`INSERT INTO staff_google_identities(user_id,subject,email,linked_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM staff_google_challenges WHERE token_hash=? AND claim_key=?) ON CONFLICT(user_id) DO NOTHING`).bind(user.id,google.sub,google.email,at,hash,claim),
 env.DB.prepare(`INSERT INTO staff_google_sessions(token_hash,user_id,subject,session_version,created_at,expires_at) SELECT ?,u.id,i.subject,u.session_version,?,? FROM app_users u JOIN staff_google_identities i ON i.user_id=u.id JOIN staff_google_allowlist g ON g.user_id=u.id JOIN staff_access_identities a ON a.user_id=u.id WHERE u.id=? AND u.active=1 AND u.session_version=? AND g.enabled=1 AND g.email=? AND i.email=g.email AND i.subject=? AND EXISTS(SELECT 1 FROM staff_google_challenges WHERE token_hash=? AND claim_key=?)`).bind(sessionHash,at,expiry,user.id,user.session_version,google.email,google.sub,hash,claim),
 env.DB.prepare(`INSERT INTO staff_google_audit(id,actor_id,subject_id,action,recorded_at) SELECT ?,?,?, 'google_login',? WHERE EXISTS(SELECT 1 FROM staff_google_sessions WHERE token_hash=?)`).bind(claim,user.id,user.id,at,sessionHash)]);
 }catch{return {status:'not_allowed'};}
 if(!await env.DB.prepare('SELECT 1 FROM staff_google_sessions WHERE token_hash=?').bind(sessionHash).first())return {status:'login_expired'};
 return {status:'signed_in',cookie:setCookie(cookieName,token,43200),clearChallenge:setCookie(challengeName,'',0)};
}
export async function logoutGoogle(env,request,now=new Date()){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return null;const token=cookie(request,cookieName);if(opaque.test(token))await env.DB.prepare('UPDATE staff_google_sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL').bind(now.toISOString(),await authHash(token)).run();return setCookie(cookieName,'',0);
}
export function isGoogleCookie(request){return opaque.test(cookie(request,cookieName));}
