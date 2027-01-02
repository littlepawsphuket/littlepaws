import {offerTemplate,seed as promoSeed} from './promotions.mjs';
import {installTimelineVideos,timelineVideoCss} from './timeline_video.mjs';
import {mountMedals,medalCss} from './medal_ui.mjs';
import {medals,journeyPanel,medalShortcut,routeCss} from './stay_journey.mjs';
import {missingLevels,missingReactionButton} from './missing_reaction.mjs';
import {installMissingReaction} from './missing_reaction_ui.mjs';
import {activityShareButton,installActivityShare} from './activity_share.mjs';
import {timelineMilestones,timelineReadStamp} from './timeline_personal.mjs';
import {activityIcon,timelineFootprint} from './activity_icons.mjs';
import {installRequiredIndicators} from './required_fields.mjs';
import {installCustomerReveal} from './customer_scroll_reveal.mjs';
import {installTimelineJourney} from './timeline_journey.mjs';
import {diaryHeadlines,nextDiaryHeadline,installDiaryHeadline} from './diary_headlines.mjs';
import {installTimelineDelight} from './timeline_delight_ui.mjs';
import {journalParts,journalCss} from './timeline_journal.mjs';
import {installTimelineJournal} from './timeline_journal_ui.mjs';
import {storedArchive} from './portable_archive.mjs';
import {timelineHeader,timelineHeaderCss} from './timeline_header.mjs';
import {customerBrandCss} from './customer_brand.mjs';
import {careGalleryCss} from './care_gallery_styles.mjs';
import {interactionCss} from './care_interactions.mjs';
import {installCarePhotoViewer} from '../app/static/care-gallery.js';
const route='/demo/timeline';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const demoDays=['2026-11-24','2026-11-25','2026-11-26'];
// Fixed seeded shuffle: random-looking counts stay consistent when a family refreshes.
const pools={home:['arrival','portrait','rest','rest2'],meal:['meal','meal2','portrait','arrival'],outdoor:['garden','garden2','play','play2'],rest:['rest','rest2','portrait','arrival']};
let seed=20261205;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const pickPhotos=kind=>{const pool=[...pools[kind]];for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}return pool.slice(0,1+Math.floor(random()*4));};
// Entirely fictional examples; no customer records, media keys or share tokens.
const events=[
 [0,'10:00','เช็กอิน','Check-in','🏡 Welcome Home, Mali! 🐶🩷\nมะลิมาถึงแล้วครับ ขอสำรวจบ้านใหม่ก่อนนิดนึง หางแกว่งไม่หยุดเลย','Welcome home, Mali! 🏡🐶 A little sniff around her new home with a very happy tail.','home'],
 [0,'11:30','เดินเล่น','Garden walk','ออกมาทำความรู้จักสวนกันครับ 🐾🌿\nดมสำรวจเพลินเลย เดินตามพี่ต้อย ๆ เป็นเด็กดีมากครับ','Getting to know the garden! 🐾🌿 Sniffing around and happily following her carer.','outdoor'],
 [0,'13:30','พักผ่อน','Rest time','บ่ายนี้จัดที่นอนให้น้องแล้วครับ นอนพักในห้องแอร์สบาย ๆ\nเริ่มคุ้นกับบ้านแล้วนะ 😴🩷','Her cosy bed is ready. A comfortable indoor afternoon rest, already settling in. 😴🩷','rest'],
 [0,'17:30','ทานอาหาร','Mealtime','มื้อเย็นวันแรก ทานเกือบหมดเลยครับ 😋\nอิ่มแล้วพักก่อนนะ เดี๋ยวพี่เติมน้ำสะอาดให้ครับ','First dinner nearly finished! 😋 Time for a little rest and fresh drinking water.','meal'],
 [0,'20:30','พักผ่อน','Rest time','คืนนี้นอนใกล้ ๆ พี่คนดูแลครับ หลับปุ๋ยแล้วค้าบบ 😴😴😴','Settled near her carer for the first night. Fast asleep! 😴😴😴','rest'],
 [1,'08:15','ทานอาหาร','Mealtime','หม่ำ ๆ ข้าวเช้าเรียบร้อยแล้วครับ หมดเกลี้ยงเลย 😋😋😋\nเติมน้ำสะอาดให้น้องพร้อมแล้วครับ','Breakfast all finished! 😋 Fresh drinking water is ready too.','meal'],
 [1,'10:00','เดินเล่น','Garden walk','เช้านี้ตื่นมาอารมณ์ดี พามาเดินเล่นชมสวนครับ 🐶🌿\nวันนี้มั่นใจขึ้นเยอะเลย','A cheerful morning walk in the garden. Much more confident today! 🐶🌿','outdoor'],
 [1,'13:00','พักผ่อน','Rest time','เล่นเสร็จกลับมางีบในบ้านครับ นอนสบายมาก\nฝันดีนะคนเก่ง 😴🐾','Back indoors for a nap after play. Sweet dreams, little one. 😴🐾','rest'],
 [1,'16:00','เล่น','Playtime','ชวนพี่ ๆ เล่นคับ 🐶🩷\nลูกบอลคู่ใจมาแล้ว เล่นเสร็จพักจิบน้ำกันก่อนนะ','Inviting her carers to play! 🐶🩷 A favourite ball, then a drink and a rest.','outdoor'],
 [1,'18:00','ทานอาหาร','Mealtime','ข้าวเย็นเรียบร้อยครับ วันนี้ทานได้ดีเลย\nอิ่มแล้วก็นั่งพักชิล ๆ เป็นเด็กดีมากครับ 🩷','Dinner finished with a good appetite, followed by a relaxed rest. 🩷','meal'],
 [2,'08:00','ทานอาหาร','Mealtime','เช้าวันสุดท้ายแล้วครับ มื้อเช้าทานเรียบร้อย\nยังร่าเริงเหมือนเดิมเลย 🥣🩷','Last morning of this little stay. Breakfast finished and still her cheerful self! 🥣🩷','meal'],
 [2,'10:00','เล่น','Playtime','เล่นกับลูกบอลอีกสักรอบครับ 🐶🥎\nเดี๋ยวค่อยเข้าไปพักในบ้านกันนะ','One more little ball game before a comfortable rest indoors. 🐶🥎','outdoor'],
 [2,'12:00','พักผ่อน','Rest time','งีบกลางวันรอคุณพ่อคุณแม่มารับครับ 😴\nของส่วนตัวเก็บเตรียมไว้ให้เรียบร้อยแล้วนะ','A midday nap while waiting for her family. Her belongings are packed and ready. 😴','rest'],
 [2,'14:00','เดินเล่นในสวน · วิดีโอ','Garden walk · video','มาเดินเล่นในสวนรอบสุดท้ายก่อนกลับบ้านครับ 🐶🏡🥰\nเก็บคลิปน่ารัก ๆ มาฝากคุณพ่อคุณแม่ด้วยนะ','One last garden walk before home time! A little video for her family. 🐶🏡🥰','outdoor','garden-walk.mp4'],
 [2,'15:00','กลับบ้าน','Home time','กลับบ้านแล้วค้าบ 🏡🩷\nขอบคุณที่มาพักกับเรานะมะลิ ไว้มาเล่นด้วยกันใหม่นะครับ 🐶','Home time! 🏡🩷 Thank you for staying, Mali. See you again soon! 🐶','home'],
];
export const demoEvents=events.map(([d,time,th,en,thNote,enNote,kind,video])=>[d,time,th,en,thNote,enNote,pickPhotos(kind),video]);
export const demoAssetFiles=['arrival.webp','meal.webp','garden.webp','play.webp','rest.webp','portrait.webp','meal2.webp','garden2.webp','rest2.webp','play2.webp','garden-walk.mp4'];
const demoPhotos=[];
const journalEvents=demoEvents.map(([d,time,th,en,thNote,enNote,photos,video],i)=>({id:i+1,dayIndex:d,recorded_at:demoDays[d]+'T'+time+':00+07:00',th,en,thNote,enNote,video,photos:photos.map(name=>{demoPhotos.push(name);return demoPhotos.length;}).join(',')}));
function demoInteractions(){
 document.addEventListener('click',event=>{const button=event.target.closest('[data-demo-heart]');if(!button)return;const on=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(on));button.querySelector('span').textContent=on?(document.documentElement.lang==='en'?'Loved · demo':'ส่งหัวใจแล้ว · ตัวอย่าง'):(document.documentElement.lang==='en'?'Send love · demo':'ลองส่งหัวใจ');if(on&&!matchMedia('(prefers-reduced-motion: reduce)').matches){button.classList.add('care-love-pop');setTimeout(()=>button.classList.remove('care-love-pop'),600);}});
}
export function demoTimelinePage(url,promotion={...promoSeed,id:'demo'},tier='vip'){
 const en=url.searchParams.get('lang')==='en',lang=en?'en':'th',t=(a,b)=>en?b:a,day=url.searchParams.get('day')||'all';
 if(day!=='all'&&!demoDays.includes(day))return new Response('Not found',{status:404});
 const date=d=>new Intl.DateTimeFormat(en?'en-GB':'th-TH',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
 const entries=journalEvents.map(e=>({...e,note:t(e.thNote,e.enNote),activity_label:t(e.th,e.en)}));
 const parts=journalParts({events:entries,link:{name:t('มะลิ · ตัวอย่าง','Mali · Demo'),checkin:demoDays[0],checkout:demoDays[2],status:'completed'},route,lang,day});
 const badges=medals({visits:1,days:3,dates:{visits1:demoDays[0]},photos:demoPhotos.length,videos:1,meals:entries.filter(e=>e.th==='ทานอาหาร').length,walks:entries.filter(e=>e.th==='เดินเล่น').length,plays:entries.filter(e=>e.th==='เล่น').length});
 const header=timelineHeader({medalEntry:medalShortcut(lang,badges),name:t('มะลิ · ตัวอย่าง','Mali · Demo'),route,language:lang,day,rewards:{tier,theme:true,badge:true}}).replace(`${route}/theme/little-paws-logo.png`,'/family/brand/logo.png');
 let last='';const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
 const milestones=timelineMilestones(entries,lang);const cards=[...entries].reverse().map(e=>{const d=e.recorded_at.slice(0,10),heading=last===d?'':parts.daily.get(d);last=d;const photos=e.photos.split(',');return `${heading}<article class="journal-event" data-demo-activity data-journal-entry-day="${d}"${day!=='all'&&day!==d?' hidden':''} id="event-${e.id}" data-reading-stamp="${timelineReadStamp({...e,note:e.thNote,activity_label:e.th},e.video?[{id:e.id}]:[])}">${timelineFootprint()}<h3><time>${e.recorded_at.slice(11,16)}</time><span class="journal-event-title">${activityIcon(e)}<span>${esc(e.activity_label)}</span></span></h3>${milestones.get(e.id)||''}<p>${esc(e.note)}</p><div class="photos care-media-gallery" data-count="${photos.length}">${photos.map(id=>`<div class="care-photo-tile"><a href="${route}/photos/${id}" data-care-photo data-label="${esc(e.activity_label)}" data-caption="${esc(e.note)}"><img src="${route}/photos/${id}" loading="lazy" alt="${t('ภาพ AI ของมะลิ — ตัวอย่าง','AI illustration of fictional Mali — demo')}"></a><button type="button" class="care-heart" data-demo-heart data-photo="${id}" aria-pressed="false">${heart}<span>${t('ลองส่งหัวใจ','Send love · demo')}</span></button></div>`).join('')}</div>${e.video?`<div class="demo-video care-video-tile"><video controls playsinline preload="none" poster="${route}/assets/garden2.webp" aria-label="${t('วิดีโอ AI เดินเล่นในสวน — ตัวอย่าง','AI garden walk — demo')}"><source src="${route}/assets/${e.video}" type="video/mp4"></video><small>${t('คลิป AI สำหรับสาธิต ไม่ใช่ภาพลูกค้าจริง','AI-generated demo, not real customer footage')}</small><button type="button" class="care-heart care-video-heart" data-demo-heart data-video="${e.id}" aria-pressed="false">${heart}<span>${t('ลองส่งหัวใจ','Send love · demo')}</span></button></div>`:''}<div class="journal-social-actions">${missingReactionButton(e.id,[],en)}${activityShareButton().replace('SHARE_LABEL',t('แชร์','Share')).replace('SHARE_OPTIONS',t('ตัวเลือกการแชร์','Sharing options'))}</div><p class="journal-social-status" data-social-status role="status"></p><details class="journal-discussion"><summary>${t('ความคิดเห็น · ตัวอย่าง','Comments · demo')}</summary><p>${t('ตัวอย่างเท่านั้น ไม่มีการส่งข้อความหรือบันทึกข้อมูล','Demo only. No messages or data are saved.')}</p></details></article>`;}).join('');
 return new Response(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t('มะลิ - ไทม์ไลน์ตัวอย่าง','Mali - Sample timeline')} · Little Paws</title><meta name="robots" content="noindex,nofollow"><style>@font-face{font-family:'Little Paws Sukhumvit';src:url('/family/brand/noto-sans-thai.ttf');font-display:swap}*{box-sizing:border-box}body{margin:0;font:16px/1.65 'Little Paws Sukhumvit',system-ui,sans-serif}main{margin:auto}button{font:inherit;cursor:pointer}article>p{white-space:pre-wrap;overflow-wrap:anywhere}.demo-notice{padding:16px;border:1px solid #ded5c5;background:#e8ede7;border-radius:18px;font-size:13px;margin-bottom:20px}.demo-notice p{margin:7px 0}.demo-video{margin-top:16px}.demo-video video{width:100%;max-height:540px;display:block;border-radius:16px}.demo-video small{font-size:11px}.journal-event h3{margin:0}.journal-event .care-photo-tile{min-width:0}${careGalleryCss}${interactionCss}${timelineHeaderCss}${customerBrandCss}${journalCss}${routeCss}${medalCss}${timelineVideoCss}</style></head><body data-journal data-customer-brand data-theme="classic" class="${tier==='vip'?'rewards-vip-timeline':'rewards-member-timeline'}" ><main><aside class="demo-notice"><strong>${t('Timeline ตัวอย่าง · ลิงก์นี้ไม่มีวันหมดอายุ','Sample Timeline · No expiry')}</strong><p>${t('มะลิและการเข้าพัก 3 วันนี้เป็นข้อมูลสมมติ ภาพและวิดีโอสร้างด้วย AI ไม่ใช่ข้อมูลลูกค้าจริง','Mali and this three-day stay are fictional. Images and video are AI-generated, not real customer information.')}</p><p>${t('ลองเปิดรูป เลือกภาพโปรด ดาวน์โหลดอัลบั้ม หรือสร้างการ์ดได้ ไม่มีการส่งข้อความหรือบันทึกข้อมูล','Try the gallery, favourites, album download and keepsake card. Demo interactions save no data and send no messages.')}</p></aside>${header}${parts.reading}${parts.review}${parts.cover}${journeyPanel({checkin:demoDays[0],checkout:demoDays[2],status:'completed'},demoDays[2],lang,badges)}${parts.story}<nav class="journal-days" id="journal-days" aria-label="${t('เลือกวัน','Choose a day')}">${['all',...demoDays.slice().reverse()].map(d=>`<a href="${route}?day=${d}&amp;lang=${lang}" ${day===d?'aria-current="page"':''}>${d==='all'?t('ทั้งหมด','All days'):date(d)}</a>`).join('')}</nav>${cards}${url.searchParams.get('promo')==='off'?'':offerTemplate(promotion,en)}<p data-journal-empty hidden></p>${parts.end}${parts.manifest.replace('id="journal-sources"','id="journal-sources" data-demo="true"')}<footer>Little Paws, Big Love.<p>${t('ลิงก์ตัวอย่างถาวร · ไม่มีวันหมดอายุ','Permanent demo link · No expiry')}</p><a href="/book?lang=${lang}">${t('จองวันเข้าพัก','Book your stay')}</a> · <a href="https://lin.ee/VPgBsN3">LINE</a></footer></main><script src="${route}/gallery.js?v=promo-v12" defer></script></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Content-Language':lang,'Cache-Control':'public, max-age=0, must-revalidate','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' blob:; media-src 'self' blob:; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});
}
export async function demoTimelineRoute(request,env){
 const u=new URL(request.url);if(!['GET','HEAD'].includes(request.method))return new Response('Read-only demo',{status:405,headers:{Allow:'GET, HEAD'}});
 let response;
 if(u.pathname===route)response=demoTimelinePage(u);
 else if(u.pathname===route+'/gallery.js')response=new Response(`(${installTimelineVideos.toString()})();(${installDiaryHeadline.toString()})(${JSON.stringify(diaryHeadlines)},${nextDiaryHeadline.toString()});(${installTimelineJourney.toString()})();(()=>{const host=document.querySelector('.paw-medals'),source=document.querySelector('#journal-sources');if(host&&source)(${mountMedals.toString()})(host,{name:source.dataset.name,medals:JSON.parse(host.dataset.medals)},document.querySelector('img.profile')?.src||(source.dataset.demo?source.dataset.cover:''));})();(${installCustomerReveal.toString()})();(${installCarePhotoViewer.toString()})();(${demoInteractions.toString()})();(${installTimelineJournal.toString()})(${storedArchive.toString()});(${installTimelineDelight.toString()})();(${installRequiredIndicators.toString()})();(${installMissingReaction.toString()})(${JSON.stringify(missingLevels)});(${installActivityShare.toString()})();`,{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
 else{const photo=/^\/demo\/timeline\/photos\/(\d+)$/.exec(u.pathname),file=photo?demoPhotos[Number(photo[1])-1]+'.webp':u.pathname.slice((route+'/assets/').length);if((!photo&&!u.pathname.startsWith(route+'/assets/'))||!demoAssetFiles.includes(file))return new Response('Not found',{status:404});if(!env.PUBLIC_SITE_ASSETS)return new Response('Unavailable',{status:503});const asset=new URL(request.url);asset.pathname='/demo-timeline/'+file;asset.search='';response=await env.PUBLIC_SITE_ASSETS.fetch(new Request(asset,{headers:request.headers}));}
 // Some Static Assets responses ignore Range. Supply single MP4 byte ranges for
 // native mobile playback/seeking; demo files are bounded by the asset size limit.
 const range=request.headers.get('Range');
 if(u.pathname.endsWith('.mp4')&&range&&response.status===200&&(!request.headers.has('If-Range')||request.headers.get('If-Range')===response.headers.get('ETag'))){
  const bytes=await response.arrayBuffer(),total=bytes.byteLength,match=/^bytes=(\d*)-(\d*)$/.exec(range);
  let start=NaN,end=NaN;
  if(match&&(match[1]||match[2])){start=match[1]?Number(match[1]):Math.max(0,total-Number(match[2]));end=match[1]?(match[2]?Math.min(Number(match[2]),total-1):total-1):total-1;if(!match[1]&&Number(match[2])===0)start=NaN;}
  const headers=new Headers(response.headers);headers.set('Accept-Ranges','bytes');headers.delete('Content-Encoding');
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=total||end<start){headers.set('Content-Range',`bytes */${total}`);headers.set('Content-Length','0');response=new Response(null,{status:416,headers});}
  else{headers.set('Content-Range',`bytes ${start}-${end}/${total}`);headers.set('Content-Length',String(end-start+1));response=new Response(bytes.slice(start,end+1),{status:206,headers});}
 }
 return request.method==='HEAD'?new Response(null,{status:response.status,headers:response.headers}):response;
}
