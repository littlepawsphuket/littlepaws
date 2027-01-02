import {rewardsConfig} from './rewards/settings.mjs';
import {signature} from './stay_pass/collections.mjs';
import {initialPlan,pricePreview} from './stay_pass/pricing.mjs';
import {staffAsset} from './staff_assets.mjs';
import {videoRange} from './care_videos.mjs';

export const seed={
 id:'stay-pass',name:'Little Paws Stay Pass',status:'draft',audience:'all',priority:10,start:'',end:'',
 title_th:'Little Paws Stay Pass',title_en:'Little Paws Stay Pass',
 brief_th:'ซื้อวันฝากล่วงหน้า เลือกใช้ทีละวันได้ตามวันว่าง ไม่ต้องฝากติดกัน',
 brief_en:'Prepay for stays and use your days as you go, subject to availability.',
 body_th:'ทริปสั้นหรือทริปยาวก็วางแผนได้ เลือกแพ็กเกจตามขนาดน้อง แล้วแบ่งใช้ได้หลายครั้ง',
 body_en:'Choose a package for your dog’s size and split your days across multiple stays.',
 terms_th:'กรุณาจองล่วงหน้าและรอการยืนยันทุกครั้ง ขึ้นอยู่กับวันว่างและเงื่อนไขของแพ็กเกจ',
 terms_en:'Advance booking and confirmation required. Subject to availability and package terms.',
 price_th:'',price_en:'',cta_th:'LINE @littlephuket',cta_en:'LINE @littlephuket',url:'https://lin.ee/9luEUW4',catalog:true
};
// Public demo reads only these approved files, never a staff draft or a customer record.
export const sampleMedia={
 photo:'promotions/7925a339-5aeb-03cb-36a6-19759c4bf106.jpg',
 video:'promotions/4b721628-3de5-96c7-7fde-9e80032b4580.mp4'
};
export const mediaSlots=['cover','photo','video'];
export const active="status='active' AND (starts='' OR starts<=?) AND (ends='' OR ends>?)";
export function unpack(row){
 return {...JSON.parse(row.content),reel:row.video===sampleMedia.video,id:row.id,revision:row.revision,status:row.status,priority:row.priority,
  audience:row.audience,start:row.starts,end:row.ends,cover:row.cover,photo:row.photo,video:row.video};
}
export function bangkok(now=new Date()){return new Date(now.getTime()+25200000).toISOString().slice(0,16)}
export function destination(value){
 try{
  const u=new URL(value);
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
    ['lin.ee','line.me','littlepawsphuket.com','www.littlepawsphuket.com'].includes(u.hostname)&&
    (!u.hostname.endsWith('littlepawsphuket.com')||['/','/book'].includes(u.pathname))&&!u.search&&!u.hash;
 }catch{return false}
}
export async function selectOffer(db,customer,tier,now=new Date()){
 const at=bangkok(now);
 const {results}=await db.prepare('SELECT * FROM promotions WHERE '+active+' ORDER BY priority DESC,id ASC').bind(at,at).all();
 let pass;
 for(const row of results){
  if(row.audience==='all'||row.audience===tier)return unpack(row);
  if(!['no_pass','expiring'].includes(row.audience))continue;
  if(pass===undefined){
   const iso=now.toISOString();
   pass=await db.prepare(`SELECT MIN(expires_at) expiry FROM stay_passes WHERE customer_id=? AND status='active'
    AND purchase_at<=? AND expires_at>?`).bind(customer,iso,iso).first().catch(()=>null);
  }
  if(pass&&(row.audience==='no_pass'?pass.expiry===null:pass.expiry&&Date.parse(pass.expiry)<=now.getTime()+30*86400000))return unpack(row);
 }
 return null;
}

export async function catalog(db){
 const classic=initialPlan(),vipMonths=db?(await rewardsConfig(db)).vip_validity_years*12:12;
 const products=[['LP-SP-15','Classic',classic,3],[signature.code,'Signature',{...classic,
  credit_units:signature.days*4,validity_months:signature.months,discount_bps:signature.discountBps},signature.rolloverDays]];
 const rows=db?(await db.prepare(`SELECT p.code,v.config,r.prices FROM stay_pass_plans p
 JOIN stay_pass_price_versions r ON r.plan_id=p.id JOIN stay_pass_plan_versions v ON v.id=r.plan_version_id
 WHERE p.code IN (?,?) AND r.effective_at=(SELECT MAX(effective_at) FROM stay_pass_price_versions
 WHERE plan_id=p.id AND effective_at<=?)`).bind(products[0][0],products[1][0],new Date().toISOString()).all()).results:null;
 return products.flatMap(([code,name,plan,roll])=>{
  const row=rows?.find(r=>r.code===code);
  if(rows&&!row)return [];
  const c=row?JSON.parse(row.config):plan;
  if(c.credit_units!==plan.credit_units||c.validity_months!==plan.validity_months)return [];
  const prices=row?JSON.parse(row.prices):pricePreview(c).prices;
  const list=['small','medium','large','xl'].map(k=>prices[k]);
  if(!list.every(p=>Number.isSafeInteger(p?.sale_cents)&&p.sale_cents>0))return [];
  return [{name,vip:code===signature.code?signature.months:vipMonths,days:c.credit_units/4,months:c.validity_months,roll,prices:list.map(p=>p.sale_cents/100),
   discount:list.every(p=>p.discount_bps===list[0].discount_bps)?list[0].discount_bps/100:0}];
 });
}

