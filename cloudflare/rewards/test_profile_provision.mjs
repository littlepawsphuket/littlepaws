import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {fixtureSql,sqliteAdapter} from './test_rewards.mjs';
import {newCustomerRewards} from './hooks.mjs';
import {ensureCustomerProfile,fullProfileSections,configureProfileAccess,loginProfile,profileSession} from './profile_auth.mjs';
export const provisionFixture=fixtureSql+"ALTER TABLE customers ADD COLUMN owner_phone TEXT;UPDATE customers SET owner_phone=CASE id WHEN 1 THEN '0800001234' ELSE '0800005678' END;";
export async function provisionTests(db){
 const env={DB:db,REWARDS_PREVIEW:'1',REWARDS_ENVIRONMENT:'development',REWARDS_WRITES:'1',REWARDS_SERVICE_WRITES:'1',REWARDS_PORTAL_PREVIEW:'1',REWARDS_AUTOMATION_ACTOR_ID:'1',FAMILY_PROFILE_SECRET:'synthetic-profile-provision-secret-not-for-real-use'},actor={id:1,email:'admin@example.test',is_admin:1};
 assert.equal((await newCustomerRewards(env,1,actor)).status,'ready');
 let a=await db.prepare('SELECT * FROM family_profile_access WHERE customer_id=1').first();assert.equal(a.enabled,1);assert.deepEqual(JSON.parse(a.settings),fullProfileSections);
 const request=link=>new Request('https://family.test/family/'+link+'/session',{method:'POST',headers:{Origin:'https://family.test'}});
 const first=await loginProfile(env,request(a.link_token),a.link_token,{pin:'1234'});assert.equal(first.status,'authenticated');
 const count=(await db.prepare('SELECT COUNT(*) n FROM rewards_audit_logs').first()).n;await newCustomerRewards(env,1,actor);assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_audit_logs').first()).n,count);
 await configureProfileAccess(env,1,{action:'disable',version:a.access_version,reason:'Owner pause'},actor);
 await db.prepare("UPDATE customers SET owner_phone='0800009999' WHERE id=1").run();await newCustomerRewards(env,1,actor);
 let changed=await db.prepare('SELECT * FROM family_profile_access WHERE customer_id=1').first();assert.equal(changed.link_token,a.link_token);assert.equal(changed.enabled,0);assert(changed.access_version>a.access_version);
 await ensureCustomerProfile(env,1,actor,{openExisting:true});assert.equal((await loginProfile(env,request(a.link_token),a.link_token,{pin:'9999'})).status,'authenticated');
 assert.equal(await profileSession(env,new Request('https://family.test/family/'+a.link_token,{headers:{Cookie:first.cookie.split(';')[0]}}),a.link_token),null);
 const beforeMissing=await loginProfile(env,request(a.link_token),a.link_token,{pin:'9999'});await db.prepare("UPDATE customers SET owner_phone='' WHERE id=1").run();await newCustomerRewards(env,1,actor);await db.prepare("UPDATE customers SET owner_phone='0800009999' WHERE id=1").run();await newCustomerRewards(env,1,actor);assert.equal(await profileSession(env,new Request('https://family.test/family/'+a.link_token,{headers:{Cookie:beforeMissing.cookie.split(';')[0]}}),a.link_token),null);
 await db.prepare("UPDATE customers SET owner_phone='' WHERE id=2").run();assert.equal((await newCustomerRewards(env,2,actor)).status,'phone_required');const missing=await db.prepare('SELECT * FROM family_profile_access WHERE customer_id=2').first();assert.equal(missing.enabled,1);assert.equal((await loginProfile(env,request(missing.link_token),missing.link_token,{pin:'0000'})).status,'invalid_credentials');
 assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_stamp_transactions').first()).n,0);assert.equal((await db.prepare('SELECT COUNT(*) n FROM transactions').first()).n,1);
 await assert.rejects(()=>ensureCustomerProfile(env,1,{id:2,email:'staff@example.test'},{openExisting:true}),/forbidden/);
}
if(process.env.PROVISION_D1_ONLY!=='1'){const sql=new DatabaseSync(':memory:');sql.exec(provisionFixture);for(const f of ['001_foundation.sql','002_membership_periods.sql','003_service_earning.sql','004_family_profile_access.sql'])sql.exec(await readFile(new URL('./migrations/'+f,import.meta.url),'utf8'));await provisionTests(sqliteAdapter(sql));sql.close();console.log('Automatic profile provisioning passed: enabled/full safe sections, replay, stable URL after phone update, revoked old sessions, missing phone exception, admin-only and no money/stamp changes.');}
