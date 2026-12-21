import {activityIcon,activityType} from './activity_icons.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localDay=value=>{const d=new Date(value);return Number.isFinite(d.valueOf())?new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(d):null;};
// Only the current family's same dog and completed, non-cancelled previous visits.
// Never expose an older share token or use that token to bypass link expiry.
async function previousVisit(db,link){
 if(link.customer_id!==link.dog_customer_id||link.status!=='checked_in')return null;
 let arrived=null;try{arrived=(await db.prepare('SELECT actual_checkin_at FROM stays WHERE id=? AND customer_id=?').bind(link.stay_id,link.customer_id).first())?.actual_checkin_at;}catch(e){if(!/no such column.*actual_checkin_at/i.test(String(e)))throw e;}
 const start=arrived||link.checkin+'T00:00:00+07:00';
 const previous=await db.prepare(`SELECT s.id,s.checkin,s.checkout,s.actual_checkout_at,COUNT(*) OVER() AS previous_count
 FROM stays s JOIN stay_dogs sd ON sd.stay_id=s.id JOIN dogs d ON d.id=sd.dog_id
 WHERE sd.dog_id=? AND d.customer_id=? AND s.customer_id=? AND s.id<>? AND s.cancelled_at IS NULL
 AND s.status='completed' AND s.actual_checkout_at IS NOT NULL AND julianday(s.actual_checkout_at)<=julianday(?)
 ORDER BY julianday(s.actual_checkout_at) DESC,s.id DESC LIMIT 1`).bind(link.dog_id,link.customer_id,link.customer_id,link.stay_id,start).first();
 return {previous,start};
}
async function memoryPhotos(db,previous,link){
 const photos=await db.prepare(`SELECT p.id FROM care_photos p JOIN care_events e ON e.id=p.event_id WHERE e.stay_id=? AND e.dog_id=? AND e.customer_visible=1 ORDER BY e.recorded_at DESC,p.id DESC LIMIT 3`).bind(previous.id,link.dog_id).all();
 return photos.results.map(p=>p.id);
}
export async function timelinePersonalContext(db,link,today){
 const visit=await previousVisit(db,link);if(!visit)return null;
 const {previous,start}=visit;
 if(!previous)return {visit:1,previous:null};
 const [photos,activities,photoHearts,videoHearts]=await Promise.all([
  memoryPhotos(db,previous,link),
  db.prepare(`SELECT kind,activity_label,COUNT(*) AS count FROM care_events WHERE stay_id=? AND dog_id=? AND customer_visible=1 GROUP BY kind,activity_label`).bind(previous.id,link.dog_id).all(),
  db.prepare(`SELECT COUNT(*) AS count FROM care_photo_hearts h JOIN care_photos p ON p.id=h.photo_id JOIN care_events e ON e.id=p.event_id WHERE e.stay_id=? AND e.dog_id=? AND e.customer_visible=1`).bind(previous.id,link.dog_id).first(),
  countVideoHearts()
 ]);
 async function countVideoHearts(){
  let videoHearts=0;try{videoHearts=Number((await db.prepare(`SELECT COUNT(*) AS count FROM care_video_hearts h JOIN care_videos v ON v.id=h.video_id JOIN care_events e ON e.id=v.event_id WHERE e.stay_id=? AND e.dog_id=? AND e.customer_visible=1`).bind(previous.id,link.dog_id).first())?.count||0);}catch(error){if(!/no such table.*care_(?:video_hearts|videos)/i.test(String(error)))throw error;}
  return videoHearts;
 }
 const groups=new Map();for(const row of activities.results){const type=activityType(row),key=type==='custom'?'custom:'+String(row.activity_label||''):type;const item=groups.get(key)||{type,label:type==='custom'?String(row.activity_label||''):'',count:0};item.count+=Number(row.count);groups.set(key,item);}
 return {visit:Number(previous.previous_count)+1,firstDay:localDay(start)===today,previous:{checkin:previous.checkin,checkout:previous.actual_checkout_at,photos,activities:[...groups.values()],hearts:Number(photoHearts?.count||0)+videoHearts}};
}
export async function timelineMemoryPhoto(db,link,id){
 if(link.customer_id!==link.dog_customer_id||link.status!=='checked_in')return null;
 const {previous}=await previousVisit(db,link);
 if(!previous||!(await memoryPhotos(db,previous,link)).includes(id))return null;
 return await db.prepare(`SELECT p.object_key FROM care_photos p JOIN care_events e ON e.id=p.event_id JOIN stays s ON s.id=e.stay_id JOIN stay_dogs sd ON sd.stay_id=s.id AND sd.dog_id=e.dog_id JOIN dogs d ON d.id=e.dog_id
 WHERE p.id=? AND e.dog_id=? AND e.customer_visible=1 AND d.customer_id=? AND s.customer_id=? AND s.status='completed' AND s.cancelled_at IS NULL`).bind(id,link.dog_id,link.customer_id,link.customer_id).first();
}
export function timelineReadStamp(event,videos=[]){
 const text=JSON.stringify([event.recorded_at,event.kind||'',event.activity_label||'',event.note||'',String(event.photos||'').split(',').filter(Boolean).sort(),videos.map(v=>String(v.id)).sort()]);let n=2166136261;for(let i=0;i<text.length;i++)n=Math.imul(n^text.charCodeAt(i),16777619);return (n>>>0).toString(36);
}
export function timelineMilestones(events,lang='th'){
 const en=lang==='en',visible=events.filter(e=>e.customer_visible!==0).sort((a,b)=>a.recorded_at.localeCompare(b.recorded_at)||Number(a.id)-Number(b.id)),out=new Map();
 const add=(e,kind,text)=>{if(!e)return;if(!out.has(e.id))out.set(e.id,[]);out.get(e.id).push({kind,text});};
 add(visible.find(e=>activityType(e)==='food'),'food',en?'First meal update of this stay':'บันทึกมื้อแรกของการเข้าพักนี้');
 add(visible.find(e=>activityType(e)==='walk'),'walk',en?'First walk update of this stay':'บันทึกเดินเล่นครั้งแรกของรอบนี้');
 for(const n of [10,25,50,100])if(visible[n-1])add(visible[n-1],'custom',en?n+' shared moments together':'เก็บความทรงจำด้วยกันครบ '+n+' กิจกรรม');
 return new Map([...out].map(([id,items])=>[id,'<div class="journal-milestones">'+items.map(item=>'<span>'+activityIcon({kind:item.kind})+esc(item.text)+'</span>').join('')+'</div>']));
}
export function timelineMemorySummary(previous,lang='th'){
 const en=lang==='en',labels={food:['ทานอาหาร','Meals'],walk:['เดินเล่น','Walks'],play:['เล่น','Playtime'],rest:['พักผ่อน','Rest'],bath:['อาบน้ำ / ดูแลขน','Bath / grooming'],medicine:['รับยา','Medication'],water:['ดื่มน้ำ','Water'],checkin:['รับเข้า / กลับบ้าน','Arrival / departure'],video:['วิดีโอ','Video'],custom:['กิจกรรมอื่น ๆ','Other activities']};
 if(!Array.isArray(previous.activities))return '';
 const cards=previous.activities.map(item=>{const label=item.type==='custom'&&item.label?item.label:(labels[item.type]||labels.custom)[en?1:0];const unit=en?(item.type==='food'?'meals':'times'):(item.type==='food'?'มื้อ':'ครั้ง');return `<div class="journal-memory-stat">${activityIcon({kind:item.type})}<span>${esc(label)}<strong>${esc(item.count)} <span>${unit}</span></strong></span></div>`;}).join('');
 return `<div class="journal-memory-stats" aria-label="${en?'Previous stay summary':'สรุปการเข้าพักครั้งก่อน'}">${cards}<div class="journal-memory-stat journal-memory-love"><span class="journal-memory-heart" aria-hidden="true">♡</span><span>${en?'Love from your family':'หัวใจจากผู้ปกครอง'}<strong>${esc(previous.hearts||0)} <span>${en?'hearts':'ดวง'}</span></strong></span></div></div><small>${en?'From shared activity records · Hearts on photos and videos':'สรุปจากกิจกรรมที่แบ่งปัน · รวมหัวใจบนภาพและวิดีโอ'}</small>`;
}
export function timelineWelcome(context,{name,route,lang='th'}){
 if(!context?.previous)return '';const en=lang==='en',date=s=>{const value=new Date(typeof s==='string'&&s.length===10?s+'T12:00:00+07:00':s);return Number.isFinite(value.valueOf())?new Intl.DateTimeFormat(en?'en-GB':'th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'}).format(value):'—';},p=context.previous;
 return `<details class="journal-return-memory${context.firstDay?' is-welcome':''}"${context.firstDay?' open':''}><summary><span>${context.firstDay?esc(en?'Welcome home again, '+name:'ยินดีต้อนรับกลับบ้านครับ '+name):en?'Memories from your last stay':'ความทรงจำครั้งก่อน'}</span><span class="journal-memory-toggle" aria-hidden="true">＋</span></summary><div class="journal-return-content"><small>${esc(en?'Recorded visit No. '+context.visit:'การเข้าพักครั้งที่ '+context.visit+' ที่บันทึกไว้')}</small><p>${en?'A little memory from our last time together.':'เก็บความทรงจำจากครั้งก่อนมาต้อนรับน้องครับ'}</p>${timelineMemorySummary(p,lang)}${p.photos.length?'<div class="journal-return-photos" data-count="'+p.photos.length+'">'+p.photos.map(id=>`<a href="${esc(route)}/memories/photos/${id}" target="_blank" rel="noopener" aria-label="${en?'Open a photo from the previous stay':'เปิดภาพจากการเข้าพักครั้งก่อน'}"><img src="${esc(route)}/memories/photos/${id}" loading="lazy" alt="${esc(en?'A previous stay of '+name:'ภาพการเข้าพักครั้งก่อนของ '+name)}"></a>`).join('')+'</div>':''}<small>${esc(date(p.checkin)+' — '+date(p.checkout))}</small></div></details>`;
}
export function timelineReadingMarkup(hasEvents,lang='th'){
 if(!hasEvents)return '';const en=lang==='en';return `<section class="journal-reading" data-journal-reading hidden aria-label="${en?'Your reading progress':'การอ่านไดอารี่ของคุณ'}"><div><small>LITTLE UPDATES FOR YOU</small><p data-reading-status role="status" aria-live="polite"></p></div><div class="journal-reading-actions"><button type="button" data-reading-new hidden></button><button type="button" data-reading-resume hidden>${en?'Continue reading':'อ่านต่อจากครั้งก่อน'} <span aria-hidden="true">↗</span></button></div><small class="journal-reading-note">${en?'Reading progress is saved on this browser.':'จำการอ่านเฉพาะเบราว์เซอร์ที่ใช้อยู่นี้'}</small></section>`;
}
export const timelinePersonalCss=`
.journal-reading{margin:0 0 18px;padding:16px 18px;border:1px solid var(--customer-line);border-radius:18px;background:var(--customer-surface);color:var(--customer-charcoal)}.journal-reading[hidden]{display:none}.journal-reading>div>small{font-size:9px;letter-spacing:.15em;color:var(--customer-rose-dark)}.journal-reading p{margin:5px 0 10px;font-size:14px}.journal-reading-actions{display:flex;flex-wrap:wrap;gap:8px}.journal-reading button{font:inherit;font-size:12px;min-height:42px;padding:9px 13px;border-radius:12px;border:1px solid var(--customer-line);background:var(--customer-soft);color:var(--customer-charcoal);cursor:pointer}.journal-reading-note{display:block;font-size:10px;color:var(--customer-muted);margin-top:10px}.journal-unread-badge{font:500 10px/1.4 system-ui,sans-serif;color:var(--customer-charcoal);background:var(--customer-soft);padding:4px 8px;border-radius:20px;margin-inline-start:auto;flex:none}
.journal-return-memory{border:1px solid var(--customer-line);border-radius:15px;padding:12px 15px;margin-bottom:22px;background:var(--customer-ivory)}.journal-return-memory>summary{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;font-size:13px;font-weight:600;list-style:none}.journal-return-memory>summary::-webkit-details-marker{display:none}.journal-return-memory.is-welcome>summary{font:600 clamp(21px,4vw,30px)/1.5 Georgia,serif;color:var(--customer-charcoal)}.journal-return-memory[open] .journal-memory-toggle{transform:rotate(45deg)}.journal-memory-toggle{flex:none;font:20px/1 system-ui;transition:transform .2s}.journal-return-content{padding-top:12px}.journal-return-content p{font-size:13px!important;line-height:1.7;margin:7px 0 12px!important}.journal-return-content small{font-size:11px!important;letter-spacing:0!important}.journal-return-photos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}.journal-return-photos[data-count="2"]{grid-template-columns:repeat(2,minmax(0,1fr))}.journal-return-photos[data-count="1"]{grid-template-columns:1fr}.journal-return-photos[data-count="1"] img{max-height:190px}.journal-return-content>small{display:block}.journal-return-photos img{display:block;aspect-ratio:1;width:100%;object-fit:cover;border-radius:10px}
.journal-memory-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0 10px}.journal-memory-stat{display:flex;align-items:center;gap:10px;padding:13px 12px;border:1px solid var(--customer-line);border-radius:14px;background:var(--customer-surface);color:var(--customer-charcoal);min-width:0;font-size:12px;line-height:1.5}.journal-memory-stat>span:last-child{min-width:0;overflow-wrap:anywhere}.journal-memory-stat strong{display:block;font-size:22px;font-weight:600;line-height:1.4}.journal-memory-stat strong>span{font-size:12px;font-weight:400}.journal-memory-heart{font:30px/1 system-ui;color:#a14856;flex:0 0 30px;text-align:center}.journal-memory-love{background:#fff3ed}.journal-memory-stat .journal-activity-icon{flex:0 0 30px}@media(min-width:700px){.journal-memory-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}
.journal-milestones{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0}.journal-milestones>span{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--customer-line);border-radius:10px;color:var(--customer-charcoal);background:var(--customer-ivory);font-size:11px}.journal-milestones .journal-activity-icon{width:18px;height:18px;flex-basis:18px;background:none!important;border:0!important;color:inherit!important}.journal-milestones svg{width:18px;height:18px}
body[data-journal].rewards-vip-timeline :is(.journal-reading,.journal-return-memory,.journal-milestones>span){border-color:var(--vip-honey);color:var(--vip-espresso)}
@media(prefers-reduced-motion:no-preference){.journal-return-memory.is-welcome{animation:journal-welcome-in .65s ease-out both}@keyframes journal-welcome-in{from{opacity:.3;transform:translateY(8px)}to{opacity:1;transform:none}}}
@media print{.journal-reading{display:none!important}.journal-return-memory:not([open]){display:none}}
`;
