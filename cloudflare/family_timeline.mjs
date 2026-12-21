// Bind the family URL to this exact stay and the full set of live, revocable links.
// A single pet URL cannot be used to discover siblings.
export async function familyPath(rows){
 if(rows.length<2||rows.some(r=>!/^[a-zA-Z0-9_-]{43}$/.test(r.token||'')||r.stay_id!==rows[0].stay_id))return null;
 const pets=[...rows].sort((a,b)=>a.dog_id-b.dog_id);
 const data=JSON.stringify(['lp-family-v1',pets[0].stay_id,pets.map(p=>[p.dog_id,p.token])]);
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
 const code=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
 return '/updates/'+pets[0].token+'/together/'+code;
}

export const stayFamilySql=`SELECT s.id stay_id,d.id dog_id,d.name dog_name,s.customer_id,l.token,
 EXISTS(SELECT 1 FROM dog_photos p WHERE p.dog_id=d.id) has_photo
 FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id JOIN dogs d ON d.id=sd.dog_id AND d.customer_id=s.customer_id
 LEFT JOIN care_share_links l ON l.stay_id=s.id AND l.dog_id=d.id
 WHERE s.id=? AND s.cancelled_at IS NULL AND d.archived=0 ORDER BY d.id`;

export async function familyInfo(rows,dogId,origin){
 if(rows.length<2||!rows.some(r=>r.dog_id===dogId))return {};
 const path=origin&&await familyPath(rows);
 return {family_pets:rows.map(({token,...pet})=>pet),family_url:path?origin+path:null};
}

// Collapse only copies of the same submission with identical visible content.
export function groupEvents(events){
 const groups=new Map();
 for(const e of events){
  const source=/^bulk:\d+:(\d+):/.exec(e.cloud_create_key||'')?.[1]||String(e.id);
  const key=JSON.stringify([source,e.recorded_at,e.kind,e.activity_label,e.note,e.photos.map(x=>x[1]),e.videos.map(x=>x[1])]);
  if(!groups.has(key))groups.set(key,{...e,members:[]});
  groups.get(key).members.push(e);
 }
 return [...groups.values()];
}

