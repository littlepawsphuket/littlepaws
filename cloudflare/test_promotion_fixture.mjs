import {readFile} from 'node:fs/promises';
import {journalFixture} from './test_journal_fixture.mjs';
import staff from './staff.mjs';
import timeline from './timeline.mjs';

export async function fixture(){
 const {sql,db}=await journalFixture();
 for(const file of ['staff_access','promotions','promotions'])sql.exec(await readFile(new URL(file+'.sql',import.meta.url),'utf8'));
 sql.exec(`ALTER TABLE app_users ADD active DEFAULT 1;
 ALTER TABLE app_users ADD is_admin DEFAULT 1;
 ALTER TABLE app_users ADD display_name DEFAULT 'Demo';
 ALTER TABLE app_users ADD needs_password DEFAULT 0;
 ALTER TABLE app_users ADD session_version DEFAULT 1;
 INSERT INTO app_users(id) VALUES(1);
 INSERT INTO staff_access_identities VALUES('admin@example.test',1);
 CREATE TABLE shop_holidays(id,name,starts_on,ends_on);
 CREATE TABLE stay_passes(customer_id,status,purchase_at,expires_at);
 UPDATE stays SET actual_checkout_at=datetime('now') WHERE id=2;
 INSERT INTO care_events SELECT id+100,2,1,1,kind,activity_label,recorded_at,note FROM care_events WHERE stay_id=1 AND dog_id=1 AND customer_visible=1;`);
 const map=new Map();
 const env={ACCESS_AUDIENCE:'test',DB:db,MEDIA:{
  async get(k,{range}={}){const bytes=map.get(k);return bytes?{size:bytes.length,body:range?bytes.slice(range.offset,range.offset+range.length):bytes}:null},
  async head(k){return this.get(k)},async put(k,v){map.set(k,v)},async delete(keys){keys.forEach(k=>map.delete(k))}
 },PUBLIC_SITE_ASSETS:{async fetch(req){
  const name=new URL(req.url).pathname.split('/').pop();
  return new Response(await readFile(new URL('../public-site/demo-timeline/v1/'+name,import.meta.url)),{headers:{'Content-Type':name.endsWith('mp4')?'video/mp4':'image/webp'}});
 }}};
 const ctx={access:{aud:'test',getIdentity:async()=>({email:'admin@example.test'})}};
 function call(req){return new URL(req.url).hostname==='staff.example.test'?staff.fetch(req,env,ctx):timeline.fetch(req,env)}
 return {sql,db,env,map,call};
}
