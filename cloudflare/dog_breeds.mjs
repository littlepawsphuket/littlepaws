import {authorizedStaff} from './stay_payments.mjs';
export async function breedDirectory(db,{inactive=false}={}){
 return (await db.prepare('SELECT id,name_th,name_en,size,aliases,active,revision FROM dog_breeds WHERE active=1 OR ?=1 ORDER BY name_en,id').bind(Number(inactive)).all()).results.map(r=>({...r,aliases:JSON.parse(r.aliases)}));
}
export async function saveBreed(db,input,actor){
 if(!actor.is_admin)return {status:'forbidden'};
 if(!await db.prepare(`SELECT 1 FROM app_users u JOIN staff_access_identities a ON a.user_id=u.id WHERE u.id=? AND a.email=? AND u.active=1 AND u.is_admin=1`).bind(actor.id,actor.email).first())return {status:'forbidden'};
 const {id,name_th,name_en,size,revision,active,reason}=input;
 if(typeof id!=='string'||!/^[a-z0-9-]{1,64}$/.test(id)||![name_th,name_en].every(s=>typeof s==='string'&&s.trim()&&s.length<=120)||!['small','medium','large','xl'].includes(size)||!Number.isSafeInteger(revision)||revision<0||typeof active!=='boolean'||typeof reason!=='string'||!reason.trim()||reason.length>500||!Array.isArray(input.aliases)||input.aliases.length>30||input.aliases.some(s=>typeof s!=='string'||!s.trim()||s.length>120))return {status:'invalid'};
 const before=await db.prepare('SELECT * FROM dog_breeds WHERE id=?').bind(id).first();
 if((before?.revision||0)!==revision)return {status:'conflict'};
 const at=new Date().toISOString(),after={id,name_th:name_th.trim(),name_en:name_en.trim(),size,aliases:input.aliases.map(s=>s.trim()),active,revision:revision+1},args=[after.name_th,after.name_en,size,JSON.stringify(after.aliases),Number(active),at];
 const writes=await db.batch([
  before?db.prepare(`UPDATE dog_breeds SET name_th=?,name_en=?,size=?,aliases=?,active=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=? AND ${authorizedStaff}`).bind(...args,id,revision,actor.id,actor.email):db.prepare(`INSERT INTO dog_breeds(name_th,name_en,size,aliases,active,updated_at,id) SELECT ?,?,?,?,?,?,? WHERE ${authorizedStaff} ON CONFLICT DO NOTHING`).bind(...args,id,actor.id,actor.email),
  db.prepare(`INSERT INTO dog_breed_audit(id,breed_id,actor_id,before_data,after_data,reason,recorded_at) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM dog_breeds WHERE id=? AND revision=? AND updated_at=?) AND ${authorizedStaff}`).bind(crypto.randomUUID(),id,actor.id,JSON.stringify(before),JSON.stringify(after),reason.trim(),at,id,revision+1,at,actor.id,actor.email)
 ]);return {status:writes[0].meta.changes?'saved':'conflict'};
}
