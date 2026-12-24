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

// The family counter belongs to the stay, never to the first pet in the URL.
export async function familyViewCount(db,stayId){
 try{
  const row=await db.prepare('SELECT view_count FROM care_family_views WHERE stay_id=?').bind(stayId).first();
  return row?.view_count??0;
 }catch(error){
  if(/no such table: (?:main\.)?care_family_views/i.test(String(error)))return null;
  throw error;
 }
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

export async function familyFeed(env,url,token,shareActive){
 const db=env.DB;
 const stay=await db.prepare(`SELECT s.id FROM care_share_links l JOIN stays s ON s.id=l.stay_id
  LEFT JOIN system_settings cfg ON cfg.key='care_link_hours' WHERE l.token=? AND ${shareActive}`).bind(token).first();
 if(!stay)return null;
 const [roster,feed]=await db.batch([
  db.prepare(stayFamilySql).bind(stay.id),
  db.prepare(`SELECT e.id,e.dog_id,e.recorded_at,e.note,e.kind,e.activity_label,e.cloud_create_key,
    (SELECT json_group_array(json_array(p.id,p.object_key)) FROM care_photos p WHERE p.event_id=e.id) photos,
    (SELECT json_group_array(json_array(v.id,v.object_key,v.poster_key IS NOT NULL)) FROM care_videos v WHERE v.event_id=e.id) videos
   FROM care_events e JOIN stays s ON s.id=e.stay_id LEFT JOIN system_settings cfg ON cfg.key='care_link_hours'
   WHERE s.id=? AND e.customer_visible=1 AND ${shareActive} ORDER BY e.recorded_at DESC,e.id DESC`).bind(stay.id)
 ]);
 const pets=roster.results;
 if(await familyPath(pets)!==url.pathname)return null;
 const byId=new Map(pets.map(p=>[p.dog_id,p]));
 const chosen=Number(url.searchParams.get('pet')||0);
 if(chosen!==0&&!byId.has(chosen))return null;
 const selected=chosen?[byId.get(chosen)]:pets;
 const events=groupEvents(feed.results.filter(e=>byId.has(e.dog_id)).map(e=>({...e,photos:JSON.parse(e.photos),videos:JSON.parse(e.videos)})))
   .filter(e=>!chosen||e.members.some(m=>m.dog_id===chosen))
   .map(group=>{
     const event=group.members.find(m=>m.dog_id===chosen)||group.members[0];
     return {...event,photos:event.photos.map(([id])=>id).join(','),route:'/updates/'+byId.get(event.dog_id).token,
       members:group.members.map(m=>({id:m.id,name:byId.get(m.dog_id).dog_name,route:'/updates/'+byId.get(m.dog_id).token}))};
   });
 return {stayId:stay.id,pets,chosen,selected,events,path:url.pathname};
}

export function familyNavigation({pets,chosen},escape,en){
 const tab=(id,label)=>`<a href="?lang=${en?'en':'th'}&amp;pet=${id}"${id===chosen?' aria-current="page"':''}>${label}</a>`;
 return `<nav class="family-switch" aria-label="${en?'Family timeline':'ไทม์ไลน์ครอบครัว'}">${tab(0,en?'All pets':'ทั้งหมด')}${pets.map(p=>tab(p.dog_id,(p.has_photo?'<img src="/updates/'+p.token+'/profile.jpg" alt="">':'')+escape(p.dog_name))).join('')}</nav>`;
}

export const familyCss=`
.family-switch{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
.family-switch a{display:flex;align-items:center;gap:7px;padding:6px 14px;min-height:44px;max-width:100%;overflow-wrap:anywhere;border:1px solid #d9bb96;border-radius:24px;background:#fffbf5;color:#603719;text-decoration:none}
.family-switch img{width:32px;height:32px;border-radius:50%;object-fit:cover}
.family-switch a[aria-current]{background:#633a21;color:#fff}
.journal-event .family-names{display:block;font-weight:700;margin:8px 0;overflow-wrap:anywhere}
`;
