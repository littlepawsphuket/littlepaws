import {catalog,destination,mediaSlots,offerRoute,unpack} from './promotions.mjs';
import {promotionEditor} from './promotion_ui.mjs';
import {adminGuard} from './stay_pass/repository.mjs';
import {jpegDimensions} from './dog_photos.mjs';
import {parseMovieMetadata} from './care_videos.mjs';

const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const validTime=s=>typeof s==='string'&&(!s||(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)&&Number.isFinite(Date.parse(s+'Z'))&&new Date(s+'Z').toISOString().slice(0,16)===s));
export function validateOffer(p){
 if(!p||(p.id!==undefined&&(typeof p.id!=='string'||!/^(stay-pass|[a-f0-9-]{36})$/.test(p.id)))||!['active','draft','off'].includes(p.status)||!['all','member','vip','no_pass','expiring'].includes(p.audience)||
  !Number.isInteger(p.priority)||p.priority<0||p.priority>999||!validTime(p.start)||!validTime(p.end)||(p.end&&p.start&&p.start>=p.end))return;
 const content={catalog:p.id==='stay-pass',url:p.url,name:p.name};
 if(typeof p.name!=='string'||!p.name.trim()||p.name.length>100||typeof p.url!=='string'||p.url.length>400||
  (p.url||p.status==='active')&&!destination(p.url))return;
 for(const lang of ['th','en'])for(const [key,max] of Object.entries({title:90,brief:240,body:3000,price:200,terms:1200,cta:50})){
  const field=key+'_'+lang,s=p[field];
  if(typeof s!=='string'||s.length>max||(!s.trim()&&p.status==='active'&&['title','brief','cta'].includes(key)))return;
  content[field]=s.trim();
 }
 return content;
}
export async function uploadBytes(slot,file){
 const video=slot==='video';
 if(!file.size||file.size>(video?16000000:1500000)||file.type!==(video?'video/mp4':'image/jpeg'))throw Error('invalid_media');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(video){
  if(String.fromCharCode(...bytes.slice(4,8))!=='ftyp'||!['avc1','avc3'].includes(parseMovieMetadata(bytes).codec))throw Error('invalid_video');
 }else{
  const [h,w]=jpegDimensions(bytes)||[];
  if(!h||!w||h>2048||w>2048||(slot==='cover'&&(w!==1280||h!==720)))throw Error('invalid_image');
 }
 return bytes;
}
export async function promotionStaff(req,env,user){
 if(!user?.is_admin||user.care_only||user.needs_password)return reply({},403);
 const url=new URL(req.url),db=env.DB;
 if(url.pathname!=='/api/promotions')return offerRoute(req,env,true);
 if(req.method==='GET'){
  if(!url.searchParams.has('list'))return promotionEditor(url.searchParams.get('lang')==='en');
  const {results}=await db.prepare('SELECT * FROM promotions ORDER BY priority DESC,id').all();
  return reply({items:results.map(unpack),plans:await catalog(db).catch(()=>[])});
 }
 if(req.method!=='POST')return reply({},405);
 if(req.headers.get('Origin')!==url.origin)return reply({},403);
 if(!req.headers.get('Content-Type')?.startsWith('multipart/form-data;'))return reply({},415);
 const size=Number(req.headers.get('Content-Length'));
 if(!Number.isSafeInteger(size)||size<=0||size>19100000)return reply({},413);
 let form,p,content;
 try{form=await req.formData();p=JSON.parse(form.get('data'));content=validateOffer(p)}catch{return reply({},400)}
 if(!content)return reply({},400);
 const old=p.id?await db.prepare('SELECT * FROM promotions WHERE id=?').bind(p.id).first():null;
 if(p.id&&(!old||p.revision!==old.revision))return reply({},409);
 const files=[],keys=[];
 try{
  for(const slot of mediaSlots){
   const f=form.get(slot);
   let key=p[slot]&&old?.[slot]||null;
   if(f){
    const bytes=await uploadBytes(slot,f);
    key='promotions/'+crypto.randomUUID()+(slot==='video'?'.mp4':'.jpg');
    files.push({key,bytes,type:f.type});
   }
   keys.push(key);
  }
 }catch{return reply({},422)}
 if(!keys[0]&&!content.catalog&&p.status==='active')return reply({},422);
 const id=old?.id||crypto.randomUUID(),args=[p.status,p.priority,p.audience,p.start,p.end,JSON.stringify(content),...keys,user.id];
 const statement=old?db.prepare(`UPDATE promotions SET status=?,priority=?,audience=?,starts=?,ends=?,content=?,cover=?,photo=?,video=?,updated_by=?,
 revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND revision=? AND ${adminGuard}`).bind(...args,id,p.revision,user.id,user.email)
 :db.prepare(`INSERT INTO promotions(status,priority,audience,starts,ends,content,cover,photo,video,updated_by,id)
 SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE ${adminGuard}`).bind(...args,id,user.id,user.email);
 const uploaded=[];
 try{
  for(const f of files){
   await env.MEDIA.put(f.key,f.bytes,{httpMetadata:{contentType:f.type}});
   uploaded.push(f.key);
  }
 }catch(error){if(uploaded.length)await env.MEDIA.delete(uploaded);throw error}
 const result=await statement.run();
 if(!result.meta.changes){
  if(uploaded.length)await env.MEDIA.delete(uploaded);
  return reply({},409);
 }
 const stale=mediaSlots.map(k=>old?.[k]).filter(k=>k&&!keys.includes(k));
 if(stale.length)await env.MEDIA.delete(stale).catch(()=>{});
 return reply({id});
}
