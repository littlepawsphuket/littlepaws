import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {fixtureSql,sqliteAdapter} from './test_rewards.mjs';
import {enrollMember} from './repository.mjs';
import {configureProfileAccess,defaultProfileSections,profileResourceKey} from './profile_auth.mjs';
import {familyProfileRoute} from './profile_routes.mjs';
import {familyProfileSection} from './profile_data.mjs';
import {familyPage} from './profile_page.mjs';
export const profileRouteFixture=fixtureSql+`ALTER TABLE customers ADD COLUMN owner_phone TEXT;
 UPDATE customers SET owner_phone=CASE id WHEN 1 THEN '0800001234' ELSE '0800005678' END;
 CREATE TABLE dog_photos(dog_id INTEGER PRIMARY KEY,object_key TEXT);
 UPDATE dogs SET profile='{"breed":"Corgi","medical_history":"PRIVATE MEDICAL","required_care":"PRIVATE CARE","vaccinated":"yes","birth_date":"2020-01-01"}' WHERE id=1;`;
export async function profileRouteTests(db){
 const env={DB:db,REWARDS_PREVIEW:'1',REWARDS_ENVIRONMENT:'development',REWARDS_PORTAL_PREVIEW:'1',FAMILY_PROFILE_SECRET:'synthetic-family-profile-route-secret-only'},actor={id:1,email:'admin@example.test',is_admin:1};
 for(const id of [1,2])await enrollMember(db,id,actor);
 let access=await configureProfileAccess(env,1,{action:'create',reason:'Route fixture'},actor);
 access=await configureProfileAccess(env,1,{action:'enable',version:access.version,reason:'Route enable'},actor);
 const path='/family/'+access.link_token,url='https://family.test'+path;
 const request=(suffix='',options={})=>new Request(url+suffix,options),read=async(suffix,cookie)=>familyProfileRoute(request(suffix,{headers:cookie?{Cookie:cookie}:{}}),env);
 assert.equal((await read('/data')).status,401);
 assert.equal((await read('')).status,200);
 const login=await familyProfileRoute(request('/session',{method:'POST',headers:{Origin:'https://family.test','Content-Type':'application/json'},body:JSON.stringify({pin:'1234'})}),env);assert.equal(login.status,200);const cookie=login.headers.get('Set-Cookie').split(';')[0];
 const overview=await (await read('/data',cookie)).json();assert.equal(overview.membership.name,'Synthetic family <script>');assert(!JSON.stringify(overview).includes('customer_id'));assert(!JSON.stringify(overview).includes('spending_cents'));
 const pets=await (await read('/data?section=pets',cookie)).json();assert.equal(pets.pets[0].name,'Synthetic dog');const text=JSON.stringify(pets);for(const forbidden of ['Other family','PRIVATE','vaccinated','customer_id','dog_id','object_key'])assert(!text.includes(forbidden),forbidden);
 const wallet=await read('/data?section=wallet',cookie);assert.equal(wallet.status,200);
 const card=await (await read('/card-data?kind=membership',cookie)).json();assert.equal(card.show_spending,false);assert(!JSON.stringify(card).includes('spending_cents'));assert(!JSON.stringify(card).includes('remaining_cents'));assert.deepEqual(card.pets,[{name:'Synthetic dog'}]);
 let versionReads=0;const changingDb={...db,prepare(query){if(query==='SELECT revision FROM rewards_memberships WHERE customer_id=?'){let args=[];return {bind(...v){args=v;return this;},async first(){const row=await db.prepare(query).bind(...args).first();return {revision:row.revision+(++versionReads===2?1:0)};}};}return db.prepare(query);}};assert.equal((await familyProfileRoute(request('/card-data?kind=membership',{headers:{Cookie:cookie}}),{...env,DB:changingDb})).status,409);
 assert.equal((await read('/data?customer_id=2&section=pets',cookie)).status,200); // Customer input is ignored, ownership stays session-bound.
 const context={customer_id:1,access_id:(await db.prepare('SELECT id FROM family_profile_access WHERE customer_id=1').first()).id,settings:defaultProfileSections};
 const otherPhoto=await profileResourceKey(env,context,'pet',2);assert.equal((await read('/pets/'+otherPhoto+'.jpg',cookie)).status,404);
 assert.equal((await familyProfileRoute(request('/data',{method:'POST',headers:{Origin:'https://family.test','Content-Type':'application/json'},body:'{}'}),env)).status,405);
 assert.equal((await familyProfileRoute(request('/session',{method:'POST',headers:{Origin:'https://evil.test','Content-Type':'application/json'},body:'{}'}),env)).status,403);
 assert.equal((await familyProfileRoute(request('/session',{method:'POST',headers:{Origin:'https://family.test','Content-Type':'application/json'},body:JSON.stringify({pin:'1234',large:'x'.repeat(1100)})}),env)).status,400);
 await configureProfileAccess(env,1,{action:'visibility',version:access.version,config_revision:access.config_revision,sections:{...defaultProfileSections,pets:false,wallet:false},reason:'Hidden on server'},actor);
 assert.deepEqual(await (await read('/data?section=pets',cookie)).json(),{status:'hidden'});assert.equal((await read('/card-data?kind=stamps',cookie)).status,404);assert.deepEqual((await (await read('/card-data?kind=membership',cookie)).json()).pets,[]);
 const before=await db.prepare('SELECT (SELECT COUNT(*) FROM transactions) cash,(SELECT COUNT(*) FROM rewards_operations) ops,(SELECT COUNT(*) FROM rewards_stamp_transactions) stamps').first();
 await read('/data',cookie);await read('/data?section=wallet',cookie);await read('',cookie);
 assert.deepEqual(await db.prepare('SELECT (SELECT COUNT(*) FROM transactions) cash,(SELECT COUNT(*) FROM rewards_operations) ops,(SELECT COUNT(*) FROM rewards_stamp_transactions) stamps').first(),before);
 await configureProfileAccess(env,1,{action:'revoke',version:access.version,reason:'Revoke now'},actor);assert.equal((await read('/data',cookie)).status,401);
 assert.equal((await familyProfileRoute(request(''),{...env,REWARDS_ENVIRONMENT:'production'})).status,404);
 for(const authenticated of [true,false]){const response=familyPage({path,authenticated}),html=await response.text();assert(response.headers.get('Content-Security-Policy').includes("frame-ancestors 'none'"));const script=html.match(/<script nonce="[^"]+">([\s\S]*?)<\/script>/)[1];new Function(script);assert(html.includes('noindex,nofollow'));}
 const hiddenDb={prepare(){throw Error('Hidden section must not read database');}};assert.deepEqual(await familyProfileSection({...env,DB:hiddenDb},{settings:{}},'pets'),{status:'hidden'});
}
if(!process.env.PROFILE_D1_ONLY){const sql=new DatabaseSync(':memory:');sql.exec(profileRouteFixture);for(const n of ['001_foundation.sql','002_membership_periods.sql','004_family_profile_access.sql'])sql.exec(await readFile(new URL('./migrations/'+n,import.meta.url),'utf8'));await profileRouteTests(sqliteAdapter(sql));console.log('Family Profile route/privacy tests passed: authenticated ownership, hidden fields omitted, card spending omitted, cross-family photos denied, read-only refresh, immediate revocation, production gate and browser script syntax.');}
