// Client-only reading journey. Existing authorized page data; no requests/writes.
export function installTimelineJourney(){
 const nav=document.querySelector('nav.journal-days');if(!nav||nav.dataset.journeyReady)return;nav.dataset.journeyReady='1';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),en=document.documentElement.lang==='en';
 const sections=[...document.querySelectorAll('[data-journal-entry-day]')],cards=sections.filter(e=>e.matches('.journal-event'));
 const promo=document.querySelector('#lp-promotion')?.content?.firstElementChild;
 function placeOffer(day){
  if(!promo||document.querySelector('dialog[open]')||cards.some(c=>[...c.querySelectorAll('video')].some(v=>!v.paused)))return;
  const group=day==='all'?cards:cards.filter(c=>c.dataset.journalEntryDay===day);
  if(group.length<2)promo.remove();
  else group[1].after(promo);
 }
 if(promo)placeOffer(new URL(location.href).searchParams.get('day')||'all');
 sections.forEach(e=>e.hidden=false);
 const empty=document.querySelector('[data-journal-empty]');if(empty)empty.hidden=true;
 const notice=document.createElement('p');notice.className='journal-date-status';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');nav.after(notice);if(empty)notice.after(empty);
 const visible=new Set(),animations=new Set();let flight=null,progressFrame=0,pulse=null;
 function animate(el,frames,options){if(reduce.matches||!el?.animate)return;const a=el.animate(frames,options);animations.add(a);a.finished.catch(()=>{}).finally(()=>animations.delete(a));return a;}
 function reveal(el){if(el.dataset.journeyRevealed||flight)return;el.dataset.journeyRevealed='1';el.classList.add('journal-reveal');
  if(document.body.dataset.scrollRevealReady!=='1')animate(el,[{opacity:.72,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.65,.3,1)'});
  const time=el.querySelector('time');if(time){animate(time,[{opacity:.65,transform:'translateY(3px) scale(.96)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'});time.classList.add('journal-time-glint');}
  if(document.body.dataset.scrollRevealReady!=='1')animate(el.querySelector(':scope>p'),[{opacity:.65,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:320,delay:65,easing:'ease-out'});
  if(document.body.dataset.scrollRevealReady!=='1')[...el.querySelectorAll('.photos img')].slice(0,4).forEach((img,i)=>animate(img,[{opacity:.7,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:360,delay:110+i*55,easing:'ease-out'}));
 }
 function progress(){progressFrame=0;for(const el of visible){if(!el.matches('.journal-event'))continue;const r=el.getBoundingClientRect(),value=reduce.matches?100:Math.max(0,Math.min(100,(innerHeight*.72-r.top)/Math.max(1,r.height)*100));el.style.setProperty('--journal-line-progress',value.toFixed(1)+'%');}}
 function schedule(){if(!progressFrame)progressFrame=requestAnimationFrame(progress);}
 const observer='IntersectionObserver'in window?new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){visible.add(e.target);reveal(e.target);}else visible.delete(e.target);}schedule();},{threshold:0,rootMargin:'40px 0px'}):null;
 if(observer)sections.forEach(e=>observer.observe(e));else sections.forEach(reveal);
 function cancel(){if(!flight)return;cancelAnimationFrame(flight.frame);document.documentElement.style.scrollBehavior=flight.previous;flight=null;nav.removeAttribute('aria-busy');document.body.classList.remove('journal-date-travelling');for(const el of visible)reveal(el);}
 function arrive(target,label,keyboard){nav.removeAttribute('aria-busy');document.body.classList.remove('journal-date-travelling');notice.textContent=label;
  pulse?.cancel();const gold=getComputedStyle(target).getPropertyValue('--customer-rose').trim()||'#c58b48';pulse=animate(target,[{outlineColor:'transparent',outlineOffset:'4px'},{outlineColor:gold,outlineOffset:'3px',offset:.4},{outlineColor:'transparent',outlineOffset:'0px'}],{duration:850,easing:'ease-out'});
  for(const el of visible)reveal(el);schedule();if(keyboard){target.tabIndex=-1;target.focus({preventScroll:true});}
 }
 function go(day,{push=false,keyboard=false,smooth=true,entryId=null}={}){
  cancel();if(!/^(all|\d{4}-\d{2}-\d{2})$/.test(day))return;
  const links=[...nav.querySelectorAll('a')],link=links.find(a=>new URL(a.href).searchParams.get('day')===day);if(!link)return;
  placeOffer(day);
  let target=sections.find(e=>(e.matches('.journal-day-note')||e.matches('.lp-report-day'))&&
   (day==='all'||e.dataset.journalEntryDay===day));
  if(entryId){const entry=cards.find(e=>e.id===entryId&&e.dataset.journalEntryDay===day);if(entry)target=entry;}
  if(empty)empty.hidden=true;
  if(!target){if(!empty)return;empty.hidden=false;empty.textContent=day==='all'?(en?'No shared activities for this stay yet.':'ยังไม่มีกิจกรรมที่แบ่งปันในการเข้าพักนี้'):(en?'No shared activities for this day yet.':'วันนี้ยังไม่มีกิจกรรมที่แบ่งปัน');target=empty;}
  for(const a of links){if(a===link)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  const url=new URL(link.href);if(push)history.pushState({journalDay:day},'',url.pathname+url.search);
  for(const a of document.querySelectorAll('a[href*="/timeline.pdf"], .timeline-language')){const u=new URL(a.href,location.href);u.searchParams.set('day',day);a.href=u.pathname+u.search;}
  nav.scrollTo({left:Math.max(0,link.offsetLeft-nav.offsetLeft-nav.clientWidth/2+link.offsetWidth/2),behavior:reduce.matches?'auto':'smooth'});
  const label=(en?'Showing ':'กำลังอ่าน ')+link.textContent.trim();notice.textContent=(en?'Going to ':'กำลังเลื่อนไปยัง ')+link.textContent.trim();
  const start=scrollY,end=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,target.getBoundingClientRect().top+scrollY-nav.getBoundingClientRect().height-18)),distance=end-start;
  if(reduce.matches||!smooth||Math.abs(distance)<3){scrollTo({top:end,behavior:'instant'});arrive(target,label,keyboard);return;}
  const duration=Math.min(950,350+Math.abs(distance)*.12),began=performance.now();flight={frame:0,previous:document.documentElement.style.scrollBehavior};document.documentElement.style.scrollBehavior='auto';nav.setAttribute('aria-busy','true');document.body.classList.add('journal-date-travelling');
  function step(now){if(!flight)return;const p=Math.min(1,(now-began)/duration),ease=p<.5?4*p*p*p:1-((-2*p+2)**3)/2;scrollTo({top:start+distance*ease,behavior:'instant'});if(p<1)flight.frame=requestAnimationFrame(step);else{document.documentElement.style.scrollBehavior=flight.previous;flight=null;arrive(target,label,keyboard);}}
  flight.frame=requestAnimationFrame(step);
 }
 document.addEventListener('journal:entry-jump',e=>{const entry=cards.find(c=>c.id===e.detail?.id);if(entry)go(entry.dataset.journalEntryDay,{push:true,keyboard:true,entryId:entry.id});});
 nav.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||!nav.contains(a)||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const u=new URL(a.href);if(u.origin!==location.origin||u.pathname!==location.pathname)return;e.preventDefault();go(u.searchParams.get('day')||'all',{push:true,keyboard:e.detail===0});});
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
 addEventListener('wheel',cancel,{passive:true});addEventListener('pointerdown',e=>{if(!nav.contains(e.target))cancel();},{passive:true});addEventListener('touchstart',e=>{if(!nav.contains(e.target))cancel();},{passive:true});addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End','Escape',' '].includes(e.key))cancel();});
 addEventListener('popstate',()=>go(new URL(location.href).searchParams.get('day')||'all',{smooth:!reduce.matches}));
 reduce.addEventListener('change',()=>{if(reduce.matches){cancel();for(const a of animations)a.cancel();}schedule();});
 addEventListener('pagehide',()=>{cancel();cancelAnimationFrame(progressFrame);observer?.disconnect();for(const a of animations)a.cancel();},{once:true});
 addEventListener('pageshow',e=>{if(e.persisted){if(observer)sections.forEach(el=>observer.observe(el));schedule();}});
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
 document.body.dataset.hour=hour<5||hour>=19?'night':hour<11?'morning':hour<16?'day':'dusk';
 if(document.querySelector('.stay-route')){
  const tools=document.createElement('div'),top=document.createElement('button');
  tools.className='route-tools';top.type='button';top.textContent='↑';top.setAttribute('aria-label',en?'Back to top':'กลับขึ้นบน');
  top.onclick=()=>{cancel();scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});};
  tools.append(top);document.body.append(tools);
  const toggle=()=>{tools.hidden=scrollY<innerHeight*.8;};
  addEventListener('scroll',toggle,{passive:true});toggle();
 }
 const initial=new URL(location.href).searchParams.get('day');if(initial&&initial!=='all')requestAnimationFrame(()=>go(initial,{smooth:false}));
 schedule();
}
export const timelineJourneyCss=`
body[data-journal] .journal-event.journal-reveal,body[data-journal] .journal-day-note.journal-reveal{animation:none}
body[data-journal] [data-journal-entry-day]{scroll-margin-top:110px;outline:2px solid transparent;outline-offset:0}
body[data-journal] .journal-date-status{margin:0;height:1px;width:1px;overflow:hidden;position:absolute;clip-path:inset(50%);white-space:nowrap}
body[data-journal] .journal-event:after{background:linear-gradient(to bottom,var(--customer-rose) 0 var(--journal-line-progress,0%),var(--customer-line) var(--journal-line-progress,0%) 100%)}
body[data-journal] .journal-event time{display:inline-block;position:relative;overflow:hidden;vertical-align:middle}
body[data-journal].rewards-vip-timeline .journal-time-glint:after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 20%,#ffffff66 50%,transparent 80%);transform:translateX(-150%);animation:journal-time-glint 800ms 130ms ease-out both;pointer-events:none}
@keyframes journal-time-glint{to{transform:translateX(150%)}}
body[data-journal] [data-journal-empty]:not([hidden]){padding:24px;border:1px solid var(--customer-line);background:var(--customer-surface);color:var(--customer-charcoal);border-radius:18px;scroll-margin-top:110px}
@media(prefers-reduced-motion:reduce){body[data-journal] .journal-time-glint:after{animation:none;display:none}body[data-journal] .journal-event:after{background:var(--customer-rose)}}
`;
