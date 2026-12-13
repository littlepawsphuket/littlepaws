// Per-browser progress only. No polling, server writes or stored diary content.
export async function installTimelineReading(){
 const panel=document.querySelector('[data-journal-reading]');if(!panel||panel.dataset.ready)return;panel.dataset.ready='1';
 const cards=[...document.querySelectorAll('article.journal-event')];if(!cards.length)return;const en=document.documentElement.lang==='en',t=(a,b)=>en?b:a;
 const hash=text=>{let n=2166136261;for(let i=0;i<text.length;i++)n=Math.imul(n^text.charCodeAt(i),16777619);return(n>>>0).toString(36);};
 const signatures=new Map(cards.map(e=>[e.id,e.dataset.readingStamp||hash(JSON.stringify([e.querySelector('h3 time')?.textContent,e.querySelector('.journal-event-title')?.textContent,e.querySelector(':scope>p')?.textContent,[...e.querySelectorAll('.photos img')].map(i=>i.getAttribute('src')),[...e.querySelectorAll('.care-video-gallery a')].map(a=>a.getAttribute('href'))]))]));
 let key=null,state={v:1,seen:{},last:null},loaded=false;
 try{const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(location.pathname));key='lp-diary-reading-v1:'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');const data=JSON.parse(localStorage.getItem(key)||'null');if(data?.v===1&&data.seen&&typeof data.seen==='object'&&!Array.isArray(data.seen)){for(const card of cards)if(typeof data.seen[card.id]==='string')state.seen[card.id]=data.seen[card.id];if(cards.some(e=>e.id===data.last))state.last=data.last;loaded=true;}}catch{key=null;/* A blocked storage API keeps progress in memory for this visit. */}
 if(!panel.isConnected)return;
 const status=panel.querySelector('[data-reading-status]'),next=panel.querySelector('[data-reading-new]'),resume=panel.querySelector('[data-reading-resume]');let writeTimer=0;const timers=new Map(),inside=new Set();
 function storageNote(){panel.querySelector('.journal-reading-note').textContent=key?t('จำการอ่านเฉพาะเบราว์เซอร์ที่ใช้อยู่นี้','Reading progress is saved on this browser.'):t('เบราว์เซอร์ไม่อนุญาตให้บันทึก · จำการอ่านเฉพาะการเปิดหน้านี้','Browser storage is unavailable · progress lasts for this page visit.');}
 function save(){clearTimeout(writeTimer);if(!key)return;try{const other=JSON.parse(localStorage.getItem(key)||'null');if(other?.v===1&&other.seen)for(const card of cards)if(other.seen[card.id]===signatures.get(card.id))state.seen[card.id]=other.seen[card.id];localStorage.setItem(key,JSON.stringify(state));}catch{key=null;storageNote();}}
 function queueSave(){clearTimeout(writeTimer);writeTimer=setTimeout(save,500);}
 function unseen(){return cards.filter(e=>state.seen[e.id]!==signatures.get(e.id));}
 function paint(){const unread=unseen();panel.hidden=false;status.textContent=unread.length?(loaded?t('มีเรื่องราวใหม่ของน้องรออยู่ ','New little stories are waiting · '):t('ไดอารี่ของน้องพร้อมแล้ว · ','Your little diary is ready · '))+unread.length+t(' กิจกรรมที่ยังไม่ได้อ่าน',' unread updates'):t('อ่านเรื่องราวที่แบ่งปันครบแล้วครับ','You’re all caught up with the shared updates.');next.hidden=!unread.length;next.textContent=loaded?t('ดูอัปเดตใหม่','See new updates'):t('เริ่มอ่านไดอารี่','Start reading');resume.hidden=!state.last;
  for(const card of cards){const unread=state.seen[card.id]!==signatures.get(card.id),old=card.querySelector('[data-reading-badge]');if(unread&&!old){const badge=document.createElement('span');badge.dataset.readingBadge='';badge.className='journal-unread-badge';badge.textContent=t('ยังไม่ได้อ่าน','Unread');card.querySelector('h3')?.append(badge);}else if(!unread)old?.remove();}
 }
 function jump(card){if(!card)return;document.dispatchEvent(new CustomEvent('journal:entry-jump',{detail:{id:card.id}}));}
 next.onclick=()=>jump(unseen()[0]);resume.onclick=()=>jump(cards.find(e=>e.id===state.last));
 function cancel(id){clearTimeout(timers.get(id));timers.delete(id);}
 function visible(heading){const r=heading.getBoundingClientRect();return r.top>=70&&r.bottom<innerHeight-15;}
 function consider(heading){const card=heading.closest('.journal-event');if(!card||timers.has(card.id)||document.hidden||document.body.classList.contains('journal-date-travelling')||!visible(heading))return;
  timers.set(card.id,setTimeout(()=>{timers.delete(card.id);if(!inside.has(heading)||document.hidden||document.body.classList.contains('journal-date-travelling')||!visible(heading))return;state.seen[card.id]=signatures.get(card.id);state.last=card.id;paint();queueSave();},1400));
 }
 const observer='IntersectionObserver'in window?new IntersectionObserver(entries=>{for(const entry of entries){const id=entry.target.closest('.journal-event')?.id;if(entry.isIntersecting){inside.add(entry.target);consider(entry.target);}else{inside.delete(entry.target);cancel(id);}}},{threshold:1,rootMargin:'-70px 0px -15px 0px'}):null;
 const headings=cards.map(e=>e.querySelector('h3')).filter(Boolean);if(observer)headings.forEach(e=>observer.observe(e));
 // Jump/scroll completion rechecks headings without fetching the timeline again.
 let scrollTimer=0;function settle(){clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{if(!observer){inside.clear();headings.filter(visible).forEach(e=>inside.add(e));}for(const heading of inside)consider(heading);},180);}
 addEventListener('scroll',settle,{passive:true});document.addEventListener('visibilitychange',()=>{for(const id of timers.keys())cancel(id);if(!document.hidden)settle();else save();});
 addEventListener('pagehide',()=>{save();clearTimeout(scrollTimer);for(const id of timers.keys())cancel(id);observer?.disconnect();},{once:false});addEventListener('pageshow',e=>{if(e.persisted){headings.forEach(h=>observer?.observe(h));settle();}});
 storageNote();paint();settle();
}
