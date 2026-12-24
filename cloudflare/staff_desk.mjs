// Mobile shortcuts reuse the existing routes. No customer details or drafts persist on the device.
export function staffDesk(){
 const en=document.documentElement.lang==='en',t=(th,english)=>en?english:th;
 const make=(tag,cls='',text='')=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
 const roster=document.getElementById('care-roster');
 const waiting=make('div','lp-unsent');
 let lookup,query='';
 function search(container,scope){
  const box=make('div','lp-lookup'),input=make('input'),notice=make('small'),icon=document.getElementById('tool-search');
  input.type='search';input.placeholder=roster?t('ค้นหาชื่อน้อง','Find a pet'):t('ค้นหาชื่อน้องหรือผู้ปกครอง','Find a pet or guardian');
  input.setAttribute('aria-label',input.placeholder);input.autocomplete='off';input.value=query;
  notice.setAttribute('role','status');
  if(icon)box.append(icon.content.cloneNode(true));
  box.append(input,notice);if(roster)roster.before(box);else container.prepend(box);lookup=input;
  const normalize=s=>s.normalize('NFC').toLowerCase().trim();
  function filter(){
   query=input.value;
   const key=normalize(query);
   let matches=0;
   for(const item of container.querySelectorAll(scope)){
    item.hidden=!normalize(item.dataset.lookup||item.querySelector('strong')?.textContent||'').includes(key);
    if(!item.hidden)matches++;
   }
   notice.textContent=!key?'':matches?(t('พบ ','Found ')+matches+t(' รายการ',' matches')):t('ไม่พบชื่อที่ค้นหา','No matching names');
  }
  input.oninput=filter;filter();
  if(roster)new MutationObserver(filter).observe(roster,{childList:true});
 }
 function dashboard(root){
  const first=root.querySelector('.boarding-list');
  if(first)search(first.closest('.lp-tab-panel')||root,'.boarding-list > article');
 }
 const pages=new Map();
 function setActive(mode){
  for(const [page,button] of pages){
   button.className=page===mode?'lp-primary':'secondary';
   if(page===mode)button.setAttribute('aria-current','page');
   else button.removeAttribute('aria-current');
  }
 }
 function install(setMode){
  if(roster)search(roster.parentElement,'#care-roster > article');
  const nav=make('nav','lp-dock');
  nav.setAttribute('aria-label',t('ทางลัดพนักงาน','Staff shortcuts'));
  const add=(label,icon,action,page)=>{
   const button=make('button','secondary',label);
   button.type='button';button.onclick=action;
   const template=document.getElementById('tool-'+icon);
   if(template)button.prepend(template.content.cloneNode(true));
   if(page)pages.set(page,button);
   nav.append(button);
   return button;
  };
  add(t('หน้าแรก','Home'),'list',()=>{
   if(!roster)setMode('dashboard');
   if(lookup?.closest('.lp-tab-panel')?.hidden)document.querySelector('#stays .lp-section-tabs [role=tab]')?.click();
   window.scrollTo(0,0);
  },'dashboard');
  if(!roster)add(t('ปฏิทิน','Calendar'),'calendar',()=>{setMode('calendar');window.scrollTo(0,0)},'calendar');
  const care=add(t('งานดูแล','Care'),'current',()=>document.dispatchEvent(new Event('daily-care:open')));
  care.setAttribute('aria-haspopup','dialog');
  if(!roster)add(t('ลูกค้า','Clients'),'customers',()=>{setMode('customers');window.scrollTo(0,0)},'customers');
  else add(t('ค้นหา','Search'),'search',()=>{lookup.focus();lookup.scrollIntoView({block:'center'})});
  setActive('dashboard');
  document.body.append(waiting,nav);
 }
 function uploads(name,actions,signal,resume){
  const bar=make('div','lp-upload-status'),retry=make('button','secondary');
  retry.type='button';bar.setAttribute('role','status');actions.prepend(bar);
  const warn=e=>{e.preventDefault();e.returnValue=''};
  const stop=()=>{retry.remove();bar.remove();window.removeEventListener('beforeunload',warn)};
  signal.addEventListener('abort',stop,{once:true});
  function update(photos,videos,failed=false){
   const total=photos.add.length+videos.add.length;
   const left=photos.add.filter(p=>!p.done).length+videos.add.filter(v=>!v.posterSaved).length;
   if(!left){stop();return}
   window.addEventListener('beforeunload',warn);
   bar.textContent=(failed?t('ส่งไม่ครบ · ','Incomplete · '):'')+t('รูปและวิดีโอที่รอส่ง ','Media pending ')+left+' / '+total;
   bar.classList.toggle('is-error',failed);
   retry.textContent=name+' · '+bar.textContent;
  }
  const discard=()=>!bar.textContent||!bar.isConnected||confirm(t('กิจกรรมบันทึกแล้วแต่ไฟล์ยังส่งไม่ครบ ต้องการยกเลิกไฟล์ที่เหลือหรือไม่?','Activity saved. Discard remaining uploads?'));
  function park(){
   if(!bar.textContent||!bar.isConnected)return;
   retry.onclick=()=>resume(false);
   waiting.append(retry);
  }
  return {update,stop,discard,park,pending:()=>!!bar.textContent&&bar.isConnected,show:()=>retry.remove()};
 }
 return {dashboard,install,uploads,setActive};
}

