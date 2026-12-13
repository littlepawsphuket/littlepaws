import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {fixtureSql,sqliteAdapter} from './test_rewards.mjs';
import {enrollMember} from './repository.mjs';
import {configureProfileAccess,loginProfile,profileSession,logoutProfile,familyCookie,defaultProfileSections} from './profile_auth.mjs';
export const profileAuthFixtureSql=fixtureSql+"ALTER TABLE customers ADD COLUMN owner_phone TEXT;UPDATE customers SET owner_phone=CASE id WHEN 1 THEN '0800001234' ELSE '0800005678' END;";
const sql=new DatabaseSync(':memory:');sql.exec(profileAuthFixtureSql);for(const n of ['001_foundation.sql','002_membership_periods.sql','004_family_profile_access.sql'])sql.exec(await readFile(new URL('./migrations/'+n,import.meta.url),'utf8'));
const actor={id:1,email:'admin@example.test',is_admin:1},now=new Date('2026-11-28T03:00:00.000Z');
export async function profileAuthTests(db){
 const env={DB:db,REWARDS_PREVIEW:'1',REWARDS_ENVIRONMENT:'development',REWARDS_PORTAL_PREVIEW:'1',FAMILY_PROFILE_SECRET:'synthetic-family-profile-secret-for-tests-only'};
 for(const id of [1,2])await enrollMember(db,id,actor,now);
 let a=await configureProfileAccess(env,1,{action:'create',reason:'Synthetic access'},actor,now),b=await configureProfileAccess(env,2,{action:'create',reason:'Synthetic access'},actor,now);
 const request=(link,headers={})=>new Request('https://family.test/family/'+link+'/session',{method:'POST',headers:{Origin:'https://family.test','CF-Connecting-IP':'192.0.2.1',...headers}});
 assert.equal(a.enabled,false);assert.equal((await loginProfile(env,request(a.link_token),a.link_token,{pin:'1234'},now)).status,'invalid_credentials');
 a=await configureProfileAccess(env,1,{action:'enable',version:a.version,reason:'Synthetic enable'},actor,now);b=await configureProfileAccess(env,2,{action:'enable',version:b.version,reason:'Synthetic enable'},actor,now);
 const stored=await db.prepare('SELECT * FROM family_profile_access WHERE customer_id=1').first();assert.notEqual(stored.pin_digest,'1234');assert(!JSON.stringify(stored).includes('0800001234'));
 const valid=await loginProfile(env,request(a.link_token),a.link_token,{pin:'1234'},now);assert.equal(valid.status,'authenticated');assert(valid.cookie.includes('Secure; HttpOnly; SameSite=Strict'));const cookie=valid.cookie.split(';')[0];
 const get=(link,c=cookie)=>new Request('https://family.test/family/'+link,{headers:{Cookie:c}});
 assert.equal((await profileSession(env,get(a.link_token),a.link_token,now)).customer_id,1);assert.equal(await profileSession(env,get(b.link_token),b.link_token,now),null);
 assert.equal(await profileSession(env,get(a.link_token,''),a.link_token,now),null);assert.equal(await profileSession(env,get(a.link_token),a.link_token,new Date(now.getTime()+86400000)),null);
 assert.equal((await loginProfile(env,request(a.link_token,{Origin:'https://evil.test'}),a.link_token,{pin:'1234'},now)).status,'invalid_origin');
 assert.equal((await loginProfile(env,request('a'.repeat(43)),'a'.repeat(43),{pin:'1234'},now)).status,'invalid_credentials'); // Timeline token is not a family credential.
 const counts=await db.prepare('SELECT COUNT(*) n FROM rewards_stamp_transactions').first();await profileSession(env,get(a.link_token),a.link_token,now);assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_stamp_transactions').first()).n,counts.n);
 const visibility=await configureProfileAccess(env,1,{action:'visibility',version:a.version,config_revision:1,sections:{...defaultProfileSections,health:false,wallet:false},reason:'Synthetic privacy'},actor,now);
 assert.equal((await profileSession(env,get(a.link_token),a.link_token,now)).settings.wallet,false);
 await logoutProfile(env,new Request('https://family.test/family/'+a.link_token+'/session',{method:'POST',headers:{Origin:'https://family.test',Cookie:cookie}}),a.link_token,now);assert.equal(await profileSession(env,get(a.link_token),a.link_token,now),null);
 // A new window isolates rate-limit assertions from the successful test logins.
 const later=new Date(now.getTime()+16*60000);const wrong=await Promise.all(Array.from({length:6},()=>loginProfile(env,request(b.link_token),b.link_token,{pin:'0000'},later)));assert.equal(wrong.filter(r=>r.status==='rate_limited').length,1);
 const freshTime=new Date(later.getTime()+16*60000),remember=await loginProfile(env,request(b.link_token),b.link_token,{pin:'5678',remember:true},freshTime);assert.equal(remember.status,'authenticated');const rememberCookie=remember.cookie.split(';')[0];
 assert(await profileSession(env,get(b.link_token,rememberCookie),b.link_token,new Date(freshTime.getTime()+29*86400000)));assert.equal(await profileSession(env,get(b.link_token,rememberCookie),b.link_token,new Date(freshTime.getTime()+30*86400000)),null);
 b=await configureProfileAccess(env,2,{action:'revoke',version:b.version,reason:'Synthetic revoke'},actor,freshTime);assert.equal(await profileSession(env,get(b.link_token,rememberCookie),b.link_token,freshTime),null);
 const session=await loginProfile(env,request(b.link_token),b.link_token,{pin:'5678'},freshTime);await db.prepare("UPDATE customers SET owner_phone='0800009999' WHERE id=2").run();assert.equal(await profileSession(env,get(b.link_token,session.cookie.split(';')[0]),b.link_token,freshTime),null);
 assert.equal((await loginProfile(env,request(b.link_token),b.link_token,{pin:'5678'},freshTime)).status,'invalid_credentials');
 const oldLink=b.link_token;b=await configureProfileAccess(env,2,{action:'reset',version:b.version,reason:'Synthetic phone reset'},actor,freshTime);assert.notEqual(oldLink,b.link_token);assert.equal((await loginProfile(env,request(b.link_token),b.link_token,{pin:'9999'},freshTime)).status,'authenticated');
 b=await configureProfileAccess(env,2,{action:'disable',version:b.version,reason:'Synthetic disable'},actor,freshTime);assert.equal(b.enabled,false);
 assert.equal(await profileSession({...env,REWARDS_ENVIRONMENT:'production'},get(a.link_token),a.link_token,now),null);
 await assert.rejects(()=>configureProfileAccess(env,1,{action:'disable',version:a.version,reason:'Unauthorized'},{id:2,email:'staff@example.test'},now),/forbidden/);
 assert.equal((await db.prepare('SELECT COUNT(*) n FROM transactions').first()).n,1);
}
await profileAuthTests(sqliteAdapter(sql));console.log('My Family Profile authentication passed: phone suffix + independent link, protected verifier, fresh-admin changes, atomic rate limits, secure fixed-expiry sessions, logout/revoke/disable, cross-account denial, phone-change reset and no business writes on reads.');
