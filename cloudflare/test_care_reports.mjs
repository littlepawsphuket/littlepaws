// node test_care_reports.mjs path/to/empty-schema.sql (same fixture as test_daily_care)
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import worker from './timeline.mjs';
import {staffTimeline} from './care_staff.mjs';
import {staySummary} from './stay_summary.mjs';
import {cloudSnapshot} from './cloud_backup.mjs';
import {familyPath,stayFamilySql} from './family_timeline.mjs';
import {reportEditor,checkinPreferences,saveCareSummary} from './staff_care_reports.mjs';
import {careReportCard} from './care_report_card.mjs';

const sql=new DatabaseSync(':memory:');
sql.exec(await readFile(process.argv[2],'utf8'));
const viewsMigration=await readFile(new URL('./care_family_views.sql',import.meta.url),'utf8');
sql.exec(viewsMigration);sql.exec(viewsMigration);
const migration=await readFile(new URL('./care_reports.sql',import.meta.url),'utf8');
sql.exec(migration);
sql.exec(migration);
const db={
 prepare(q){
  const stmt=sql.prepare(q);
  let args=[];
  return {bind(...a){args=a;return this},
   async first(){return stmt.get(...args)||null},
   async all(){return {results:stmt.all(...args)}},
   async run(){return stmt.columns().length?this.all():{meta:stmt.run(...args)}}};
 },
 async batch(all){return Promise.all(all.map(s=>s.run()))}
};
const actor={id:991001,email:'reports@example.test'},origin='https://example.test';
const token='a'.repeat(43),other='b'.repeat(43);
const day='2025-11-13',pet=991001,second=991002;
sql.exec(`INSERT INTO app_users(id,username,display_name,password_hash,is_admin,active,needs_password)
 VALUES(991001,'report-test','Staff','test',0,1,0);
 INSERT INTO staff_access_identities(email,user_id) VALUES('reports@example.test',991001);
 INSERT INTO customers(id,name,owner_phone) VALUES(991001,'Synthetic','0800000000'),(991002,'Other','0800000001');
 INSERT INTO dogs(id,customer_id,name,size,profile,note)
 VALUES(991001,991001,'One','small','{}','PRIVATE_PROFILE'),(991002,991001,'Two','small','{}','');
 INSERT INTO stays(id,customer_id,checkin,checkout,status,actual_checkin_at,stay_number)
 VALUES(991001,991001,'2025-11-12','2025-11-14','checked_in','2025-11-11T22:00:00Z','SYN-REPORT');
 INSERT INTO stay_dogs(stay_id,dog_id,nightly_rate_cents) VALUES(991001,991001,40000),(991001,991002,40000);
 INSERT INTO care_share_links(stay_id,dog_id,token) VALUES(991001,991001,'${token}'),(991001,991002,'${other}');
 INSERT INTO care_events(id,stay_id,dog_id,kind,recorded_at,note,customer_visible)
 VALUES(991001,991001,991001,'food','2025-11-12T07:30:00','Breakfast',1),
 (991002,991001,991001,'food','2025-11-12T08:00:00','PRIVATE_MEAL',0),
 (991003,991001,991002,'food','2025-11-12T08:00:00','Sibling',1),
 (991004,991001,991001,'food','2025-11-13T08:00:00','Tomorrow',1),
 (991005,991001,991001,'custom','2025-11-12T10:00:00','Walk',1);
 INSERT INTO care_photos(id,event_id,object_key)
 SELECT id,id,'care/'||id||'.jpg' FROM care_events WHERE id BETWEEN 991001 AND 991004;`);
sql.exec(`UPDATE stays SET status='completed',actual_checkout_at='2025-11-13T04:00:00Z' WHERE id=991001;
 INSERT OR REPLACE INTO system_settings(key,value) VALUES('care_link_hours','0');`);
const get=view=>reportEditor(db,pet,pet,actor,view,'en',origin);
const save=(data,a=actor)=>saveCareSummary(db,pet,pet,a,data,data.action==='save-preferences'?'pet-preferences':'going-home');
const path='/updates/'+token;
const family=await familyPath(sql.prepare(stayFamilySql).all(pet));
let pdf;
const env={DB:db,PUBLIC_ORIGIN:origin,BROWSER:{async quickAction(action,{html}){
 assert.equal(action,'pdf');pdf=html;return new Response('pdf',{headers:{'content-type':'application/pdf'}});
}}};
async function page(p=path,status=200){
 const res=await worker.fetch(new Request(origin+p),env);
 const html=await res.text();assert.equal(res.status,status,html.slice(0,120));
 assert.deepEqual(html.match(/.{0,50}(?:PRIVATE_|STAFF_ONLY|DRAFT_ONLY).{0,50}/g),null);
 return html;
}
const pref={action:'save-preferences',revision:0,fields:{sleep:'STAFF_ONLY',requests:'STAFF_ONLY',extra:'ignored'}};
assert.equal((await save(pref)).status,'saved');
assert.equal((await save(pref)).status,'conflict');
assert.equal((await get('pet-preferences')).fields.sleep,'STAFF_ONLY');
assert.equal((await get('pet-preferences')).fields.extra,undefined);
assert.equal((await checkinPreferences(db,pet,actor)).length,1);
assert.deepEqual(await checkinPreferences(db,second,actor),[]);
assert.equal((await get('2025-11-12')).status,'invalid');
const first=await get('going-home');
assert.equal(first.start,'2025-11-12');assert.equal(first.end,day);
assert.equal(first.url,origin+path);
assert.deepEqual(first.available,[991004,pet]);
assert.deepEqual(Object.keys(first.content).sort(),['care','highlight','message','photos']);
const draft={action:'draft-report',revision:0,start:first.start,end:first.end,
 content:{...first.content,message:'DRAFT_ONLY'}};
