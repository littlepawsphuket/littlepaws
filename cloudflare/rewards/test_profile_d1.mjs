import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
process.env.PROFILE_D1_ONLY='1';process.env.PROVISION_D1_ONLY='1';
const {provisionFixture,provisionTests}=await import('./test_profile_provision.mjs');
const {profileRouteFixture,profileRouteTests}=await import('./test_profile_routes.mjs');
const {profileAuthFixtureSql,profileAuthTests}=await import('./test_profile_auth.mjs');
const {Miniflare,convertV4MiniflareOptions}=await import(process.env.REWARDS_MINIFLARE_MODULE||'miniflare');
const script=`export default {async fetch(){const input=new TextEncoder().encode('1234'),key=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:new Uint8Array(16)},key,256);const h=await crypto.subtle.importKey('raw',new TextEncoder().encode('synthetic-profile-test-secret-only'),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);const signature=await crypto.subtle.sign('HMAC',h,bits);return Response.json({length:bits.byteLength,verified:await crypto.subtle.verify('HMAC',h,signature,bits)});}}`;
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'family-profile-local-test',modules:true,script,compatibilityDate:'2026-11-17',d1Databases:['AUTH','ROUTES','PROVISION']}]}));
const split=sql=>JSON.parse(execFileSync('python3',['-c',"import sqlite3,json,sys; out=[]; buf='';\nfor ch in sys.stdin.read():\n buf+=ch\n if ch==';' and sqlite3.complete_statement(buf): out.append(buf); buf=''\nassert not buf.strip(); print(json.dumps(out))"],{input:sql,encoding:'utf8'}));
try{
 assert.deepEqual(await (await mf.dispatchFetch('https://profile.test')).json(),{length:32,verified:true});
 const migrations=await Promise.all(['001_foundation.sql','002_membership_periods.sql','003_service_earning.sql','004_family_profile_access.sql'].map(n=>readFile(new URL('./migrations/'+n,import.meta.url),'utf8')));
 for(const [binding,fixture,test] of [['AUTH',profileAuthFixtureSql,profileAuthTests],['ROUTES',profileRouteFixture,profileRouteTests],['PROVISION',provisionFixture,provisionTests]]){const db=await mf.getD1Database(binding);for(const sql of [fixture,...migrations])for(const statement of split(sql))await db.prepare(statement).run();await test(db);}
 console.log('My Family Profile passed local D1 + native workerd crypto: auth, concurrency/rate limits, safe sections/cards, read-only refresh and revocation. No remote changes.');
}finally{await mf.dispose();}
