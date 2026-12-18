import {authorizedStaff} from './stay_payments.mjs';
import {validCarePhotoKey} from './timeline.mjs';
import {validVideoKey,validPosterKey} from './care_videos.mjs';
const positive=n=>Number.isSafeInteger(n)&&n>0;
const active=`FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id JOIN dogs d ON d.id=sd.dog_id JOIN customers c ON c.id=s.customer_id AND c.archived=0
 WHERE s.id=? AND d.id=? AND d.customer_id=s.customer_id AND d.archived=0
 AND s.status='checked_in' AND s.cancelled_at IS NULL`;
export async function careBatchTargets(db,actor){
 const rows=await db.prepare(`SELECT s.id stay_id,d.id dog_id,d.name dog_name,c.name family_name,d.customer_id,EXISTS(SELECT 1 FROM dog_photos p WHERE p.dog_id=d.id) has_photo
 FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id JOIN dogs d ON d.id=sd.dog_id JOIN customers c ON c.id=s.customer_id
 WHERE s.status='checked_in' AND s.cancelled_at IS NULL AND d.archived=0 AND c.archived=0 AND d.customer_id=s.customer_id AND ${authorizedStaff}
 ORDER BY d.name,s.id LIMIT 201`).bind(actor.id,actor.email).all();
 return {status:'ready',targets:rows.results.slice(0,200),truncated:rows.results.length>200};
}
// One request copies one completed post. File bytes are streamed inside private
// storage, with independent object keys so each dog's posts remain editable.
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
 const staged=[];let databaseStarted=false;
 async function clean(){for(const key of staged){try{await media.delete(key);}catch{}}}
 async function copy(old,type){const object=await media.get(old);if(!object?.body)throw Error('media_unavailable');const fresh=(type==='photo'?'care/uploads/':'care/videos/')+crypto.randomUUID()+(type==='video'?'.mp4':'.jpg');staged.push(fresh);await media.put(fresh,object.body,{httpMetadata:{contentType:type==='video'?'application/octet-stream':'image/jpeg'}});return fresh;}
 try{
  const copiedPhotos=[];for(const p of photos)copiedPhotos.push({...p,key:await copy(p.object_key,'photo')});
  const copiedVideos=[];for(const v of videos)copiedVideos.push({...v,key:await copy(v.object_key,'video'),poster:v.poster_key?await copy(v.poster_key,'poster'):null});
  const revision=crypto.randomUUID(),writes=[db.prepare(`INSERT INTO care_events(kind,recorded_at,note,activity_label,customer_visible,cloud_revision,stay_id,dog_id,cloud_create_key)
   SELECT ?,?,?,?,?,?,?,?,? WHERE ${guard} ON CONFLICT(cloud_create_key) DO NOTHING`)
   .bind(source.kind,source.recorded_at,source.note,source.activity_label,source.customer_visible,revision,stayId,dogId,submission,...guardArgs)];
  for(const p of copiedPhotos)writes.push(db.prepare(`INSERT INTO care_photos(event_id,object_key,cloud_upload_key)
   SELECT id,?,? FROM care_events WHERE cloud_create_key=? AND ${guard} ON CONFLICT(cloud_upload_key) DO NOTHING`)
   .bind(p.key,submission+':photo:'+p.id,submission,...guardArgs));
  for(const v of copiedVideos)writes.push(db.prepare(`INSERT INTO care_videos(event_id,object_key,poster_key,byte_size,duration_ms,mime,codec,cloud_upload_key)
   SELECT id,?,?,?,?,?,?,? FROM care_events WHERE cloud_create_key=? AND ${guard} ON CONFLICT(cloud_upload_key) DO NOTHING`)
   .bind(v.key,v.poster,v.byte_size,v.duration_ms,v.mime,v.codec,submission+':video:'+v.id,submission,...guardArgs));
  writes.push(db.prepare(`SELECT id eventId,cloud_revision revision FROM care_events WHERE cloud_create_key=? AND ${guard}`).bind(submission,...guardArgs));
  databaseStarted=true;const result=await db.batch(writes),row=result.at(-1).results[0];
  // Concurrent retries may win with different staged keys. Remove only files
  // whose absence from the committed metadata is known, never ambiguous writes.
  for(const key of staged){const used=await db.prepare(`SELECT 1 FROM care_photos WHERE object_key=? UNION ALL SELECT 1 FROM care_videos WHERE object_key=? OR poster_key=? LIMIT 1`).bind(key,key,key).first();if(!used){try{await media.delete(key);}catch{}}}
  return row?{status:'saved',...row}:{status:'conflict'};
 }catch(error){if(!databaseStarted)await clean();throw error;}
}
