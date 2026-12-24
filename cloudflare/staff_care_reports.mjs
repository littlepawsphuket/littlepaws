import {authorizedStaff} from './stay_payments.mjs';
import {shareActive,validCarePhotoKey} from './timeline.mjs';

const invalid={status:'invalid'}, conflict={status:'conflict'};
const fields=(obj,limits)=>{
 if(!obj||typeof obj!=='object'||Array.isArray(obj))return null;
 const values={};
 for(const [key,max] of Object.entries(limits)){
  const text=obj[key]??'';
  if(typeof text!=='string'||text.length>max)return null;
  values[key]=text.trim();
 }
 return values;
};
const prefLimits={sleep:240,toys:240,fears:240,comfort:240,requests:300};
const reportLimits={highlight:300,care:400,message:500};
const scope=`FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id
 JOIN dogs d ON d.id=sd.dog_id AND d.customer_id=s.customer_id
 LEFT JOIN system_settings cfg ON cfg.key='care_link_hours'
 LEFT JOIN care_share_links l ON l.stay_id=s.id AND l.dog_id=d.id
 WHERE s.id=? AND d.id=? AND s.cancelled_at IS NULL AND s.status IN('checked_in','completed')
 AND d.archived=0 AND ${authorizedStaff}`;
const dateTH=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'});
const dayOf=(stamp,fallback)=>stamp?dateTH.format(new Date(stamp)):fallback;
async function subject(db,args){
 const pet=await db.prepare(`SELECT s.customer_id,d.name,s.status,s.checkin,s.checkout,s.actual_checkin_at,s.actual_checkout_at,
  CASE WHEN ${shareActive} THEN l.token END token ${scope}`).bind(...args).first();
 if(!pet)return null;
 pet.start=dayOf(pet.actual_checkin_at,pet.checkin);
 pet.end=dayOf(pet.actual_checkout_at,pet.status==='completed'?pet.checkout:dateTH.format(new Date()));
 return pet;
}
export async function checkinPreferences(db,customerId,actor){
 const rows=await db.prepare(`SELECT d.id,p.fields,p.updated_at FROM staff_pet_preferences p
 JOIN dogs d ON d.id=p.dog_id AND d.customer_id=p.customer_id WHERE d.customer_id=? AND d.archived=0 AND ${authorizedStaff}`)
 .bind(customerId,actor.id,actor.email).all();
 return rows.results.map(row=>({...row,fields:fields(JSON.parse(row.fields),prefLimits)}));
}
export async function reportEditor(db,stayId,dogId,actor,view,lang,origin){
 const pet=await subject(db,[stayId,dogId,actor.id,actor.email]);
 if(!pet)return conflict;
 if(view==='pet-preferences'){
  const row=await db.prepare('SELECT fields,revision,updated_at FROM staff_pet_preferences WHERE dog_id=? AND customer_id=?').bind(dogId,pet.customer_id).first();
  return {status:'ready',name:pet.name,revision:row?.revision||0,updated:row?.updated_at,fields:fields(JSON.parse(row?.fields||'{}'),prefLimits)};
 }
 if(view!=='going-home')return invalid;
 const [prior,photos]=await db.batch([
  db.prepare('SELECT content,revision,published,updated_at FROM care_home_reports WHERE stay_id=? AND dog_id=? AND customer_id=?')
   .bind(stayId,dogId,pet.customer_id),
  db.prepare(`SELECT p.id,p.object_key FROM care_photos p JOIN care_events e ON p.event_id=e.id
    WHERE e.stay_id=? AND e.dog_id=? AND e.customer_visible=1
    ORDER BY p.id IN (SELECT value FROM care_home_reports r,json_each(r.content,'$.photos')
      WHERE r.stay_id=? AND r.dog_id=? AND r.customer_id=?) DESC,
      e.recorded_at DESC,p.id DESC LIMIT 120`).bind(stayId,dogId,stayId,dogId,pet.customer_id)
 ]);
 const saved=prior.results[0],available=photos.results.filter(p=>validCarePhotoKey(p.object_key,p.id)).map(p=>p.id);
 const content=saved?JSON.parse(saved.content):{
  highlight:'',care:'',photos:available.slice(0,3),
  message:lang==='en'?'Thank you for staying with us. We hope to see you again!':'ขอบคุณที่มาพักกับบ้าน Little Paws แล้วพบกันใหม่นะครับ'
 };
 return {status:'ready',name:pet.name,start:pet.start,end:pet.end,revision:saved?.revision||0,published:!!saved?.published,
  updated:saved?.updated_at,available,content:{...content,photos:content.photos.filter(id=>available.includes(id))},
  url:origin&&pet.token?origin+'/updates/'+pet.token:null};
}