// Also serialized for the staff preview. All authored text stays plain text.
export function offerHTML(p,en,detail=false,plans=[],base='/offers',preview=false){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const t=(th,eng)=>en?eng:th,field=k=>esc(p[k+(en?'_en':'_th')]);
 const src=k=>esc(preview&&/^(blob:|data:image\/jpeg;base64,)/.test(p[k])?p[k]:base+'/'+p.id+'/'+k+'?v='+p.revision);
 const image=p.cover?src('cover'):base+'/dogs';
 const label=t('แนะนำจาก Little Paws','Little Paws recommends');
 const href=preview?'':esc(detail?p.url:base+'/'+p.id+'?lang='+(en?'en':'th'));
 return `<div class="lp-offer">
 <div class="offer-cover${p.cover?'':' original'}"><img src="${image}" alt="" loading="lazy">${p.cover?'':'<img class="offer-logo" src="'+base+'/logo" alt="Little Paws Homestay Phuket">'}</div>
 <div class="offer-copy"><div class="offer-label">${label} <b>${t('โปรโมชั่น','Promotion')}</b></div>
 <h2>${field('title')}</h2><p>${field('brief')}</p>
 ${detail?`<p>${field('body')}</p>
 ${p.video?`<div class="offer-player"><video controls playsinline preload="none" aria-label="${field('title')}" ${p.reel?'class="offer-reel"':''} src="${src('video')}"></video>
 ${!preview&&p.reel?`<button class="offer-start" type="button" hidden><img src="/offers/dogs" alt=""><span>▶ &nbsp;${t('เล่นวิดีโอ','Play video')} · 0:28</span></button>`:''}</div>`:''}
 ${p.photo?`<a class="offer-photo" ${preview?'':'href="'+src('photo')+'" target="_blank" rel="noopener noreferrer"'}><img src="${src('photo')}" alt="${field('title')}" loading="lazy">${preview?'':t('แตะเพื่อดูภาพเต็ม','Open full image')+' ↗'}</a>`:''}
 ${p.catalog?plans.map(x=>`<section><strong>${x.name} Stay Pass · ${x.days} ${t('วัน','days')}</strong>
 <p>${x.discount?t('ลด ','Save ')+x.discount+'% · ':''}${t('อายุ ','Valid for ')+x.months+t(' เดือน',' months')}</p>
 <div class="offer-prices">${x.prices.map((v,i)=>'<span>'+['S','M','L','XL'][i]+' <b>฿'+v.toLocaleString('en-US')+'</b></span>').join('')}</div>
 <p>${t('VIP เมื่อซื้อครั้งแรก ','First pass VIP · ')+x.vip+t(' เดือน',' months')}<br>${t('ซื้อต่อ ทบวันได้สูงสุด ','Renew to roll over up to ')+x.roll+t(' วัน',' days')}</p></section>`).join('')||t('สอบถามแพ็กเกจปัจจุบันทาง LINE','Ask us about current packages on LINE'):''}
 <strong>${field('price')}</strong><p>${field('terms')}</p>`:''}
 <a class="offer-link" ${preview?'':'href="'+href+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"'}>${detail?field('cta'):t('ดูรายละเอียด','View details')} ↗</a></div></div>`;
}
export const offerCSS=`
.lp-offer{font:16px/1.55 system-ui,sans-serif;background:#fffaf1;color:#513528;border:1px solid #dcc5a5;border-radius:24px;overflow:hidden;margin:18px auto;max-width:580px;overflow-wrap:anywhere;box-shadow:0 8px 24px #6940150c}
.offer-cover{aspect-ratio:16/9;position:relative;background:#f4e4d0}
.lp-offer .offer-cover img{display:block;width:100%;height:100%;position:absolute;object-fit:cover}
.lp-offer .original img{object-fit:contain;width:78%;right:0;bottom:0;height:90%}
.lp-offer .original .offer-logo{width:31%;height:40%;left:5%;top:6%}
.offer-copy{padding:18px}.lp-offer .offer-label{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;color:#815332;font-size:13px;font-weight:600}
.offer-label b{background:#f4e5c8;border-radius:30px;padding:4px 10px}
.lp-offer h2{font:600 25px/1.3 Georgia,serif;margin:12px 0 4px;color:#513528}
.lp-offer p{margin:6px 0 16px;white-space:pre-line}
.lp-offer .offer-link{display:block;text-align:center;border-radius:14px;text-decoration:none;background:#285745;color:white!important;padding:12px;font-weight:600}
.lp-offer section{background:#f7eddf;padding:14px;border-radius:16px;margin:15px 0}
.offer-prices{display:grid;grid-template-columns:1fr 1fr;gap:8px}.offer-prices span{background:#fffaf1;padding:6px;border-radius:8px}
.offer-copy img,.offer-copy video{display:block;width:100%;max-height:78vh;object-fit:contain;border-radius:16px;margin:14px auto}
.offer-player{position:relative}
.offer-player .offer-start{position:absolute;inset:0;margin:auto;width:min(100%,40vh);height:100%;cursor:pointer;border:0;border-radius:16px;background:linear-gradient(155deg,#fff6e3,#ebcba8)}
.offer-start img{width:88%;margin:0 auto 18px}
.offer-start span{display:inline-block;padding:12px 18px;background:#285745;color:#fff;border-radius:30px;font-weight:600}
.offer-copy video.offer-reel{aspect-ratio:9/16;max-width:min(100%,40vh);margin-inline:auto;background:#35251c}
.offer-photo{display:block;text-align:center;color:#67462d;font-size:14px;margin:14px auto}
.offer-photo img{margin:0 auto 4px}
@media print{.lp-offer{display:none!important}}`;
export function offerTemplate(p,en){
 return p?'<style>'+offerCSS+'</style><template id="lp-promotion"><div class="journal-offer"><span class="journal-ad" aria-label="'+(en?'Advertisement':'โฆษณา')+'">Ad</span>'+offerHTML(p,en)+'</div></template>':'';
}