export const staffDeskCss=`
body.staff-app[data-theme] header.app-header{padding-block:12px;gap:10px;margin-block:12px}
body.staff-app[data-theme] #staff-banner{min-height:88px;margin-bottom:14px;padding:12px 22px!important;grid-template-columns:minmax(0,1fr) 116px}
body.staff-app[data-theme] #staff-banner .season-mascot{width:116px}
body.staff-app[data-theme] :is(button.lp-primary,.care-dashboard-actions>button:first-child,#care-roster article button:first-child,.care-work-actions:not(.is-completed)>button:first-child,.care-activity-form button[type=submit]){
 background:#315e49!important;color:#fffbef!important;border-color:#315e49!important;box-shadow:0 3px 8px #204b3215}
body.staff-app[data-theme] .lp-lookup{display:grid;grid-template-columns:24px minmax(0,1fr);align-items:center;gap:0 8px;margin:0 0 12px;padding:1px 14px;color:#426452;background:#fffdf7;border:1px solid #ceb799;border-radius:16px}
.lp-lookup:focus-within{outline:2px solid #315e49;outline-offset:1px}
.lp-lookup>svg,.lp-dock svg{width:20px;height:20px}
body.staff-app[data-theme] .lp-lookup input{margin:0;min-width:0;width:100%;min-height:46px;padding:6px 0;background:transparent!important;box-shadow:none;border:0;outline:none;font-size:16px}
.lp-lookup small{grid-column:2;margin-bottom:6px}
.lp-summary-tools[hidden],.lp-lookup small:empty,.staff-app :is(.boarding-list,#care-roster)>article[hidden],.lp-upload-status:empty,.lp-unsent:empty,.lp-dock{display:none!important}
body.staff-app[data-theme] .staff-care-home>.lp-lookup{margin-top:12px}
body.staff-app[data-theme] #stays .card:has(>.boarding-list){padding:14px}
body.staff-app[data-theme] #stays .card:has(>.boarding-list)>.heading{display:flex;align-items:center;gap:6px;justify-content:space-between;flex-wrap:wrap;margin:0 0 12px}
body.staff-app[data-theme] #stays .card:has(>.boarding-list)>.heading h2{margin:0;font-size:17px}
body.staff-app[data-theme] #stays .card:has(>.boarding-list)>.heading button{margin:0;min-height:44px;padding:6px 9px;font-size:13px}
body.staff-app[data-theme] .boarding-list>.lp-family-stay .current-dog-identity>div{grid-column:2;grid-row:1/3;align-self:center;gap:2px}
body.staff-app[data-theme] .boarding-list>.lp-family-stay .current-dog-identity .stay-countdown{grid-row:2;grid-column:1;justify-self:start;max-width:106px;font-size:12px!important;padding:3px 7px}
body.staff-app[data-theme] .lp-family-stay .current-dog-identity{gap:6px 12px;align-items:center!important}
body.staff-app[data-theme] .lp-family-stay .current-dog-heading{gap:6px;margin:0}
body.staff-app[data-theme] .lp-family-stay button.care-pet-portrait{background:transparent!important;border:0;box-shadow:none;justify-self:start;padding:0}
body.staff-app[data-theme] .lp-family-stay .current-dog-pickup{justify-items:start;text-align:left}
body.staff-app[data-theme] #care-roster{margin-top:12px;gap:10px}
body.staff-app[data-theme] #care-roster article{margin:0;padding:12px}
body.staff-app[data-theme] #care-roster button{min-height:44px}
.staff-app .lp-pet-panel{min-width:0;display:grid;gap:9px}
.staff-app .lp-pet-panel+.lp-pet-panel{border-top:1px solid #e3cfba;padding-top:12px;margin-top:12px}
body.staff-app[data-theme] .boarding-list>.lp-family-stay{display:block;min-width:0;padding:16px}
body.staff-app[data-theme] .lp-family-stay .boarding-checkout-actions{margin-top:12px}
body.staff-app[data-theme] .lp-family-stay .care-dashboard-actions{margin:0;gap:8px}
body.staff-app[data-theme] .lp-pet-panel .today-details{margin:0}
body.staff-app[data-theme] .lp-pet-panel .today-details summary{line-height:1.6;min-height:32px}
body.staff-app[data-theme] .lp-family-stay :is(.boarding-checkout-actions,.care-dashboard-actions) button{min-height:44px;padding:8px 12px}
body.staff-app[data-theme] .lp-family-stay button.stay-checkout-button{background:#fffaf1!important;color:#653d27!important;border:1px solid #c9aa8e!important}
body.staff-app[data-theme] .staff-care-home h1{font-size:22px;margin-block:6px}
body.staff-app[data-theme] :is(.lp-summary-tools,.lp-summary-actions) button{font-size:15px;min-height:44px;padding:8px 11px}
.staff-app .care-activity-dialog .actions:has(.lp-upload-status){flex-wrap:wrap}
.lp-upload-status{grid-column:1/-1;flex:1 0 100%;box-sizing:border-box;padding:8px 12px;border-radius:12px;font-weight:650;color:#284f36;background:#e2efe1}
.staff-app .lp-link-views{display:flex;justify-content:space-between;align-items:center;gap:6px 12px;flex-wrap:wrap;padding:9px 12px;border-radius:12px;margin-block:6px;background:#f6e9d6;overflow-wrap:anywhere}
.staff-app .lp-link-views strong{white-space:nowrap}
.staff-app .care-family-link+.lp-link-views{background:#e6efe5;color:#2e5541}
.lp-upload-status.is-error{background:#ffe6dc;color:#873416}
.lp-unsent{position:fixed;right:12px;bottom:16px;display:grid;gap:4px;max-width:90vw;max-height:26vh;overflow:auto;z-index:65}
body.staff-app[data-theme] .lp-unsent button{background:#fff0dc!important;border:1px solid #b47140;color:#773821!important}
@media screen and (width > 760px){
 body.staff-app[data-staff-care-only="0"]:not(.booking-page-active):not(:has(dialog[open])) .lp-dock{display:flex!important;justify-content:flex-end;margin:16px}
 .lp-dock button:not([aria-haspopup]){display:none!important}
 .lp-dock svg{vertical-align:middle;margin-inline-end:6px}
}
@media(max-width:760px){
 body.staff-app[data-theme] #stays .boarding-list:has(>article>.upcoming-dog-heading){grid-template-columns:minmax(0,1fr)}
 body.staff-app[data-theme] #stays .upcoming-dog-heading+.stay-countdown-row{display:flex!important;flex-wrap:wrap;justify-content:space-between}
 body.staff-app[data-theme] #stays .upcoming-dog-heading+.stay-countdown-row>.stay-countdown{flex:none;overflow-wrap:normal}
 body.staff-app[data-theme]{padding-bottom:calc(85px + env(safe-area-inset-bottom))}
 body.staff-app[data-theme] header.app-header{margin:8px 10px 10px;padding:10px 12px;gap:8px;border-radius:18px}
 body.staff-app[data-theme] header.app-header .brand>img{width:105px}
 body.staff-app[data-theme] header.app-header .primary-nav>a{min-width:65px;min-height:47px;gap:3px;padding:6px 9px}
 body.staff-app[data-theme] #staff-banner{min-height:0;grid-template-columns:minmax(0,1fr) 72px;gap:10px;margin:0 10px 10px;padding:9px 16px!important}
 body.staff-app[data-theme] #staff-banner .season-mascot{width:72px}
 body.staff-app[data-theme] #staff-banner .screen-heading h1{font-size:19px;margin-bottom:0}
 body.staff-app[data-theme] #staff-banner .screen-heading p{font-size:12px}
 body.staff-app[data-theme] #stays .lp-section-tabs{margin:8px 0;padding:4px}
 body.staff-app[data-theme] .boarding-list>.lp-family-stay{padding:13px;border-radius:18px}
 body.staff-app[data-theme] .lp-family-stay :is(.care-dashboard-actions,.boarding-checkout-actions){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
 body.staff-app[data-theme] .lp-family-stay :is(.care-dashboard-actions,.boarding-checkout-actions) button{width:100%;font-size:14px;white-space:normal;padding-inline:6px}
 body.staff-app[data-theme]:not(.booking-page-active):not(:has(dialog[open],input:focus,textarea:focus)) .lp-dock{display:flex!important;position:fixed;inset:auto 8px 0;gap:5px;z-index:62;padding:6px 7px calc(6px + env(safe-area-inset-bottom));background:#fffaf3;border:1px solid #e4ceaf;border-radius:20px 20px 0 0;box-shadow:0 -6px 16px #60371610}
 body.staff-app[data-theme] .lp-dock button{display:flex;flex:1 1 0;flex-direction:column;align-items:center;justify-content:center;padding:5px 2px;min-width:0;line-height:1.4;gap:3px;min-height:53px;border-radius:14px;font-size:13px;margin:0;box-shadow:none}
 body.staff-app[data-theme] .lp-dock .secondary{background:transparent!important;border-color:transparent!important;color:#5c3925!important}
 .lp-unsent{bottom:calc(74px + env(safe-area-inset-bottom))}
}
`;