export async function saveCareSummary(db,stayId,dogId,actor,input,view){
 const {revision,action}=input;
 if(!Number.isSafeInteger(revision)||revision<0)return invalid;
 if(view!==(action==='save-preferences'?'pet-preferences':'going-home'))return invalid;
 const args=[stayId,dogId,actor.id,actor.email],pet=await subject(db,args);
 if(!pet)return conflict;
 const now=new Date().toISOString(),guard=`EXISTS(SELECT 1 ${scope} AND s.customer_id=?)`;
 const identity=[...args,pet.customer_id];
 let stmt;
 if(action==='save-preferences'){
  const value=fields(input.fields,prefLimits);
  if(!value)return invalid;
  stmt=db.prepare(`INSERT INTO staff_pet_preferences(customer_id,dog_id,fields,actor_id,updated_at)
   SELECT ?,?,?,?,? WHERE ${guard} AND (?=0 OR EXISTS(SELECT 1 FROM staff_pet_preferences WHERE customer_id=? AND dog_id=?))
   ON CONFLICT(customer_id,dog_id) DO UPDATE SET fields=excluded.fields,actor_id=excluded.actor_id,
   updated_at=excluded.updated_at,revision=revision+1 WHERE revision=?`)
   .bind(pet.customer_id,dogId,JSON.stringify(value),actor.id,now,...identity,revision,pet.customer_id,dogId,revision);
 }else if(action==='withdraw-report'){
  stmt=db.prepare(`UPDATE care_home_reports SET published=0,revision=revision+1,updated_at=?,actor_id=?
    WHERE stay_id=? AND dog_id=? AND customer_id=? AND revision=? AND published=1 AND ${guard}`)
   .bind(now,actor.id,stayId,dogId,pet.customer_id,revision,...identity);
 }else{
  const value=fields(input.content,reportLimits),ids=input.content?.photos,publish=action==='publish-report';
  if(!value||!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length||
    !ids.every(id=>Number.isSafeInteger(id)&&id>0)||(!publish&&action!=='draft-report'))return invalid;
  if(publish&&(input.reviewed!==true||(!ids.length&&!Object.values(value).some(Boolean))))return invalid;
  // A card approved before midnight or a corrected checkout must be previewed again.
  if(publish&&(input.start!==pet.start||input.end!==pet.end))return conflict;
  const content=JSON.stringify({...value,photos:ids,start:pet.start,end:pet.end});
  stmt=db.prepare(`INSERT INTO care_home_reports(stay_id,dog_id,customer_id,content,published,actor_id,updated_at)
    SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 ${scope} AND s.customer_id=? AND (?=0 OR (l.token IS NOT NULL AND ${shareActive})))
     AND (?=0 OR EXISTS(SELECT 1 FROM care_home_reports WHERE stay_id=? AND dog_id=? AND customer_id=?))
     AND (SELECT COUNT(*) FROM care_photos p JOIN care_events e ON e.id=p.event_id
       WHERE e.stay_id=? AND e.dog_id=? AND e.customer_visible=1
       AND p.id IN (SELECT value FROM json_each(?)))=?
    ON CONFLICT(stay_id,dog_id) DO UPDATE SET content=excluded.content,published=excluded.published,
     actor_id=excluded.actor_id,updated_at=excluded.updated_at,revision=revision+1
     WHERE revision=? AND customer_id=excluded.customer_id AND (published=0 OR excluded.published=1)`)
   .bind(stayId,dogId,pet.customer_id,content,Number(publish),actor.id,now,...identity,Number(publish),
    revision,stayId,dogId,pet.customer_id,stayId,dogId,JSON.stringify(ids),ids.length,revision);
 }
 const result=await stmt.run();
 return result.meta.changes===1?{status:'saved',revision:revision+1}:conflict;
}
