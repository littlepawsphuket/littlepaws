import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {careBatchTargets,copyCareEvent} from './care_batch.mjs';
import {writeCareEvent,staffCarePhoto} from './care_staff.mjs';
import {removeCarePhoto} from './care_media.mjs';
import staff from './staff.mjs';
const sqlite=new DatabaseSync(':memory:');sqlite.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE app_users(id INTEGER PRIMARY KEY,active,is_admin);INSERT INTO app_users VALUES(1,1,0),(2,0,0);
 CREATE TABLE staff_access_identities(user_id,email);INSERT INTO staff_access_identities VALUES(1,'staff@example.test'),(2,'inactive@example.test');
 CREATE TABLE customers(id INTEGER PRIMARY KEY,name,archived DEFAULT 0);INSERT INTO customers VALUES(1,'Family A',0),(2,'Family B',0);
 CREATE TABLE dogs(id INTEGER PRIMARY KEY,customer_id,name,archived DEFAULT 0);INSERT INTO dogs VALUES(1,1,'A',0),(2,2,'B',0),(3,2,'C',0);
 CREATE TABLE stays(id INTEGER PRIMARY KEY,status,cancelled_at,actual_checkout_at,customer_id);INSERT INTO stays VALUES(1,'checked_in',NULL,NULL,1),(2,'checked_in',NULL,NULL,2),(3,'completed',NULL,NULL,2);
 CREATE TABLE stay_dogs(stay_id,dog_id);INSERT INTO stay_dogs VALUES(1,1),(2,2),(3,3);
 CREATE TABLE care_events(id INTEGER PRIMARY KEY,stay_id,dog_id,customer_visible,cloud_revision,kind,activity_label,recorded_at,note,cloud_create_key TEXT UNIQUE);
 CREATE TABLE care_photos(id INTEGER PRIMARY KEY,event_id REFERENCES care_events(id) ON DELETE CASCADE,object_key TEXT UNIQUE,cloud_upload_key TEXT UNIQUE);
 CREATE TABLE system_settings(key PRIMARY KEY,value);CREATE TABLE care_share_links(stay_id,dog_id,token,view_count DEFAULT 0);