export async function offerRoute(request,env,admin=false){
 const u=new URL(request.url),path=u.pathname.slice(admin?'/api/promotions/'.length:'/offers/'.length);
 const missing=()=>new Response(null,{status:404});
 if(!['GET','HEAD'].includes(request.method))return missing();
 if(path==='dogs'||path==='logo')return staffAsset(request,path==='dogs'?'balen-gucci-relax.webp':'little-paws-logo.png',env);
 const match=/^(stay-pass|demo|[a-f0-9-]{36})(?:\/(cover|photo|video))?$/.exec(path);
 if(!match)return missing();
 const [,id,slot]=match,at=bangkok();
 let p={...seed,id:'demo',revision:6,reel:true};
 if(id==='demo'&&env.MEDIA){
  if(slot)p[slot]=sampleMedia[slot];
  else await Promise.all(Object.entries(sampleMedia).map(async ([kind,key])=>{
   if(await env.MEDIA.head(key).catch(()=>null))p[kind]=key;
  }));
 }
 if(id!=='demo'){
  const row=await env.DB.prepare('SELECT * FROM promotions WHERE id=?'+(admin?'':' AND '+active)).bind(id,...(admin?[]:[at,at])).first();
  if(!row)return missing();
  p=unpack(row);
 }
 const headers={'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
 if(slot){
  const key=p[slot];
  if(!key||!/^promotions\/[a-f0-9-]{36}\.(jpg|mp4)$/.test(key))return missing();
  const range=request.headers.get('Range');
  const info=range||request.method==='HEAD'?await env.MEDIA.head(key):null;
  if((range||request.method==='HEAD')&&!info)return missing();
  const part=range?videoRange(range,info.size):null;
  if(part===false)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+info.size}});
  const obj=request.method==='HEAD'?info:await env.MEDIA.get(key,part?{range:part}:{});
  if(!obj)return missing();
  headers['Content-Type']=slot==='video'?'video/mp4':'image/jpeg';
  headers['Accept-Ranges']='bytes';
  headers['Content-Length']=String(part?.length??obj.size);
  if(part)headers['Content-Range']='bytes '+part.offset+'-'+(part.offset+part.length-1)+'/'+obj.size;
  return new Response(obj.body,{status:part?206:200,headers});
 }
 const en=u.searchParams.get('lang')==='en',nonce=crypto.randomUUID();
 headers['Content-Type']='text/html; charset=utf-8';
 headers['Content-Security-Policy']="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; media-src 'self'; frame-ancestors 'none'; base-uri 'none'; script-src 'nonce-"+nonce+"'";
 const plans=p.catalog?await catalog(id==='demo'?null:env.DB).catch(()=>[]):[];
 return new Response(`<!doctype html><html lang="${en?'en':'th'}"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Little Paws · ${en?'Promotion':'โปรโมชั่น'}</title>
 <style>${offerCSS}body{margin:16px auto;padding:0 14px;background:#f4ebde;max-width:580px}button{padding:12px;border:none;border-radius:25px;background:white;color:#513528;font:16px system-ui}</style>
 <button>← ${en?'Back to timeline':'กลับไปไทม์ไลน์'}</button>
 <main>${offerHTML(p,en,true,plans)}</main><script nonce="${nonce}">document.querySelector('button').onclick=()=>{if(history.length>1)history.back();else window.close()};
 const start=document.querySelector('.offer-start');
 if(start){
  const video=document.querySelector('.offer-reel');
  start.hidden=false;
  video.addEventListener('play',()=>start.hidden=true);
  start.onclick=()=>{start.hidden=true;video.play().catch(()=>{start.hidden=false})};
 }
 </script></html>`,{headers});
}