export async function familyPage(env,url,token,{shareActive,escape,careActivityName,respond,missing}){
 const db=env.DB;
 const stay=await db.prepare(`SELECT s.id FROM care_share_links l JOIN stays s ON s.id=l.stay_id
  LEFT JOIN system_settings cfg ON cfg.key='care_link_hours' WHERE l.token=? AND ${shareActive}`).bind(token).first();
 if(!stay)return missing();
 const [roster,feed]=await db.batch([
  db.prepare(stayFamilySql).bind(stay.id),
  db.prepare(`SELECT e.id,e.dog_id,e.recorded_at,e.note,e.kind,e.activity_label,e.cloud_create_key,
    (SELECT json_group_array(json_array(p.id,p.object_key)) FROM care_photos p WHERE p.event_id=e.id) photos,
    (SELECT json_group_array(json_array(v.id,v.object_key,v.poster_key IS NOT NULL)) FROM care_videos v WHERE v.event_id=e.id) videos
   FROM care_events e JOIN stays s ON s.id=e.stay_id LEFT JOIN system_settings cfg ON cfg.key='care_link_hours'
   WHERE s.id=? AND e.customer_visible=1 AND ${shareActive} ORDER BY e.recorded_at DESC,e.id DESC`).bind(stay.id)
 ]);
 const pets=roster.results;
 if(await familyPath(pets)!==url.pathname)return missing();
 const byId=new Map(pets.map(p=>[p.dog_id,p]));
 const lang=url.searchParams.get('lang')==='en'?'en':'th',en=lang==='en',t=(th,eng)=>en?eng:th;
 const chosen=Number(url.searchParams.get('pet')||0);
 if(chosen&&!byId.has(chosen))return missing();
 const events=groupEvents(feed.results.filter(e=>byId.has(e.dog_id)).map(e=>({...e,photos:JSON.parse(e.photos),videos:JSON.parse(e.videos)})));
 const route=p=>'/updates/'+p.token;
 const name=p=>escape(p.dog_name);
 const filter=(id,label)=>`<a href="?lang=${lang}&amp;pet=${id}" ${chosen===id?'aria-current="page"':''}>${label}</a>`;
 const date=new Intl.DateTimeFormat(en?'en-GB':'th-TH',{weekday:'long',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 let previous='';
 const cards=events.filter(e=>!chosen||e.members.some(m=>m.dog_id===chosen)).map(e=>{
  const day=e.recorded_at.slice(0,10),head=day===previous?'':'<h2>'+date.format(new Date(day+'T00:00:00Z'))+'</h2>';
  previous=day;
  const base=route(byId.get(e.dog_id));
  return `${head}<article><small>${escape(e.recorded_at.slice(11,16))} · ${escape(careActivityName(e,lang))}</small>
   <h3>${e.members.map(m=>name(byId.get(m.dog_id))).join(' &amp; ')}</h3><p>${escape(e.note)}</p>
   <div class="photos">${e.photos.map(([id])=>`<a href="${base}/photos/${id}"><img loading="lazy" alt="${t('รูปกิจกรรม','Activity photo')}" src="${base}/photos/${id}"></a>`).join('')}</div>
   ${e.videos.map(([id,key,poster])=>`<video controls playsinline preload="none" ${poster?'poster="'+base+'/videos/'+id+'/poster.jpg"':''} src="${base}/videos/${id}"></video>`).join('')}
   <footer>${e.members.map(m=>{const p=byId.get(m.dog_id);return `<a href="${route(p)}?lang=${lang}#event-${m.id}">${t('ส่งใจ / ตอบกลับ','React / reply')} · ${name(p)} ↗</a>`}).join('')}</footer></article>`;
 }).join('');
 const title=pets.map(name).join(' &amp; ');
 return respond(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title} - ${t('ไทม์ไลน์ครอบครัว','Family timeline')} · Little Paws</title>
 <style>@font-face{font-family:LP;src:url(/updates/${token}/font.woff2)}
 *{box-sizing:border-box}body{margin:0;background:#f6ebda;color:#492c1c;font:16px/1.55 LP,system-ui;overflow-wrap:anywhere}
 main{max-width:740px;margin:auto;padding:16px 12px 72px}header,article{border-radius:22px;padding:clamp(16px,4vw,28px);border:1px solid #dfc6a6;margin-bottom:14px;background:#fffaf2}
 header{background:linear-gradient(130deg,#794b2a,#351d11);color:#ffefd9}header b{font:700 26px Georgia}header a{float:right;color:inherit;padding:8px}
 h1{font-size:clamp(24px,5vw,34px);margin:6px 0}h2{font-size:18px;margin:22px 4px 10px}h3{font-size:21px;margin:5px 0}small{color:#80512d}p{white-space:pre-wrap;margin:8px 0 14px}
 nav,footer{display:flex;gap:8px;flex-wrap:wrap}nav{position:sticky;top:0;background:#f6ebdaf7;padding:10px 0;max-height:30vh;overflow:auto}
 a{color:#6a3c1c}nav a,footer a{display:flex;align-items:center;gap:7px;border-radius:24px;background:#fff9ed;border:1px solid #dbc1a3;padding:7px 14px;text-decoration:none;min-height:44px}
 nav img{width:32px;height:32px;object-fit:cover;border-radius:50%}a[aria-current]{background:#673e23;color:white}
 .photos{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:6px}
 .photos img,video{display:block;width:100%;max-height:75vh;border-radius:14px}video{background:#241812;margin-top:8px}footer{margin-top:12px}footer a{font-size:14px}
 </style><main><header><a href="?pet=${chosen}&amp;lang=${en?'th':'en'}">${en?'TH':'EN'}</a><b>Little Paws</b>
 <p>${t('ไทม์ไลน์ครอบครัว','Family timeline')}</p><h1>${title}</h1></header>
 <nav>${filter(0,t('ทั้งหมด','All'))}${pets.map(p=>filter(p.dog_id,(p.has_photo?'<img src="'+route(p)+'/profile.jpg" alt="">':'')+name(p))).join('')}</nav>
 ${cards||'<p>'+t('ยังไม่มีกิจกรรม','No activities yet')+'</p>'}</main></html>`,200,{'Content-Type':'text/html; charset=utf-8','Content-Language':lang});
}