assert.equal((await save(draft)).status,'saved');
assert.equal((await save(draft)).status,'conflict');
assert.equal((await get('going-home')).content.message,'DRAFT_ONLY');
const sharedCount=()=>sql.prepare('SELECT view_count n FROM care_family_views WHERE stay_id=?').get(pet)?.n||0;
const individualCounts=()=>sql.prepare('SELECT view_count n FROM care_share_links WHERE stay_id=? ORDER BY dog_id').all(pet).map(row=>row.n);
const dailyTotal=()=>sql.prepare("SELECT coalesce(sum(n),0) n FROM business_timeline_daily WHERE kind='view'").get().n;
const staffView=id=>staffTimeline(db,pet,id,null,null,origin,0);
assert.equal((await staffView(pet)).family_view_count,0);
const before=await page();
const dailyNotes=html=>html.match(/<aside class="journal-day-note"[^>]*>[\s\S]*?<\/aside>/g);
assert.equal(dailyNotes(before).length,2);
assert.doesNotMatch(before,/lp-report-paper/);
assert.deepEqual(individualCounts(),[1,0]);
const baseline=dailyTotal();
assert.doesNotMatch(await page(family),/lp-report-paper/);
assert.equal(sharedCount(),1);
assert.equal(dailyTotal(),baseline+1);
assert.deepEqual(individualCounts(),[1,0]);
for(const id of [pet,second]){
 const shared=await staffView(id);
 assert.equal(shared.family_view_count,1);
 assert.equal(shared.view_count,id===pet?1:0);
}
assert.equal((await staySummary(db,pet)).family_view_count,1);
for(const key of ['Purpose','Sec-Purpose']){
 const result=await worker.fetch(new Request(origin+family,{headers:{[key]:'prefetch'}}),env);
 assert.equal(result.status,200);
}
await page(family+'?pet=555',404);
await page(family+'?day=1999-01-01',404);
await page(family+'/timeline.pdf?day=all');
assert.equal(sharedCount(),1);
assert.equal(dailyTotal(),baseline+1);
const approved={...draft,action:'publish-report',revision:1,reviewed:true,
 content:{...first.content,message:'Reviewed <script>alert(1)</script>',fields:{sleep:'STAFF_ONLY'}}};
assert.equal((await save({...approved,reviewed:false})).status,'invalid');
assert.equal((await save({...approved,end:'2025-11-14'})).status,'conflict');
for(const id of [second,991003])assert.equal((await save({...approved,content:{photos:[id]}})).status,'conflict');
assert.equal((await save(approved,{...actor,email:'other@example.test'})).status,'conflict');
assert.equal((await save(approved)).revision,2);
assert.equal((await save({...draft,revision:2})).status,'conflict');
const output=await page();
// The existing automatic notes stay first. The farewell adds no new activity or daily summary.
assert.deepEqual(dailyNotes(output),dailyNotes(before));
assert.ok(output.indexOf('id="journal-day-'+day+'"')<output.indexOf('<section class="lp-report-day"'));
assert.equal((output.match(/<div class="lp-report-paper">/g)||[]).length,1);
assert.match(await page(path+'?lang=en'),/Going Home Report/);
const snapshot=await cloudSnapshot(db);
assert.equal(snapshot.rows.care_home_reports.length,1);
assert.equal(snapshot.rows.care_family_views[0].view_count,1);
assert.equal(snapshot.rows.staff_pet_preferences.length,1);
assert.match(output,/Reviewed &lt;script&gt;/);assert.match(output,/lp-report-paper/);
assert.match(await page(family),/Reviewed/);
assert.doesNotMatch(await page(family+'?pet=991002'),/Reviewed/);
assert.equal(sharedCount(),3);
assert.deepEqual(individualCounts(),[3,0]);
assert.doesNotMatch(await page('/updates/'+other),/Reviewed/);
await page(family+'/timeline.pdf?day='+day);
assert.match(pdf,/Reviewed/);assert.doesNotMatch(pdf,/STAFF_ONLY|PRIVATE_|DRAFT_ONLY/);
sql.exec('UPDATE care_events SET customer_visible=0 WHERE id=991001');
assert.doesNotMatch(await page(),/photos\/991001/);
assert.deepEqual((await get('going-home')).content.photos,[991004]);
assert.equal((await save({action:'withdraw-report',revision:2})).status,'saved');
assert.doesNotMatch(await page(),/Reviewed/);
assert.match(careReportCard(first,path,true),/2 days/);
sql.exec("UPDATE system_settings SET value='48' WHERE key='care_link_hours'");
assert.equal((await get('going-home')).url,null);
assert.equal((await save({...approved,revision:3,content:{photos:[],message:'Expired'}})).status,'conflict');
await page(path,404);
await page(family,404);
assert.equal(sharedCount(),3);
console.log('Family views passed: shared count, separate individual counts, stay summary, engagement, prefetch, expiry, invalid pages and PDFs.');
sql.exec(`INSERT INTO stays(id,customer_id,checkin,checkout,status,stay_number)
 VALUES(991003,991001,'2025-12-01','2025-12-02','checked_in','SYN-RETURN');
 INSERT INTO stay_dogs(stay_id,dog_id,nightly_rate_cents) VALUES(991003,991001,40000);`);
assert.equal((await reportEditor(db,991003,pet,actor,'pet-preferences')).fields.requests,'STAFF_ONLY');
sql.exec('UPDATE app_users SET active=0 WHERE id=991001');
assert.deepEqual(await checkinPreferences(db,pet,actor),[]);
assert.equal((await save({...pref,revision:1})).status,'conflict');
console.log('Care reports passed: review, visibility, scope, family, export markup, revocation, returning pet, revisions and staff access.');
