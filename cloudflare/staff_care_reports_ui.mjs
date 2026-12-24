export const staffReportCss=`
.staff-app .lp-summary-dialog{width:min(570px,calc(100vw - 20px));max-width:95vw;box-sizing:border-box;max-height:93dvh;padding:0;border-radius:22px;background:#fffaf3;color:#472f20;overflow:auto}
.lp-summary-dialog form,.lp-summary-body{display:grid;gap:14px;min-width:0}
.lp-summary-body{padding:0 16px 16px}
.lp-summary-dialog .lp-summary-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:0;background:#fffaf3;z-index:3;padding:14px 16px;border-bottom:1px solid #ebdbc7}
.lp-summary-dialog .lp-summary-bar h2{margin:0;font-size:20px;overflow-wrap:anywhere}
.lp-summary-dialog label{display:grid;gap:4px;font-weight:600}
.lp-summary-dialog textarea{min-width:0;width:100%;box-sizing:border-box;resize:vertical;font:inherit;font-weight:400}
.lp-summary-dialog p{margin:0;overflow-wrap:anywhere}
.lp-summary-body>small,.lp-summary-body form>small,.lp-summary-dialog .lp-summary-tip,.lp-memory{padding:12px 14px;border-radius:14px;color:#30513f;background:#ebf1e6;white-space:pre-wrap;overflow-wrap:anywhere}
.lp-summary-dialog .lp-choice{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;max-height:236px;overflow:auto;padding:5px}
.lp-choice label{position:relative;cursor:pointer}
.lp-choice img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px}
.lp-choice input{position:absolute;bottom:3px;right:3px;accent-color:#285a46;min-height:0!important;width:22px!important;height:22px!important}
.lp-choice input:checked+img{outline:3px solid #285a46}
.lp-summary-dialog [role=status]:empty,.lp-summary-dialog [hidden]{display:none!important}
.lp-summary-dialog [role=status]{padding:10px;color:#7a361c;background:#fff2df;border-radius:12px}
.lp-summary-dialog .lp-summary-actions,.lp-summary-tools{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.lp-summary-tools{margin:10px 0}.lp-summary-tools button{flex:1 1 auto}
.lp-summary-dialog .lp-summary-actions{position:sticky;bottom:0;background:#fffaf3;padding:9px 0;z-index:1}
.lp-summary-actions button{flex:1 1 auto}
.lp-memory{margin:7px 0}.lp-memory summary{cursor:pointer;font-weight:600}.lp-memory p{margin:4px 0}
`;

