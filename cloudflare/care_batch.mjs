import {authorizedStaff} from './stay_payments.mjs';
import {validCarePhotoKey} from './timeline.mjs';
import {validVideoKey,validPosterKey} from './care_videos.mjs';
const positive=n=>Number.isSafeInteger(n)&&n>0;
const active=`FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id JOIN dogs d ON d.id=sd.dog_id JOIN customers c ON c.id=s.customer_id AND c.archived=0
 WHERE s.id=? AND d.id=? AND d.customer_id=s.customer_id AND d.archived=0
 AND s.status='checked_in' AND s.cancelled_at IS NULL`;
export async function careBatchTargets(db,actor){
 const rows=await db.prepare(`SELECT COUNT(*) OVER() AS staying_count,s.id stay_id,d.id dog_id,d.name dog_name,c.name family_name,d.customer_id,EXISTS(SELECT 1 FROM dog_photos p WHERE p.dog_id=d.id) has_photo
 FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id JOIN dogs d ON d.id=sd.dog_id JOIN customers c ON c.id=s.customer_id
 WHERE s.status='checked_in' AND s.cancelled_at IS NULL AND d.archived=0 AND c.archived=0 AND d.customer_id=s.customer_id AND ${authorizedStaff}
 ORDER BY d.name,s.id LIMIT 201`).bind(actor.id,actor.email).all();
 const total=rows.results[0]?.staying_count ?? 0;
 return {status:'ready',total,targets:rows.results.slice(0,200).map(({staying_count,...target})=>target),truncated:total>200};
}
// Each recipient owns its activity and reactions. Only private storage keys are shared.
export async function copyCareEvent(db,media,stayId,dogId,form,actor){
 const src=form.source,key=form.key;
 if(!src||![stayId,dogId,src.stayId,src.dogId,src.eventId].every(positive)||
  !/^[a-f0-9-]{36}$/.test(src.revision||'')||!/^[a-f0-9]{32}$/.test(key||'')||
  (stayId===src.stayId&&dogId===src.dogId))return {status:'invalid'};
 const auth=[actor.id,actor.email],targetArgs=[stayId,dogId,...auth],sourceArgs=[src.eventId,src.stayId,src.dogId,src.revision,...auth];
 const sourceWhere=`e.id=? AND e.stay_id=? AND e.dog_id=? AND e.cloud_revision IS ?
 AND EXISTS(SELECT 1 ${active.replace('s.id=? AND d.id=?','s.id=e.stay_id AND d.id=e.dog_id')}) AND ${authorizedStaff}`;
 const targetGuard=`EXISTS(SELECT 1 ${active} AND ${authorizedStaff})`;
 if(!await db.prepare(`SELECT 1 ${active} AND ${authorizedStaff}`).bind(...targetArgs).first())return {status:'conflict'};
 const submission='bulk:'+actor.id+':'+src.eventId+':'+key+':'+stayId+':'+dogId;
 const existing=await db.prepare(`SELECT id eventId,cloud_revision revision FROM care_events WHERE cloud_create_key=? AND ${authorizedStaff}`).bind(submission,...auth).first();
 if(existing)return {status:'saved',...existing,replayed:true};
 // A status probe must never start another media copy.
 if(form.action==='copy-status')return {status:'pending'};
 const source=await db.prepare(`SELECT e.* FROM care_events e WHERE ${sourceWhere}`).bind(...sourceArgs).first();
 if(!source)return {status:'conflict'};
 const photos=(await db.prepare('SELECT id,object_key FROM care_photos WHERE event_id=? ORDER BY id').bind(src.eventId).all()).results;
 const videos=(await db.prepare('SELECT id,object_key,poster_key,byte_size,duration_ms,mime,codec FROM care_videos WHERE event_id=? ORDER BY id').bind(src.eventId).all()).results;
 if(photos.length>4||videos.length>2||photos.some(p=>!validCarePhotoKey(p.object_key,p.id))||videos.some(v=>!validVideoKey(v.object_key)||(v.poster_key&&!validPosterKey(v.poster_key))))return {status:'invalid'};
 if((photos.length||videos.length)&&!media)return {status:'unavailable'};
 const photoState=JSON.stringify(photos.map(p=>[p.id,p.object_key])),videoState=JSON.stringify(videos.map(v=>[v.id,v.object_key,v.poster_key]));
 const sourceGuard=`EXISTS(SELECT 1 FROM care_events e WHERE ${sourceWhere}
 AND (SELECT json_group_array(json_array(id,object_key)) FROM (SELECT id,object_key FROM care_photos WHERE event_id=e.id ORDER BY id))=?
 AND (SELECT json_group_array(json_array(id,object_key,poster_key)) FROM (SELECT id,object_key,poster_key FROM care_videos WHERE event_id=e.id ORDER BY id))=?)`;
 const guard=sourceGuard+' AND '+targetGuard,guardArgs=[...sourceArgs,photoState,videoState,...targetArgs];
 // Validate availability without fetching the contents.
 for(const objectKey of [...photos.map(p=>p.object_key),...videos.flatMap(v=>[v.object_key,v.poster_key])]){
  if(objectKey && !await media.head(objectKey))throw Error('media_unavailable');
 }
  const revision=crypto.randomUUID(),writes=[db.prepare(`INSERT INTO care_events(kind,recorded_at,note,activity_label,customer_visible,cloud_revision,stay_id,dog_id,cloud_create_key)
   SELECT ?,?,?,?,?,?,?,?,? WHERE ${guard} ON CONFLICT(cloud_create_key) DO NOTHING`)
   .bind(source.kind,source.recorded_at,source.note,source.activity_label,source.customer_visible,revision,stayId,dogId,submission,...guardArgs)];
  for(const p of photos)writes.push(db.prepare(`INSERT INTO care_photos(event_id,object_key,cloud_upload_key)
   SELECT id,?,? FROM care_events WHERE cloud_create_key=? AND cloud_revision=? AND ${guard} ON CONFLICT(cloud_upload_key) DO NOTHING`)
   .bind(p.object_key,submission+':photo:'+p.id,submission,revision,...guardArgs));
  for(const v of videos)writes.push(db.prepare(`INSERT INTO care_videos(event_id,object_key,poster_key,byte_size,duration_ms,mime,codec,cloud_upload_key)
   SELECT id,?,?,?,?,?,?,? FROM care_events WHERE cloud_create_key=? AND cloud_revision=? AND ${guard} ON CONFLICT(cloud_upload_key) DO NOTHING`)
   .bind(v.object_key,v.poster_key,v.byte_size,v.duration_ms,v.mime,v.codec,submission+':video:'+v.id,submission,revision,...guardArgs));
  writes.push(db.prepare(`SELECT id eventId,cloud_revision revision FROM care_events WHERE cloud_create_key=? AND ${guard}`).bind(submission,...guardArgs));
  const result=await db.batch(writes),row=result.at(-1).results[0];
  return row?{status:'saved',...row}:{status:'conflict'};
}
