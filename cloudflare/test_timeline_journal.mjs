import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFile} from 'node:fs/promises';import {Script} from 'node:vm';
import worker from './timeline.mjs';import {journalModel,journalParts,journalCss} from './timeline_journal.mjs';import {guardianInteraction} from './care_interactions.mjs';import {shareActive} from './timeline.mjs';import {installTimelineJournal} from './timeline_journal_ui.mjs';import {storedArchive} from './portable_archive.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE app_users(id INTEGER PRIMARY KEY);
CREATE TABLE customers(id INTEGER PRIMARY KEY,name);INSERT INTO customers VALUES(1,'Demo family'),(2,'Other family');
CREATE TABLE dogs(id INTEGER PRIMARY KEY,name,customer_id);INSERT INTO dogs VALUES(1,'Mali',1),(2,'Other dog',2);
CREATE TABLE stays(id INTEGER PRIMARY KEY,status,cancelled_at,actual_checkout_at,customer_id,checkin,checkout);INSERT INTO stays VALUES(1,'checked_in',NULL,NULL,1,'2026-12-03','2026-12-05'),(2,'completed',NULL,'2020-01-01',1,'2019-12-29','2020-01-01');
CREATE TABLE stay_dogs(stay_id,dog_id);INSERT INTO stay_dogs VALUES(1,1),(1,2),(2,1);
CREATE TABLE care_share_links(stay_id,dog_id,token,view_count INTEGER DEFAULT 0);INSERT INTO care_share_links VALUES(1,1,'${'a'.repeat(43)}',0),(2,1,'${'b'.repeat(43)}',0);
CREATE TABLE system_settings(key PRIMARY KEY,value);INSERT INTO system_settings VALUES('theme','"classic"');
CREATE TABLE dog_photos(dog_id,object_key);
CREATE TABLE care_events(id INTEGER PRIMARY KEY,stay_id,dog_id,customer_visible,kind,activity_label,recorded_at,note);INSERT INTO care_events VALUES(1,1,1,1,'food','ทานอาหาร','2026-12-03T08:00:00+07:00','Breakfast update'),(2,1,1,1,'play','เล่น','2026-12-04T10:00:00+07:00','Exact care note <script>bad</script>'),(3,1,1,0,'food','Hidden','2026-12-04T11:00:00+07:00','PRIVATE NOTE'),(4,1,2,1,'play','Other','2026-12-04T12:00:00+07:00','OTHER DOG');
CREATE TABLE care_photos(id INTEGER PRIMARY KEY,event_id REFERENCES care_events(id),object_key);INSERT INTO care_photos VALUES(1,1,'care/1.jpg'),(2,2,'care/2.jpg'),(3,2,'care/3.jpg'),(4,3,'care/4.jpg'),(5,4,'care/5.jpg');
CREATE TABLE family_photo_favorites(customer_id INTEGER,photo_id INTEGER REFERENCES care_photos(id),created_at TEXT,PRIMARY KEY(customer_id,photo_id));`);
sql.exec(await readFile(new URL('./care_interactions.sql',import.meta.url),'utf8'));
const db={prepare(q){let args=[];const o={bind(...a){args=a;return o;},async first(){return sql.prepare(q).get(...args);},async all(){return {results:sql.prepare(q).all(...args)};},async run(){const r=sql.prepare(q).run(...args);return {meta:{changes:r.changes}};}};return o;},async batch(a){return Promise.all(a.map(s=>s.all()));}};
const env={DB:db},root='https://timeline.example/updates/'+'a'.repeat(43);
for(const lang of ['th','en']){const r=await worker.fetch(new Request(root+'?lang='+lang),env);assert.equal(r.status,200);const html=await r.text();for(const text of ['journal-cover','journal-story-strip','journal-day-note','journal-keepsake','data-journal-album','Exact care note &lt;script&gt;bad&lt;/script&gt;'])assert(html.includes(text),text);assert(!html.includes('PRIVATE NOTE'));assert(!html.includes('OTHER DOG'));assert(!html.includes('<script>bad'));assert.equal((html.match(/class="journal-event"/g)||[]).length,2);assert(html.includes('class="journal-discussion"'));assert(!html.includes('class="journal-discussion" open'));assert(r.headers.get('Cache-Control').includes('no-store'));
 const day=await(await worker.fetch(new Request(root+'?lang='+lang+'&day=2026-12-03'),env)).text();assert.equal((day.match(/<article[^>]*class="journal-event"[^>]*>/g)||[]).filter(tag=>!tag.includes(' hidden')).length,1);assert(day.includes('data-journal-entry-day="2026-12-04" hidden'));assert(!day.includes('PRIVATE NOTE'));assert(!day.includes('OTHER DOG'));assert(day.includes('Breakfast update'));assert(day.includes('data-id="2"')); // Album is the entire authorized stay, even with a day filter.
}
const post=(body,token='a'.repeat(43),origin='https://timeline.example')=>worker.fetch(new Request('https://timeline.example/updates/'+token+'/interactions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}),env);
const fav={action:'favorite',eventId:2,photoId:2,favorite:true};assert.equal((await post(fav)).status,200);assert.equal((await post(fav)).status,200);assert.equal(sql.prepare('SELECT COUNT(*) n FROM family_photo_favorites').get().n,1);
assert.equal((await post({...fav,photoId:4,eventId:3})).status,404);assert.equal((await post({...fav,photoId:5,eventId:4})).status,404);assert.equal((await post(fav,'b'.repeat(43))).status,404);assert.equal((await post(fav,'a'.repeat(43),'https://evil.example')).status,403);assert.equal((await post({...fav,favorite:'true'})).status,400);assert.equal(sql.prepare('SELECT COUNT(*) n FROM family_photo_favorites').get().n,1);
assert.equal(sql.prepare('SELECT customer_id FROM family_photo_favorites').get().customer_id,1);const likedHtml=await(await worker.fetch(new Request(root),env)).text();assert(likedHtml.includes('data-favorite="true"'));assert.equal((await post({...fav,favorite:false})).status,200);assert.equal(sql.prepare('SELECT COUNT(*) n FROM family_photo_favorites').get().n,0);
assert.equal((await post({action:'comment',eventId:2,body:'Thank you — synthetic check',key:crypto.randomUUID()})).status,200);
const feedback=await(await worker.fetch(new Request(root+'/interactions?event=2'),env)).json();assert.equal(feedback.comments.length,1);
const script=await(await worker.fetch(new Request(root+'/gallery.js'),env)).text();new Script(script);assert(script.includes('care-photo-change'));assert(script.includes('Preparing photo'));assert(script.includes('100*1024*1024')||script.includes('100 * 1024 * 1024'));assert(script.includes('prefers-reduced-motion'));
const events=[{id:1,recorded_at:'2026-12-03T08:00:00+07:00',photos:'1,2',note:'Recorded note',activity_label:'Food'},{id:2,recorded_at:'2026-12-04T10:00:00+07:00',photos:'3',note:'Later',activity_label:'Play'},{id:3,recorded_at:'2026-12-04T11:00:00+07:00',customer_visible:0,photos:'4',note:'Private'}];
const model=journalModel(events,{favorites:[1]});assert.equal(model.cover.id,'1');assert.equal(model.activities,2);assert.equal(model.days.length,2);assert.equal(model.photos.length,3);assert.equal(model.days[0].note.note,'Later');const empty=journalParts({events:[],link:{name:'<Mali>',checkin:'2026-12-03',checkout:'2026-12-05'},route:'/updates/demo'});assert(!empty.cover.includes('<img'));assert(empty.cover.includes('&lt;Mali&gt;'));assert.equal(empty.story,'');assert(!empty.end.includes('data-journal-album'));
assert(journalCss.includes('--journal-deep:var(--customer-charcoal)'));assert(journalCss.includes('prefers-reduced-motion'));assert(journalCss.includes('max-width:540px'));
const zip=storedArchive({'test.txt':new TextEncoder().encode('private demo')});assert(zip.size>0);
console.log('Premium Timeline passed: automatic cover/stories/daily summaries from visible records, TH/EN, day filters, no invented notes, escaping, private cache, favourite sync/ownership/revocation/CSRF/replay, shared gallery script and central brand variables with membership-specific palettes. Synthetic data only.');

sql.exec(`CREATE TABLE rewards_memberships(id INTEGER PRIMARY KEY,customer_id,tier,vip_starts_at,vip_expires_at);CREATE TABLE rewards_timeline_permissions(member_id,badge_enabled,theme_enabled,summary_enabled,stamp_balance_enabled,stamp_expiry_enabled,vip_expiry_enabled,progress_enabled,welcome_enabled);CREATE TABLE rewards_membership_periods(member_id,starts_at,expires_at,start_sequence,threshold_cents);INSERT INTO rewards_memberships VALUES(1,1,'vip','2026-01-01T00:00:00Z','2028-01-01T00:00:00Z');INSERT INTO rewards_membership_periods VALUES(1,'2026-01-01T00:00:00Z','2028-01-01T00:00:00Z',0,1000000);INSERT INTO rewards_timeline_permissions VALUES(1,1,1,0,0,0,0,0,1);`);
env.REWARDS_PREVIEW='1';env.REWARDS_ENVIRONMENT='development';
const vipHtml=await(await worker.fetch(new Request(root),env)).text();assert(vipHtml.includes('class="rewards-vip-timeline"'));assert(vipHtml.includes('PAWS VIP'));assert(vipHtml.includes('<span class="timeline-avatar-crown">'));assert(vipHtml.includes('--journal-deep:var(--customer-charcoal)'));
sql.exec("UPDATE rewards_memberships SET tier='member'");const memberHtml=await(await worker.fetch(new Request(root),env)).text();assert(memberHtml.includes('class="rewards-member-timeline"'));assert(memberHtml.includes('PAWS MEMBER'));assert(!memberHtml.includes('<span class="timeline-avatar-crown">'));sql.exec("UPDATE rewards_memberships SET tier='vip'");
console.log('Actual membership rendering passed: Member and VIP headers and tier permissions preserved; shared palette and VIP crown preserved.');
export {env,sql};

// The service badge must follow actual service state, independent of planned dates.
const originalStay=sql.prepare('SELECT status,actual_checkout_at,checkout FROM stays WHERE id=1').get();
try{
 for(const lang of ['th','en'])for(const [status,checkout,badge,label]of [
  ['checked_in','2020-01-01','staying',lang==='en'?'Staying with us':'กำลังเข้าพัก'],
  ['completed','2099-12-31','home',lang==='en'?'Back home':'กลับบ้านแล้ว']
 ]){
  sql.prepare('UPDATE stays SET status=?,actual_checkout_at=?,checkout=? WHERE id=1').run(status,new Date().toISOString(),checkout);
  const response=await worker.fetch(new Request(root+'?lang='+lang),env),html=await response.text();assert.equal(response.status,200);
  assert.equal((html.match(/class="journal-stay-status"/g)||[]).length,1);
  assert(html.includes(`data-stay-status="${badge}"`));assert(html.includes(label));
  assert(html.indexOf('class="journal-stay-status"')<html.indexOf('<h2 data-diary-heading'));
 }
 assert(!journalParts({events:[],link:{name:'Demo',status:'pending'},route:'/updates/demo'}).cover.includes('class="journal-stay-status"'));
}finally{sql.prepare('UPDATE stays SET status=?,actual_checkout_at=?,checkout=? WHERE id=1').run(originalStay.status,originalStay.actual_checkout_at,originalStay.checkout);}
console.log('Stay status badge passed: actual checked-in/completed state, planned dates ignored, TH/EN and single cover placement.');
