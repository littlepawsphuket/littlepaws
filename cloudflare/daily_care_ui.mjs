import {mobileCareBoardCss} from './daily_care_board.mjs';
export const dailyCareCss=`
.staff-care-home h1{font-size:1.4rem}
#care-roster{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px;margin-top:16px}
#care-roster article{display:grid;grid-template-columns:64px 1fr;align-items:center;gap:12px;border:1px solid #dec4a5;padding:14px;border-radius:18px;background:#fffdf8}
#care-roster img{width:64px;height:64px;object-fit:cover;border-radius:15px}
#care-roster strong{font-size:1.2rem;overflow-wrap:anywhere}
#care-roster article div{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px}
#care-roster button{padding:8px;white-space:normal}
.daily-care-dialog{width:min(880px,calc(100vw - 24px));max-height:90dvh;overflow:auto;box-sizing:border-box;border:1px solid var(--brand-caramel);border-radius:22px;padding:20px;background:var(--brand-vanilla);color:var(--brand-espresso)}.daily-care-summary{padding:16px;border:1px solid var(--brand-caramel);border-radius:18px;background:var(--brand-vanilla);color:var(--brand-espresso);margin-bottom:20px}.daily-care-summary p{margin:8px 0}
.daily-care-summary>summary{display:flex;align-items:center;justify-content:space-between;cursor:pointer;min-height:48px;margin:-16px;padding:4px 16px;list-style:none;font-weight:700}
.daily-care-summary>summary::-webkit-details-marker{display:none}
.daily-care-summary>summary::after{content:"+";font-size:22px;font-weight:400}
.daily-care-summary[open]>summary{margin-bottom:0}
.daily-care-summary[open]>summary::after{content:"−"}.daily-care-dog{border:1px solid var(--brand-caramel);border-radius:16px;padding:16px;margin:14px 0;background:var(--brand-vanilla);color:var(--brand-espresso)}.daily-care-dog summary{min-height:44px;cursor:pointer;font-weight:650}.daily-care-dog .daily-task{padding:12px 0;border-top:1px solid var(--brand-caramel)}.daily-task p{margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere}.daily-care-actions{display:flex;flex-wrap:wrap;gap:8px}.daily-care-dialog button,.daily-care-summary button{font:inherit;min-height:44px;border-radius:10px;padding:9px 13px}.daily-care-dialog small{color:var(--brand-muted);display:block}.daily-care-alert{padding:10px;border-radius:10px;background:var(--brand-linen);color:var(--brand-espresso);margin:10px 0}.daily-care-dialog textarea{display:block;width:100%;box-sizing:border-box;font:inherit;min-height:65px}.daily-care-dialog [role=status]{white-space:pre-wrap}.care-copy-assistant{border:1px solid var(--brand-caramel);border-radius:14px;padding:14px;margin:14px 0;background:var(--brand-vanilla);color:var(--brand-espresso)}.care-copy-assistant label[hidden]{display:none!important}.care-copy-assistant label{display:grid;gap:4px;margin-top:10px;min-width:0}.care-copy-assistant select{min-width:0;max-width:100%;display:block;width:100%;min-height:44px;font:inherit}.care-copy-assistant button{margin:8px 6px 0 0;min-height:44px}.staff-app .care-copy-assistant .care-drafts button.secondary{display:grid;grid-template-columns:26px minmax(0,1fr);align-items:center;gap:10px;width:100%;margin:8px 0 0;padding:12px;text-align:start;white-space:normal;overflow-wrap:anywhere;line-height:1.55;box-shadow:none}
.staff-app .care-drafts button span:first-child{display:grid;place-items:center;background:#f4e5cd;color:#70401f;border-radius:50%;height:26px;font-size:14px}
.staff-app .care-copy-assistant button[hidden]{display:none}
.care-copy-assistant p{white-space:pre-wrap}.care-copy-assistant small{color:var(--brand-muted)}`+mobileCareBoardCss;
export function installDailyCare(mountPlan,mountBoard){
 const en=document.documentElement.lang==='en',t=(a,b)=>en?b:a,n=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});let busy=false,screen=0;const boardState={pet:'all',view:'pending',kind:'all',scroll:0,notice:''};const dialog=n('dialog');dialog.className='daily-care-dialog';dialog.setAttribute('aria-label',t('งานดูแลวันนี้','Today’s care'));document.body.append(dialog);dialog.addEventListener('close',()=>{screen++;});
 async function api(body,dog){const r=await fetch('/api/daily-care'+(dog?'?dog='+dog:''),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),data=await r.json();if(!r.ok)throw Error(({review_required:t('กรุณารับทราบสมุดดูแลฉบับล่าสุดก่อน','Acknowledge the latest care notebook first.'),conflict:t('ข้อมูลเปลี่ยนแล้ว กรุณาโหลดใหม่ก่อนบันทึก','Data changed. Reload before saving.'),invalid_plan:t('กรุณาระบุชื่อ เวลา และข้อมูลยาให้ครบถ้วน','Check task names, times and medication selection.'),closed:t('บันทึกได้เฉพาะงานของวันนี้ที่ยังเข้าพักอยู่','Only current-day tasks for active stays can be updated.')})[data.status]||t('โหลดหรือบันทึกไม่ได้ กรุณาลองใหม่','Unable to load or save. Please retry.'));return data;}
 function button(parent,label,fn,secondary=true){const b=n('button',label);b.type='button';b.className=secondary?'secondary':'';b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;try{await fn();}catch(e){status(e.message);}finally{busy=false;b.disabled=false;}};parent.append(b);return b;}
 function status(text){let s=dialog.querySelector('[role=status]');if(!s){s=n('p');s.setAttribute('role','status');dialog.append(s);}s.textContent=text;}
 function open(title){screen++;dialog.setAttribute('aria-label',title);dialog.classList.remove('is-care-board');dialog.replaceChildren();const h=n('div');h.className='heading';h.append(n('h2',title));button(h,t('ปิด','Close'),()=>dialog.close());dialog.append(h);if(!dialog.open)dialog.showModal();}
 async function editPlan(id){open(t('ตารางดูแลประจำตัวน้อง','Your pet’s daily care plan'));try{const data=await api(null,id);dialog.append(n('h3',data.name+' · '+data.customer));const form=n('form'),editor=mountPlan(form,data.fields.daily_plan,en),save=n('button',t('บันทึกตารางดูแล','Save care schedule'));save.type='submit';form.append(save);form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const result=await api({action:'plan',dog_id:id,revision:data.revision,daily_plan:editor.value()});data.revision=result.revision;status(t('บันทึกแล้ว เปิดสมุดดูแลเพื่อรับทราบฉบับล่าสุดก่อนใช้งานเช็กลิสต์','Saved. Open the care notebook and acknowledge this version before completing checklist tasks.'));}catch(error){status(error.message);}finally{save.disabled=false;}};dialog.append(form);button(dialog,t('เปิดสมุดดูแลน้อง','Open care notebook'),()=>{dialog.close();const target=n('button');target.dataset.familyCareDog=id;document.body.append(target);target.click();target.remove();});}catch(e){status(e.message);}}
 function record(dog){dialog.close();document.dispatchEvent(new CustomEvent('daily-care:record',{detail:dog}));}
 function notebook(dog){dialog.close();const target=n('button');target.dataset.familyCareDog=dog.dog_id;document.body.append(target);target.click();target.remove();}
 function timeline(dog){dialog.close();document.dispatchEvent(new CustomEvent('daily-care:timeline',{detail:dog}));}
 async function updateTask(dog,task,next,note){
  if(busy)throw Error(t('กำลังบันทึก กรุณารอสักครู่','Saving. Please wait.'));busy=true;dialog.setAttribute('aria-busy','true');const version=screen;
  try{await api({action:'task',stay_id:dog.stay_id,dog_id:dog.dog_id,day:dialog.dataset.careDay,task_id:task.id,hash:task.hash,plan_revision:dog.plan_revision,revision:task.revision,state:next,note});boardState.notice=(next==='done'?t('✓ ทำเสร็จแล้ว','✓ Completed'):next==='skipped'?t('บันทึกการข้ามแล้ว','Skip recorded'):t('เปลี่ยนกลับเป็นรอทำแล้ว','Marked as pending'))+' · '+dog.name+' · '+task.title;if(dialog.open&&screen===version&&dialog.classList.contains('is-care-board'))await board();}
  finally{busy=false;dialog.removeAttribute('aria-busy');}
 }
 async function board(){
  const version=++screen;dialog.classList.add('is-care-board');dialog.setAttribute('aria-label',t('งานดูแลวันนี้','Today’s care'));const options={root:dialog,state:boardState,onClose:()=>{screen++;dialog.close();},onRefresh:board,onPlan:editPlan,onNotebook:notebook,onRecord:record,onTimeline:timeline,onTask:updateTask};mountBoard({...options,data:null});if(!dialog.open)dialog.showModal();
  try{const data=await api();if(version!==screen||!dialog.open)return;if(boardState.day&&boardState.day!==data.day)Object.assign(boardState,{view:'pending',kind:'all',scroll:0,notice:''});boardState.day=data.day;dialog.dataset.careDay=data.day;mountBoard({...options,data});}catch(e){if(version===screen&&dialog.open)mountBoard({...options,data:null,error:e.message});}
 }
 document.addEventListener('daily-care:plan',e=>editPlan(Number(e.detail.dog_id)));document.addEventListener('daily-care:open',board);
 const roster=document.getElementById('care-roster');
 if(roster){
  document.title=t('น้องที่กำลังเข้าพัก','Dogs staying now')+' · Little Paws';
  document.getElementById('staff-open-care').onclick=board;
  async function refreshRoster(){
   roster.replaceChildren(n('p',t('กำลังโหลดรายชื่อ…','Loading dogs…')));
   try{
    const res=await fetch('/api/daily-care?view=roster');
    if(!res.ok)throw Error();
    const {dogs}=await res.json();
    document.getElementById('care-count').textContent=dogs.length;
    roster.replaceChildren();
    if(!dogs.length)roster.append(n('p',t('ยังไม่มีน้องเข้าพัก','No dogs staying right now.')));
    for(const dog of dogs){
     const card=n('article'),actions=n('div'),img=n('img');
     const fallback='/static/little-paws-icon.png';
     img.alt='';img.loading='lazy';
     img.onerror=()=>{img.onerror=null;img.src=fallback;};
     img.src=dog.has_photo?'/api/customers/'+dog.customer_id+'/dogs/'+dog.dog_id+'/photo':fallback;
     card.append(img,n('strong',dog.name),actions);
     button(actions,t('บันทึกกิจกรรม','Add activity'),()=>document.dispatchEvent(new CustomEvent('care-roster:record',{detail:dog})),false);
     button(actions,t('ดูไทม์ไลน์','Timeline'),()=>timeline(dog));
     roster.append(card);
    }
   }catch{
    roster.replaceChildren(n('p',t('โหลดรายชื่อน้องไม่ได้','Could not load dogs.')));
    button(roster,t('ลองอีกครั้ง','Retry'),refreshRoster);
   }
  }
  refreshRoster();
 }
 document.addEventListener('daily-care:dashboard',()=>{
  const root=document.getElementById('stays');
  if(!root)return;
  root.querySelector('[data-daily-care-summary]')?.remove();
  const box=n('details');
  box.className='daily-care-summary';
  box.dataset.dailyCareSummary='';
  box.append(n('summary',t('งานดูแลวันนี้','Today’s care desk')));
  root.prepend(box);
  let loaded=false;
  box.addEventListener('toggle',async()=>{
   if(!box.open||loaded||!box.isConnected)return;
   loaded=true;
   const loading=n('p',t('กำลังโหลด…','Loading…'));
   loading.setAttribute('role','status');
   box.append(loading);
   try{
    const data=await api();
    if(!box.isConnected)return;
    const tasks=data.dogs.flatMap(d=>d.tasks),pending=tasks.filter(t=>t.state==='pending').length,missing=data.dogs.filter(d=>!d.activities||!d.photos&&!d.videos).length;
    box.append(n('p',pending+t(' งานรอทำ · ',' tasks pending · ')+missing+t(' ตัวรออัปเดตภาพ/กิจกรรม',' pets awaiting updates')));
    const requestCount=data.dogs.reduce((n,d)=>n+d.requests.length,0),commentCount=data.dogs.reduce((n,d)=>n+d.unread_comments,0),unplanned=data.dogs.filter(d=>!d.has_plan).length;
    if(requestCount||commentCount)box.append(n('p',t('คำขอพิเศษ ','Special requests: ')+requestCount+t(' · ความคิดเห็นรออ่าน ',' · Unread comments: ')+commentCount));
    if(unplanned)box.append(n('p',unplanned+t(' ตัวยังไม่ได้ตั้งตารางดูแล',' pets need a care schedule')));
    button(box,t('เปิดเช็กลิสต์และงานติดตาม','Open checklist & follow-ups'),board);
   }catch(e){
    box.append(n('p',e.message));
    button(box,t('ลองเปิดอีกครั้ง','Retry'),board);
   }finally{loading.remove();}
  });
 });
}
export function installCareCopyAssistant(){
 const en=document.documentElement.lang==='en',t=(a,b)=>en?b:a,n=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 // Each pair of drafts describes the same observation. No inferred follow-up.
 const rows={
  walk:[
   ['stretch','เดินยืดเส้นยืดสาย','Stretching legs','ออกมาเดินยืดเส้นยืดสายกัน','พาน้องมาเดินยืดเส้นยืดสาย','We went out to stretch our legs','Your little one went for a stretch'],
   ['potty','ออกไปทำธุระส่วนตัว','Potty break','พาน้องออกไปทำธุระส่วนตัว','น้องออกไปทำธุระส่วนตัวมาแล้ว','We went out for a potty break','Your little one had a potty break'],
   ['done','เดินเล่นแล้ว','Went for a walk','พาน้องไปเดินเล่นมา','ออกไปเดินเล่นกันมาแล้ว','We went for a walk','Your little one went out for a walk'],
   ['sniff','เดินดมสำรวจ','Explored by sniffing','น้องเดินไปดมโน่นดมนี่','ระหว่างเดิน น้องแวะดมสำรวจไปเรื่อย ๆ','There was plenty of sniffing on our walk','Your little one stopped to sniff along the way'],
   ['slow','เดินช้า ๆ','Walked slowly','รอบนี้น้องค่อย ๆ เดินไปเรื่อย ๆ','น้องเดินเล่นช้า ๆ ในรอบนี้','We took it slow on our walk','Your little one walked at a gentle pace'],
   ['brisk','เดินคล่องแคล่ว','Walked briskly','รอบนี้น้องเดินฉับ ๆ เลย','น้องเดินคล่องแคล่วมากในรอบนี้','We had a brisk walk','Your little one walked at a lively pace'],
   ['pause','แวะพักระหว่างเดิน','Paused for a rest','เดินไปสักพัก น้องก็แวะพัก','รอบนี้น้องมีหยุดพักระหว่างเดินด้วย','We paused for a rest during our walk','Your little one took a break along the way']
  ],
  food:[
   ['eaten','ทานข้าวแล้ว ไม่ระบุปริมาณ','Ate a meal','น้องทานข้าวแล้ว','น้องทานมื้อนี้แล้ว','Your little one has eaten','Your little one had a meal'],
   ['all','ทานหมด','Finished the meal','มื้อนี้น้องทานหมดชามเลย','น้องทานเกลี้ยงชามเลยมื้อนี้','Your little one finished the whole meal','All gone! Your little one finished this meal'],
   ['some','ทานบางส่วน','Ate some','มื้อนี้น้องทานไปบางส่วน','น้องทานไปบ้างแล้ว ยังมีเหลืออยู่ในชาม','Your little one ate part of this meal','There’s still some food left after this meal'],
   ['little','ทานนิดเดียว','Ate a little','มื้อนี้น้องทานไปนิดเดียว','น้องทานไปนิดหน่อยในมื้อนี้','Your little one ate just a little this meal','Only a small amount was eaten this time'],
   ['slow','ค่อย ๆ ทาน','Ate slowly','มื้อนี้น้องค่อย ๆ ทาน','น้องทานช้า ๆ ทีละนิด','Your little one took their time eating','Your little one ate slowly, a bite at a time'],
   ['none','ยังไม่ทาน','Has not eaten yet','มื้อนี้น้องยังไม่ได้ทาน','ตอนนี้น้องยังไม่เริ่มทานมื้อนี้','Your little one hasn’t eaten this meal yet','Your little one hasn’t started on this meal yet']
  ],
  rest:[
   ['bed','เตรียมเข้านอน','Getting ready for bed','น้องเตรียมตัวนอนแล้ว','กำลังเตรียมตัวเข้านอน','Your little one is getting ready for bed','It’s time to get ready for bed'],
   ['done','พักผ่อนแล้ว','Rested','น้องได้พักผ่อนแล้ว','น้องได้พักมาแล้ว','Your little one had a rest','Your little one took a break'],
   ['nap','งีบหลับอยู่','Napping','ตอนนี้น้องกำลังงีบอยู่','น้องหลับอยู่ตอนนี้','Your little one is napping','It’s nap time for your little one'],
   ['awake','นอนเล่นอยู่','Lying down awake','ตอนนี้น้องนอนเล่นอยู่','น้องกำลังนอนเล่น ยังไม่หลับ','Your little one is lying down, still awake','Your little one is resting but still awake'],
   ['woke','เพิ่งตื่น','Just woke up','น้องเพิ่งตื่นเลย','เมื่อกี้น้องเพิ่งตื่น','Your little one just woke up','Your little one is up after a nap']
  ],
  play:[
   ['meet','ทำความรู้จักเพื่อนใหม่','Meeting a new friend','น้องกำลังทำความรู้จักเพื่อนใหม่','น้องกำลังทักทายเพื่อนใหม่','Your little one is meeting a new friend','Your little one is getting to know a new friend'],
   ['done','เล่นแล้ว','Played','น้องได้เล่นมาแล้ว','รอบนี้น้องได้เล่นแล้ว','Your little one had some playtime','Your little one spent some time playing'],
   ['friends','เล่นกับเพื่อน','Played with friends','น้องไปเล่นกับเพื่อนมา','รอบนี้น้องเล่นกับเพื่อน ๆ','Your little one played with friends','There was some playtime with friends'],
   ['toy','เล่นของเล่น','Played with a toy','น้องเล่นของเล่นอยู่','ตอนนี้น้องกำลังเล่นของเล่น','Your little one is playing with a toy','It’s toy time for your little one'],
   ['ball','วิ่งตามลูกบอล','Chased a ball','น้องวิ่งตามลูกบอลไปเลย','รอบนี้น้องเล่นวิ่งไล่ลูกบอล','Your little one chased the ball','Your little one ran after the ball']
  ],
  medicine:[['given','ให้ยาตามคำแนะนำแล้ว','Medication given as directed','ให้ยาน้องตามที่แจ้งไว้แล้ว','น้องได้รับยาตามที่ฝากไว้แล้ว','We gave the medication as directed','Your little one received the medication as instructed']],
  custom:[['done','ทำกิจกรรมแล้ว','Completed activity','น้องทำกิจกรรมนี้แล้ว','กิจกรรมนี้เสร็จแล้ว','Your little one completed this activity','This activity is now complete']]
 };
 // Three more phrasings per observation. Keep timing separate from the facts.
 const extra={
  walk:{
   stretch:['น้องออกมาเดินยืดเส้นยืดสายแล้ว','พากันออกมายืดขาเดินเล่น','น้องได้เดินยืดขาแล้ว','We took a walk to stretch our legs','Your pup got out to stretch their legs','We stretched our legs with a walk'],
   potty:['พาน้องไปเข้าห้องน้ำมาแล้ว','ออกไปทำธุระส่วนตัวกันมา','น้องออกไปเข้าห้องน้ำแล้ว','We took your pup out for a potty break','Your pup went out for a bathroom break','We headed outside for a potty break'],
   done:['น้องได้ออกไปเดินเล่นแล้ว','พากันออกไปเดินเล่นมา','ไปเดินเล่นกับน้องมาแล้ว','We took your pup for a walk','Your pup got out for a walk','We headed out for a stroll together'],
   sniff:['น้องเดินไปดมไปตามทางเลย','ระหว่างทางน้องหยุดดมสำรวจด้วย','พาน้องเดินเล่น มีแวะดมตามทาง','Your pup stopped to sniff along the way','We walked and your pup explored the scents','Your pup did some sniffing on our walk'],
   slow:['พาน้องเดินเล่นช้า ๆ กัน','น้องเดินเอื่อย ๆ ไปตามทาง','เดินกันแบบค่อยเป็นค่อยไป','We went for a slow stroll','Your pup walked at a gentle pace','We took our walk one slow step at a time'],
   brisk:['น้องเดินคล่องเลย','ออกไปเดินกัน น้องก้าวฉับ ๆ เลย','เดินกันจังหวะไวทีเดียว','Your pup walked at a brisk pace','We kept up a quick pace on our walk','Your pup took quick steps on the walk'],
   pause:['น้องหยุดพักระหว่างเดินด้วย','เดินเล่นกันไป มีแวะพักด้วย','พาน้องไปเดินเล่น มีแวะพักระหว่างทาง','Your pup took a break along the way','We stopped to rest during our walk','There was a rest stop on our walk']
  },
  food:{
   eaten:['น้องทานข้าวมื้อนี้แล้ว','มื้อนี้น้องได้ทานข้าวแล้ว','น้องทานอาหารแล้ว','Your pup had something to eat','Your pup has had their meal','Your little one ate at mealtime'],
   all:['มื้อนี้น้องทานเกลี้ยงเลย','น้องทานจนหมด ไม่เหลือในชามเลย','หมดชามแล้วครับ มื้อนี้น้องทานเกลี้ยง','Your pup ate every bite','Your little one left nothing in the bowl','Your pup finished everything in the bowl'],
   some:['น้องทานไปส่วนหนึ่ง ยังเหลืออยู่บ้าง','มื้อนี้น้องทานแล้ว แต่ไม่หมดชาม','น้องทานไปบ้าง ยังมีอาหารเหลืออยู่','Your pup ate some and left the rest','Your little one had some of the food','Your pup ate but didn’t finish the meal'],
   little:['น้องทานไปได้นิดเดียว','น้องทานมื้อนี้ได้เล็กน้อย','น้องทานไปเล็กน้อยในมื้อนี้','Your pup had a little to eat','Your little one ate a small amount','Your pup only had a little of this meal'],
   slow:['น้องค่อย ๆ ทานทีละคำ','น้องค่อย ๆ ทานไปเรื่อย ๆ','ทานกันช้า ๆ ทีละคำ','Your pup ate at a slow pace','Your little one took it one bite at a time','Your pup took their time with this meal'],
   none:['น้องยังไม่ได้เริ่มทานข้าว','อาหารมื้อนี้น้องยังไม่ได้ทาน','น้องยังไม่ได้ทานอะไรในมื้อนี้','Your pup hasn’t had any of this meal yet','Your little one has yet to start eating','So far your pup hasn’t eaten any of the food']
  },
  rest:{
   bed:['น้องกำลังเตรียมเข้านอน','เตรียมตัวนอนกันแล้ว','ตอนนี้น้องเตรียมตัวเข้านอนแล้ว','Your pup is getting ready to sleep','We’re getting ready for bedtime','Your little one is getting set for bed'],
   done:['น้องได้พักแล้ว','พักผ่อนกันมาแล้ว','น้องพักผ่อนมาเรียบร้อยแล้ว','Your pup got some rest','Your little one had a chance to rest','Your pup spent some time resting'],
   nap:['น้องกำลังหลับปุ๋ย','ตอนนี้น้องงีบอยู่','น้องหลับพักอยู่ตอนนี้','Your pup is taking a nap','Your little one is asleep right now','Your pup is having a snooze'],
   awake:['น้องนอนเล่นอยู่ ยังตื่นอยู่เลย','ตอนนี้น้องนอนพักแต่ยังไม่หลับ','ยังไม่หลับครับ น้องนอนเล่นอยู่','Your pup is lying down but hasn’t fallen asleep','Your little one is awake and lying down','Your pup is resting without sleeping'],
   woke:['น้องเพิ่งตื่นนอน','ตื่นแล้วครับ น้องเพิ่งตื่นเมื่อกี้','น้องเพิ่งตื่นได้สักครู่','Your pup has just woken up','Your little one woke up a moment ago','Your pup is newly awake']
  },
  play:{
   meet:['น้องกำลังทักเพื่อนใหม่อยู่','ตอนนี้น้องกำลังทำความรู้จักกับเพื่อนใหม่','น้องได้เจอเพื่อนใหม่ กำลังทักทายกันอยู่','Your pup is saying hello to a new friend','Your little one is making an introduction','Your pup is getting acquainted with a new friend'],
   done:['เล่นกันมาแล้ว','น้องได้เล่นแล้ว','น้องเล่นมาเรียบร้อยแล้ว','Your pup got to play','Your little one had time to play','Your pup had a play session'],
   friends:['น้องได้เล่นกับเพื่อน ๆ แล้ว','ไปเล่นด้วยกันกับเพื่อนมา','น้องกับเพื่อน ๆ ได้เล่นด้วยกัน','Your pup joined friends for playtime','Your pup and friends played together','Your little one spent time playing with friends'],
   toy:['ของเล่นอยู่กับน้อง กำลังเล่นอยู่เลย','น้องเล่นของเล่นอยู่ตอนนี้','ตอนนี้น้องกำลังเล่นของเล่นอยู่','Your pup is busy playing with a toy','Your little one has a toy to play with right now','Your pup is playing with a toy at the moment'],
   ball:['น้องวิ่งไล่บอลมา','เล่นไล่ลูกบอลกันแล้ว','น้องได้วิ่งตามลูกบอลด้วย','Your pup went chasing after the ball','Your little one gave chase to the ball','Your pup ran after a ball during playtime']
  },
  medicine:{given:['ให้ยาตามที่ผู้ปกครองแจ้งแล้ว','น้องได้รับยาตามคำแนะนำแล้ว','ให้ยาน้องตามที่ฝากไว้เรียบร้อยแล้ว','We gave your pup their medication as instructed','The medication was given as directed','Your pup received the medication as requested']},
  custom:{done:['น้องทำกิจกรรมเรียบร้อยแล้ว','ทำกิจกรรมนี้กันเสร็จแล้ว','น้องทำกิจกรรมนี้เสร็จแล้ว','Your pup finished this activity','This activity is complete','Your little one is done with this activity']}
 };
 const moods=[
  ['bright','ร่าเริง','Cheerful','ดูร่าเริงมากเลย','ท่าทางสดใสมาก','cheerful'],
  ['calm','ผ่อนคลาย','Relaxed','ดูผ่อนคลายดี','ท่าทางสบาย ๆ','relaxed'],
  ['adjusting','กำลังปรับตัว','Settling in','ยังค่อย ๆ ปรับตัวอยู่','ยังอยู่ในช่วงปรับตัว','still settling in'],
  ['curious','อยากรู้อยากเห็น','Curious','ดูสนอกสนใจสิ่งรอบตัวมาก','ดูอยากรู้อยากเห็นเชียว','curious'],
  ['excited','ตื่นเต้น','Excited','ดูตื่นเต้นมากเลย','ท่าทางตื่นเต้นน่าดู','excited'],
  ['shy','เขิน ๆ','Shy','ดูเขิน ๆ นิดนึง','ท่าทางยังเขินอยู่หน่อย ๆ','a little shy'],
  ['sleepy','ง่วง','Sleepy','ดูง่วงนิด ๆ','ท่าทางง่วงแล้ว','sleepy'],
  ['affectionate','อ้อนเก่ง','Affectionate','รอบนี้อ้อนเก่งเลย','ดูขี้อ้อนเป็นพิเศษ','affectionate'],
  ['playful','ขี้เล่น','Playful','ดูขี้เล่นมากเลย','ท่าทางอยากเล่นมาก','playful'],
  ['uneasy','ดูกังวล','Uneasy','ดูกังวลอยู่บ้าง','ท่าทางยังไม่ค่อยสบายใจ','a little uneasy']
 ];
 document.addEventListener('care-copy:mount',event=>{
  const {form,activity,note}=event.detail;
  if(form.querySelector('.care-copy-assistant'))return;
  const box=n('details');box.className='care-copy-assistant';
  box.append(n('summary',t('ช่วยเรียบเรียงจากการดูแลจริง','Help write from observed care')),
   n('small',t('เลือกสิ่งที่เห็นจริง แล้วแตะสำนวนที่ชอบเพื่อแก้ไขก่อนโพสต์','Choose what you observed, then tap a draft to edit before posting.')));
  function field(title,entries){
   const label=n('label',title),select=n('select');
   select.setAttribute('aria-label',title);
   for(const [key,th,eng] of entries)select.append(new Option(t(th,eng),key));
   label.append(select);box.append(label);return select;
  }
  const outcome=field(t('สิ่งที่สังเกต','Observed result'),[]);
  const mood=field(t('อารมณ์ที่สังเกต (ไม่บังคับ)','Observed mood (optional)'),[['','ไม่ระบุอารมณ์','No mood'],...moods]);
  const tone=field(t('สำนวนข้อความ','Writing style'),[['short','กระชับ','Concise'],['warm','อบอุ่น','Warm'],['fun','สดใส ขี้เล่น','Playful'],['plain','สุภาพ ไม่ใส่อีโมจิ','Polite, no emoji']]);
  if(!en)tone.add(new Option('สไตล์ประจำบ้าน','home',true,true),0);
  const period=field('ช่วงเวลา',[['auto','ตามเวลากิจกรรม'],['','ไม่ใส่ช่วงเวลา'],...['เช้า','เที่ยง','บ่าย','เย็น','ค่ำ','ก่อนนอน'].map(x=>[x,x])]);
  const emoji=field('อีโมจิ',[['auto','เลือกให้ตามกิจกรรม'],['','ไม่ใส่'],...['🐶','🐶🏡','🐶🥰🏡','🐶😋','🐶💕🏡','🐶🤣','😴😴😴','🥰'].map(x=>[x,x])]);
  function syncStyle(){
   const home=tone.value==='home';
   period.parentElement.hidden=!home||kind==='medicine'||kind==='custom'||(kind==='rest'&&outcome.value==='bed');
   emoji.parentElement.hidden=!home;
  }
  function houseDraft(result,feeling,quiet,variant){
   const clock=form.querySelector('input[type=time]')?.value;
   const hour=clock?Number(clock.slice(0,2)):NaN;
   const auto=hour>=5&&hour<11?'เช้า':hour>=11&&hour<14?'เที่ยง':hour>=14&&hour<16?'บ่าย':hour>=16&&hour<19?'เย็น':hour>=19&&hour<22?'ค่ำ':'';
   const part=period.parentElement.hidden?'':period.value==='auto'?auto:period.value;
   const round=part==='ก่อนนอน'?part:part?'รอบ'+part:'';
   const when=part==='ก่อนนอน'?part:part?'ตอน'+part:'';
   const meal=part==='ก่อนนอน'?'มื้อก่อนนอน':part?'ข้าว'+part:'ข้าว';
   const food='ทาน'+meal;
   const lines={
    walk:{
     done:['เดินเล่นกัน'+when,'ออกมาเดินเล่น'+round+'กัน'],
     stretch:['มาเดินยืดเส้นยืดสายกัน'+when,'ออกมายืดเส้นยืดสาย'+round+'กัน'],
     potty:['ออกมาเดินทำธุระส่วนตัว'+round,'พาน้องมาทำธุระส่วนตัว'+when],
     sniff:['เดินเล่น'+round+' แวะดมโน่นดมนี่ไปเรื่อยๆ','ออกมาเดินเล่นกัน'+when+' น้องแวะดมสำรวจด้วย'],
     slow:['เดินเล่นกันเบาๆ'+when,'ออกมาเดินเล่น'+round+' ค่อยๆ เดินกันไป'],
     brisk:['เดินเล่น'+round+' น้องเดินฉับๆ เลย','ออกมาเดินกัน'+when+' เดินคล่องเลย'],
     pause:['เดินเล่น'+round+' มีแวะพักด้วย','ออกมาเดินเล่นกัน'+when+' เดินไปพักไป']
    },
    food:{
     eaten:[food+'เรียบร้อยแล้ว','น้อง'+food+'แล้ว'],
     all:[food+'เรียบร้อยแล้ว หมดเกลี้ยงเลย','น้อง'+food+'หมดชามเลย'],
     some:['น้อง'+food+'ไปบ้างแล้วครับ ยังเหลืออยู่ในชาม',food+'แล้วครับ แต่ยังทานไม่หมด'],
     little:['น้อง'+food+'ได้นิดหน่อย','มื้อนี้น้อง'+food+'ไม่เยอะ'],
     slow:['น้องค่อยๆ '+food+' อยู่','น้อง'+food+'ช้าๆ ทีละนิด'],
     none:['น้องยังไม่'+food,'ตอนนี้น้องยังไม่ได้'+food]
    },
    rest:{
     done:['นอนพักผ่อนกัน'+when,'น้องได้พักผ่อนแล้ว'+when],
     nap:['น้องกำลังงีบอยู่','หลับปุ๋ยเลย'],
     awake:['น้องนอนเล่นอยู่','นอนเล่นอยู่ ยังไม่หลับ'],
     woke:['น้องเพิ่งตื่นเลย','เพิ่งตื่นนอนเมื่อกี้เอง'],
     bed:['เตรียมตัวเข้านอนกันแล้ว','น้องเตรียมตัวนอนแล้ว']
    },
    play:{
     done:['เล่นกัน'+when,'มาเล่น'+round+'กัน'],
     friends:['เล่นกับเพื่อน'+round,'มาเล่นกับเพื่อนๆ กัน'+when],
     meet:['ทำความรู้จักกับเพื่อนใหม่กัน','มีเพื่อนใหม่มา กำลังทำความรู้จักกันเลย'],
     toy:['น้องกำลังเล่นของเล่นอยู่','กำลังเล่นของเล่นอยู่เลย'],
     ball:['วิ่งตามลูกบอลกัน'+when,'มาเล่นวิ่งไล่ลูกบอล'+round+'กัน']
    }
   };
   const moreMeals={
    all:[meal+'มื้อนี้ไม่เหลือเลย','น้อง'+food+'จนหมด ไม่เหลือในชามเลย','มื้อ'+(part||'นี้')+'น้องทานหมดทุกคำเลย']
   };
   let line=variant>=2?(kind==='food'&&result==='all'?moreMeals.all[variant-2]:extra[kind][result][variant-2]):lines[kind]?.[result]?.[variant]||rows[kind].find(r=>r[0]===result)[3+variant];
   if(kind==='custom'&&activity.value!=='custom')line=activity.selectedOptions[0].textContent+' · '+line;
   if(part&&(variant>=2?!(kind==='food'&&result==='all'):((kind==='rest'&&result!=='done')||['meet','toy'].includes(result))))line=(part==='ก่อนนอน'?part:part+'นี้')+' '+line;
   if(feeling)line+=' '+feeling[3+variant%2];
   const icon={walk:['🐶','🐶🥰🏡'],play:result==='meet'?['🐶💕🏡','🐶']:['🐶🤣','🐶🩷'],food:['🐶😋','😋'],rest:['bed','nap'].includes(result)?['😴😴😴','💤']:['🐶','🥰'],custom:['🐶','🐶🏡']};
   const suffix=emoji.value==='auto'?(quiet||result==='some'?'':icon[kind]?.[variant%2]||''):emoji.value;
   return line+'ครับ'+suffix;
  }
  const preview=n('div');preview.className='care-drafts';preview.setAttribute('aria-live','polite');
  const build=n('button',t('เรียบเรียง 5 สำนวน','Show 5 drafts'));
  build.type='button';build.className='secondary';
  let kind;
  function reset(){
   syncStyle();preview.replaceChildren();build.hidden=false;
  }
  function choices(){
   kind=Object.hasOwn(rows,activity.value)?activity.value:'custom';
   outcome.replaceChildren(new Option(t('เลือกสิ่งที่บันทึกจริง','Choose an observed result'),''));
   for(const [key,th,eng] of rows[kind])outcome.append(new Option(t(th,eng),key));
   mood.value='';reset();
  }
  build.onclick=()=>{
   const row=rows[kind].find(r=>r[0]===outcome.value);
   if(!activity.value||!row){preview.textContent=t('เลือกกิจกรรมและสิ่งที่สังเกตก่อนนะครับ','Choose an activity and an observation first.');return;}
   const feeling=moods.find(r=>r[0]===mood.value);
   const sensitive=kind==='medicine'||['none','little'].includes(row[0])||['adjusting','uneasy'].includes(mood.value);
   function draft(variant){
   if(tone.value==='home')return houseDraft(row[0],feeling,sensitive,variant);
   const style=sensitive?'plain':tone.value;
   const icons={walk:'🐾',food:'🍽️',rest:'💤',play:'🧸',custom:'🐾'};
   const end=style==='plain'?'':style==='warm'?' 🤍':style==='fun'?' '+icons[kind]+' 🥰':' '+icons[kind];
   let text=variant<2?row[(en?5:3)+variant]:extra[kind][row[0]][(en?3:0)+variant-2];
   if(kind==='custom'&&activity.value!=='custom')text=activity.selectedOptions[0].textContent+' · '+text;
   if(en){
    if(feeling)text+=feeling[0]==='adjusting'?'. Your little one is still settling in':'. They seemed '+feeling[5];
    text+=style==='fun'?'!':'.';
    if(style==='warm')text='A little update from us 💌 '+text;
   }else{
    if(feeling)text+=' '+feeling[3+variant%2];
    if(style==='fun')text+='ครับผม';
    else text+=style==='warm'?'นะครับ':'ครับ';
   }
   return text+end;
   }
   preview.replaceChildren();
   for(let i=0;i<5;i++){
    const text=draft(i),choice=n('button');
    choice.type='button';choice.className='secondary';
    choice.append(n('span',String(i+1)),n('span',text));
    choice.onclick=()=>{
     if(note.value.trim()&&!confirm(t('แทนที่ข้อความเดิมด้วยร่างนี้หรือไม่?','Replace the existing note with this draft?')))return;
     note.value=text;note.dispatchEvent(new Event('input',{bubbles:true}));box.open=false;note.focus();
    };
    preview.append(choice);
   }
   build.hidden=true;
  };
  box.append(build,preview);note.parentElement.after(box);
  activity.addEventListener('change',choices);
  for(const field of [outcome,mood,tone,period,emoji,form.querySelector('input[type=time]')])field?.addEventListener('change',reset);
  choices();
 });
}