export function staffCareReports(card){
 const en=document.documentElement.lang==='en',t=(th,eng)=>en?eng:th;
 const n=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
 function btn(title,fn,primary=false){
  const b=n('button',title,primary?'lp-primary':'secondary');b.type='button';b.onclick=fn;return b;
 }
 const prefs={sleep:t('ที่นอนและการพักผ่อน','Sleep and bedding'),toys:t('ของเล่นและกิจกรรมโปรด','Favourite toys and games'),
  fears:t('สิ่งที่กลัวหรือควรหลีกเลี่ยง','Fears and triggers'),comfort:t('วิธีช่วยให้ผ่อนคลาย','Comfort tips'),requests:t('ความต้องการพิเศษของครอบครัว','Family preferences')};
 const limits={highlight:300,care:400,message:500,requests:300};
 const date=stamp=>new Intl.DateTimeFormat(en?'en-GB':'th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium'}).format(new Date(stamp));
 const prefTitle=t('ความชอบของน้อง','Pet preferences');
 const homeTitle=t('สรุปวันกลับบ้าน','Going home');
 function checkin(host,customer,signal){
  if(!customer)return;
  fetch('/api/customers/'+customer+'?view=pet-preferences',{signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
   if(signal.aborted)return;
   for(const pet of data.pets||[]){
    const dog=Array.from(host.children).find(el=>el.dataset.dogId===String(pet.id));
    if(!dog||!Object.values(pet.fields).some(Boolean))continue;
    const box=n('details','','lp-memory');box.open=true;
    box.append(n('summary',prefTitle+' · '+dog.querySelector('strong').textContent+' · '+date(pet.updated_at)));
    for(const [key,label] of Object.entries(prefs))if(pet.fields[key])box.append(n('p',label+' · '+pet.fields[key]));
    box.append(n('small',t('ทีมงานเท่านั้น · ทวนข้อมูลกับผู้ปกครองก่อนใช้','Staff only · Confirm with the guardian.')));
    host.after(box);
   }
  }).catch(()=>{if(!signal.aborted)host.after(n('small',t('โหลดความชอบไม่ได้ กรุณาทวนกับผู้ปกครอง','Preferences unavailable. Confirm with the guardian.')))});
 }
 function open(endpoint,view,signal){
  const dialog=n('dialog','','lp-summary-dialog'),head=n('div','','lp-summary-bar'),heading=n('h2'),body=n('div','','lp-summary-body');
  const pref=view==='pet-preferences',title=pref?prefTitle:homeTitle;
  let busy=false,dirty=false,model;
  const discard=()=>!dirty||confirm(t('ออกโดยไม่บันทึกการแก้ไขหรือไม่?','Discard unsaved changes?'));
  const close=btn(t('ปิด','Close'),()=>{if(!busy&&discard())dialog.close()});
  head.append(heading,close);heading.textContent=title;dialog.setAttribute('aria-label',title);
  dialog.append(head,body);document.body.append(dialog);
  const dispose=()=>dialog.close();
  signal.addEventListener('abort',dispose,{once:true});
  dialog.oncancel=e=>{if(busy||!discard())e.preventDefault()};
  dialog.onclose=()=>{signal.removeEventListener('abort',dispose);dialog.remove()};
  dialog.showModal();
  const url=endpoint+'?view='+view+'&lang='+(en?'en':'th');
  async function load(notice=''){
   body.replaceChildren(n('p',t('กำลังโหลด…','Loading…')));
   try{
    const res=await fetch(url,{signal});
    if(!res.ok)throw Error();
    model=await res.json();if(!dialog.open)return;
    dirty=false;heading.textContent=title+' · '+model.name;
    render(notice);
   }catch{body.replaceChildren(n('p',t('โหลดข้อมูลไม่ได้','Could not load data.')),btn(t('ลองอีกครั้ง','Retry'),()=>load()))}
  }
  function render(notice){
   const m=model,form=n('form'),error=n('p'),actions=n('div','','lp-summary-actions'),fields={},chosen=new Set(m.content?.photos||[]);
   form.onsubmit=e=>e.preventDefault();form.oninput=()=>dirty=true;
   error.setAttribute('role','status');body.replaceChildren();
   if(notice)form.append(n('p',notice,'lp-summary-tip'));
   if(pref)form.append(n('small',t('สำหรับทีมเท่านั้น · ข้อมูลนี้ติดตามน้องไปครั้งถัดไป ไม่ส่งให้ลูกค้า แยกจากสมุดดูแลของผู้ปกครอง','Staff only · Shown at future check-ins, separate from the guardian notebook.')));
   else{
    form.append(n('small',date(m.start)+(m.start===m.end?'':' – '+date(m.end))+'\n'+
     (m.published?t('เผยแพร่แล้ว · แก้ไขแล้วตรวจอีกครั้งก่อนอัปเดต','Published · Review changes before updating.'):t('เฉพาะทีมจนกว่าจะกดเผยแพร่','Private until you publish.'))));
    if(!m.url&&!m.published)form.append(n('p',t('ยังไม่มีลิงก์ที่ใช้งานได้ เก็บเป็นร่างได้','No active timeline link. You can save a draft.')));
   }
   if(m.updated)form.append(n('p',t('บันทึกล่าสุด ','Last saved ')+date(m.updated)));
   const labels=pref?prefs:{highlight:t('กิจกรรมที่ชอบจากที่สังเกต','Observed favourites'),
    care:t('ข้อมูลที่ฝากถึงทางบ้าน','Notes for home'),message:t('ข้อความอำลา','Farewell')};
   for(const [key,label] of Object.entries(labels)){
    const l=n('label',label),input=Object.assign(n('textarea'),{rows:2,maxLength:limits[key]||240,value:(pref?m.fields:m.content)[key]||''});
    fields[key]=input;l.append(input);form.append(l);
   }
   if(!pref&&m.available.length){
    const gallery=n('div','','lp-choice');
    const count=n('strong');
    const update=()=>count.textContent=t('รูปเด่น · เลือกได้สูงสุด 3 รูป','Highlights · Up to 3 photos')+' ('+chosen.size+'/3)';
    update();
    m.available.forEach((id,i)=>{
     const label=n('label'),check=Object.assign(n('input'),{type:'checkbox',checked:chosen.has(id)});
     check.setAttribute('aria-label',t('รูปที่ ','Photo ')+(i+1));
     check.onchange=()=>{
      if(!check.checked)chosen.delete(id);
      else if(chosen.size<3)chosen.add(id);
      else{check.checked=false;error.textContent=t('เลือกรูปได้สูงสุด 3 รูป','Choose up to three photos.');return}
      error.textContent='';update();
     };
     label.append(check,Object.assign(n('img'),{alt:'',loading:'lazy',src:endpoint+'/photos/'+id}));gallery.append(label);
    });
    form.append(count,gallery);
   }
   const values=()=>Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));
   const content=()=>({...values(),photos:[...chosen]});
   const preview=n('div');preview.hidden=true;
   async function save(action,review){
    if(busy)return;
    busy=true;error.textContent='';close.disabled=true;
    const controls=Array.from(body.querySelectorAll('button,input,textarea')).filter(el=>!el.disabled);
    controls.forEach(el=>el.disabled=true);
    try{
     const data={revision:m.revision,action};
     if(pref)data.fields=values();
     else if(action!=='withdraw-report'){data.content=review||content();data.reviewed=!!review;data.start=m.start;data.end=m.end;}
     const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal});
     if(!response.ok){
      error.textContent=response.status===409?t('ข้อมูลหรือลิงก์เปลี่ยนแล้ว กรุณาเปิดใหม่เพื่อตรวจสอบ','Changed data or link. Reopen to review.'):t('บันทึกไม่ได้ กรุณาตรวจข้อมูล','Could not save. Check the fields.');
      return;
     }
     dirty=false;
     await load(review?t('เผยแพร่ในไทม์ไลน์แล้ว','Published on the timeline.'):action==='withdraw-report'?t('นำออกจากไทม์ไลน์แล้ว','Removed from the timeline.'):t('บันทึกแล้ว','Saved.'));
    }catch{error.textContent=t('ยังยืนยันผลไม่ได้ กรุณาตรวจสอบก่อนลองอีกครั้ง','Result unknown. Check before retrying.')}
    finally{busy=false;close.disabled=false;controls.forEach(el=>el.disabled=false);if(error.textContent)error.scrollIntoView({block:'center'})}
   }
   if(pref)actions.append(btn(t('บันทึกความชอบ','Save preferences'),()=>save('save-preferences'),true));
   else{
    if(!m.published)actions.append(btn(t('เก็บร่าง','Save draft'),()=>save('draft-report')));
    if(m.published){
     if(m.url)form.append(btn(t('คัดลอกลิงก์ไทม์ไลน์','Copy timeline link'),async()=>{
      const href=m.url+'?day='+m.content.end+'&lang='+(en?'en':'th');
      try{await navigator.clipboard.writeText(href);error.textContent=t('คัดลอกแล้ว','Copied.')}catch{prompt(t('ลิงก์ไทม์ไลน์','Timeline link'),href)}
     }));
     form.append(btn(t('ยกเลิกเผยแพร่','Unpublish'),()=>{
      if(confirm(t('นำรายงานออกจากไทม์ไลน์และเก็บฉบับเดิมเป็นร่างหรือไม่?','Remove from the timeline and keep the last saved version as a draft?')))save('withdraw-report');
     }));
    }
    actions.append(btn(t('ตรวจการ์ด','Preview card'),()=>{
     const review=content();
     if(!review.photos.length&&!Object.values(values()).some(Boolean)){error.textContent=t('กรุณาเพิ่มข้อความหรือรูป','Add text or photos.');return}
     preview.replaceChildren();const paper=n('div');paper.innerHTML=card({...m,content:review},endpoint,en);
     const footer=n('div','','lp-summary-actions');
     footer.append(btn(t('กลับไปแก้ไข','Edit'),()=>{form.hidden=false;preview.hidden=true;error.textContent='';dialog.scrollTop=0}));
     if(!m.url)preview.append(n('p',t('ต้องเปิดลิงก์ไทม์ไลน์ของน้องก่อนเผยแพร่','Activate the pet’s timeline link before publishing.')));
     if(m.url)footer.append(btn(m.published?t('ยืนยันอัปเดต','Confirm update'):t('ยืนยันเผยแพร่','Confirm publish'),()=>save('publish-report',review),true));
     preview.append(paper,footer);preview.hidden=false;form.hidden=true;dialog.scrollTop=0;error.textContent='';
    },true));
   }
   form.append(actions);body.append(form,preview,error);dialog.scrollTop=0;
  }
  load();
 }
 function mount(host,endpoint,signal){
  const tools=n('div','','lp-summary-tools');
  tools.append(btn(homeTitle,()=>open(endpoint,'going-home',signal)),
   btn(prefTitle,()=>open(endpoint,'pet-preferences',signal)));
  host.after(tools);return tools;
 }
 return {mount,checkin};
}