`);
sqlite.exec(await readFile(new URL('./care_videos.sql',import.meta.url),'utf8'));sqlite.exec(await readFile(new URL('./care_interactions.sql',import.meta.url),'utf8'));
const db={prepare(sql){return{bind(...args){const stmt=sqlite.prepare(sql);return{async first(){return stmt.get(...args)||null;},async all(){if(stmt.columns().length)return{results:stmt.all(...args)};return{results:[],meta:{changes:stmt.run(...args).changes}};},async run(){return{meta:{changes:stmt.run(...args).changes}};}};}};},async batch(writes){sqlite.exec('BEGIN');try{const results=[];for(const write of writes)results.push(await write.all());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const actor={id:1,email:'staff@example.test'},revision=crypto.randomUUID(),source={stayId:1,dogId:1,eventId:1,revision},form={action:'copy-event',source,key:'a'.repeat(32)};
sqlite.prepare('INSERT INTO care_events VALUES(1,1,1,1,?,\'custom\',\'เดินเล่น\',\'2026-12-01T12:00:00+07:00\',\'เดินเล่นสนุกมากครับ\',NULL)').run(revision);
const photoKey='care/1.jpg',videoKey='care/videos/'+crypto.randomUUID()+'.mp4',posterKey='care/videos/'+crypto.randomUUID()+'.jpg';
sqlite.prepare('INSERT INTO care_photos VALUES(1,1,?,NULL)').run(photoKey);sqlite.prepare('INSERT INTO care_videos VALUES(1,1,?,?,100,10000,\'video/mp4\',\'avc1\',\'original-video\')').run(videoKey,posterKey);
const objects=new Map([[photoKey,Buffer.from('photo')],[videoKey,Buffer.from('validated video')],[posterKey,Buffer.from('poster')]]);let puts=0,onPut=null;
const media={async get(key){const value=objects.get(key);return value?{body:new Response(value).body}:null;},async put(key,body){assert.ok(body instanceof ReadableStream,'copy streams bytes without buffering Worker memory');objects.set(key,Buffer.from(await new Response(body).arrayBuffer()));puts++;if(onPut)await onPut();},async delete(key){objects.delete(key);}};
assert.deepEqual((await careBatchTargets(db,actor)).targets.map(t=>t.dog_id),[1,2]);assert.equal((await careBatchTargets(db,{id:2,email:'inactive@example.test'})).targets.length,0);
assert.equal((await copyCareEvent(db,media,3,3,form,actor)).status,'conflict');assert.equal((await copyCareEvent(db,media,2,1,form,actor)).status,'conflict');assert.equal((await copyCareEvent(db,media,2,2,form,{id:2,email:'inactive@example.test'})).status,'conflict');assert.equal(puts,0);
assert.equal((await copyCareEvent(db,media,2,2,{...form,source:{...source,revision:crypto.randomUUID()}},actor)).status,'conflict');
const copied=await copyCareEvent(db,media,2,2,form,actor);assert.equal(copied.status,'saved');assert.equal(puts,3);
const event=sqlite.prepare('SELECT * FROM care_events WHERE id=?').get(copied.eventId);for(const key of ['note','kind','activity_label','recorded_at','customer_visible'])assert.equal(event[key],sqlite.prepare('SELECT * FROM care_events WHERE id=1').get()[key]);
const p=sqlite.prepare('SELECT * FROM care_photos WHERE event_id=?').get(copied.eventId),v=sqlite.prepare('SELECT * FROM care_videos WHERE event_id=?').get(copied.eventId);assert.notEqual(p.object_key,photoKey);assert.notEqual(v.object_key,videoKey);assert.notEqual(v.poster_key,posterKey);assert.deepEqual(objects.get(p.object_key),objects.get(photoKey));assert.equal(v.duration_ms,10000);
assert.equal((await copyCareEvent(db,media,2,2,form,actor)).eventId,copied.eventId);assert.equal(puts,3,'retry does not copy or upload again');
// Cancelling a target while the stream is in flight must publish no partial post.
onPut=()=>sqlite.exec("UPDATE stays SET cancelled_at='2026-12-08' WHERE id=2");const before=objects.size;assert.equal((await copyCareEvent(db,media,2,2,{...form,key:'b'.repeat(32)},actor)).status,'conflict');assert.equal(objects.size,before);onPut=null;sqlite.exec('UPDATE stays SET cancelled_at=NULL WHERE id=2');
// Source edits/removals during upload also prevent publishing a mixed snapshot.
onPut=()=>sqlite.exec('DELETE FROM care_photos WHERE id=1');assert.equal((await copyCareEvent(db,media,2,2,{...form,key:'c'.repeat(32)},actor)).status,'conflict');assert.equal(objects.size,before);onPut=null;sqlite.prepare('INSERT INTO care_photos VALUES(1,1,?,NULL)').run(photoKey);
// Failed storage cleans staged files and does not create an empty target post.
const missingMedia={...media,get:async()=>null};await assert.rejects(()=>copyCareEvent(db,missingMedia,2,2,{...form,key:'d'.repeat(32)},actor),/media_unavailable/);assert.equal(sqlite.prepare('SELECT count(*) n FROM care_events').get().n,2);
// Private source stays private. Separate copies can be edited/deleted independently.
sqlite.exec('UPDATE care_events SET customer_visible=0 WHERE id=1');const privateCopy=await copyCareEvent(db,media,2,2,{...form,key:'e'.repeat(32)},actor);assert.equal(sqlite.prepare('SELECT customer_visible FROM care_events WHERE id=?').get(privateCopy.eventId).customer_visible,0);
assert.equal(await removeCarePhoto(db,media,{stayId:2,dogId:2,eventId:copied.eventId,photoId:p.id},actor,{key:p.object_key,revision:copied.revision}),'saved');assert.ok(objects.has(photoKey));assert.ok(!objects.has(p.object_key));
assert.equal(await writeCareEvent(db,media,1,1,{action:'remove-event',eventId:1,revision},actor),'saved');assert.ok(objects.has(v.object_key));assert.ok(objects.has(v.poster_key));assert.ok(!objects.has(videoKey));
// Exercise the real Worker dispatch, trusted staff context and CSRF boundary.
sqlite.exec("ALTER TABLE app_users ADD COLUMN display_name TEXT;ALTER TABLE app_users ADD COLUMN session_version INTEGER DEFAULT 0;ALTER TABLE app_users ADD COLUMN needs_password INTEGER DEFAULT 0;");
const staffEnv={DB:db,MEDIA:media,ACCESS_AUDIENCE:'synthetic-bulk'},ctx={access:{aud:'synthetic-bulk',getIdentity:async()=>({email:actor.email})}};
const route=(path,options={},context=ctx)=>staff.fetch(new Request('https://staff.example.test'+path,options),staffEnv,context);
assert.equal((await route('/api/care/batch-targets',{},{})).status,403);
assert.equal((await route('/api/care/batch-targets')).status,200);
assert.equal((await route('/api/care/batch-targets',{method:'POST'})).status,405);
const requestBody={action:'copy-event',source:{stayId:2,dogId:2,eventId:privateCopy.eventId,revision:privateCopy.revision},key:'f'.repeat(32)};
const requestOptions={method:'POST',headers:{Origin:'https://staff.example.test','Content-Type':'application/json'},body:JSON.stringify(requestBody)};
assert.equal((await route('/api/stays/1/dogs/1/timeline',{...requestOptions,headers:{...requestOptions.headers,Origin:'https://evil.example'}})).status,403);
assert.equal((await route('/api/stays/1/dogs/1/timeline',{...requestOptions,headers:{...requestOptions.headers,'Content-Type':'text/plain'}})).status,415);
const routeResult=await route('/api/stays/1/dogs/1/timeline',requestOptions);assert.equal(routeResult.status,200);const saved=await routeResult.json();assert.equal(saved.status,'saved');
assert.equal((await (await route('/api/stays/1/dogs/1/timeline',requestOptions)).json()).eventId,saved.eventId);
console.log('Bulk care passed: active dogs and authorized staff only; identical text/time/visibility and streamed independent photos/videos/posters; no duplicate retry; cancellation/source-mutation races; storage failure cleanup; private inheritance and independent deletion. In-memory synthetic records only.');

export const bulkFixture={db,sqlite,media,objects,actor};
