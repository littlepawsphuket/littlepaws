import {offerHTML,offerCSS} from './promotions.mjs';

export function promotionEditor(en){
 const nonce=crypto.randomUUID(),title=en?'Manage promotions':'จัดการโปรโมชั่น';
 return new Response(`<!doctype html><html lang="${en?'en':'th'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
 <style>
 *{box-sizing:border-box}body{margin:0;background:#f6ede0;color:#513528;font:16px/1.5 system-ui}
 main{max-width:960px;margin:auto;padding:18px}header,nav{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
 h1{font-size:25px}h2{font-size:19px}a{color:#60432c}
 button,input,select,textarea{font:inherit;border:1px solid #dbc2a6;padding:10px;border-radius:13px;min-width:0;max-width:100%;color:inherit;background:#fffdf9}
 input,select,textarea{width:100%;display:block;margin:4px 0 12px}label{display:block;min-width:0}
 button{cursor:pointer}button.primary{background:#2f5c4b;color:white}button:disabled{opacity:.5}
 fieldset,.panel{border:1px solid #e5d4c0;border-radius:18px;background:#fffbf5;padding:16px;margin:15px 0;min-width:0}
 legend{font-weight:700}small{color:#805734}canvas,.media{display:block;max-width:100%;max-height:320px;border-radius:12px}
 #preview{max-width:390px;margin:auto}#status{color:#934319;font-weight:bold}
 .actions{position:sticky;bottom:0;padding:12px 0;background:#f6ede0;z-index:1}
 .row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px}
 @media(min-width:820px){.editor{display:grid;grid-template-columns:1fr 390px;gap:22px}.side{position:sticky;top:10px;max-height:96vh;overflow:auto;align-self:start}}
 ${offerCSS}</style>
 <main><header><a href="/?lang=${en?'en':'th'}#settings">← Little Paws</a><h1>${title}</h1></header><div id="app"></div><p id="status" role="status"></p></main>
 <script nonce="${nonce}">(${editor.toString()})(${en},${offerHTML.toString()})</script></html>`,{headers:{
 'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; script-src 'nonce-"+nonce+"'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
}
function editor(en,render){
 const api='/api/promotions',t=(a,b)=>en?b:a,app=document.querySelector('#app'),status=document.querySelector('#status');
 function el(parent,tag,text='',props={}){
  const n=Object.assign(document.createElement(tag),{textContent:text},props);parent.append(n);return n;
 }
 const btn=(parent,text,onclick,className='')=>el(parent,'button',text,{type:'button',onclick,className});
 const states={draft:t('ร่าง','Draft'),active:t('เปิด','Enabled'),off:t('ปิด','Disabled')};
 let plans=[],urls=[];
 const local=file=>{const u=URL.createObjectURL(file);urls.push(u);return u};
 function clear(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[];app.replaceChildren();scrollTo(0,0)}
 async function list(){
  try{
   const response=await fetch(api+'?list');
   if(!response.ok)throw Error();
   const data=await response.json();plans=data.plans;clear();
   btn(app,t('+ เพิ่มโปรโมชั่น','+ New promotion'),()=>edit({status:'draft',priority:0,audience:'all'}),'primary');
   const now=new Date(Date.now()+25200000).toISOString().slice(0,16);
   for(const p of data.items){
    const box=el(app,'div','',{className:'panel'}),row=el(box,'nav');
    el(row,'strong',p.name);
    btn(row,t('แก้ไข','Edit'),()=>edit(p));
    const state=p.status!=='active'?states[p.status]:p.end&&now>=p.end?t('สิ้นสุดแล้ว','Ended'):p.start&&now<p.start?t('ตั้งเวลาแล้ว','Scheduled'):states.active;
    el(box,'p',state+' · '+t('ลำดับ ','Priority ')+p.priority+' · '+p.audience);
    if(p.start||p.end)el(box,'small',(p.start||'—').replace('T',' ')+' → '+(p.end||'—').replace('T',' ')+' · Bangkok');
   }
  }catch{status.textContent=t('โหลดรายการไม่ได้ กรุณาตรวจสอบสิทธิ์และฐานข้อมูล','Unable to load. Check access and database.')}
 }
 function edit(original){
  clear();status.textContent='';
  const p={...original},layout=el(app,'div','',{className:'editor'}),form=el(layout,'form'),side=el(layout,'div','',{className:'side'});
  const tools=el(side,'nav'),preview=el(side,'div','',{id:'preview'}),files={},jobs=new Set();
  let english=en,details=false;
  function paint(){preview.innerHTML=render(p,english,details,plans,api,true)}
  btn(tools,'TH / EN',()=>{english=!english;paint()});
  btn(tools,t('การ์ด / รายละเอียด','Card / Details'),()=>{details=!details;paint()});
  function group(title){const box=el(form,'fieldset');el(box,'legend',title);return box}
  function field(host,key,label,type='text',options=null){
   const wrap=el(host,'label',label),input=el(wrap,options?'select':type==='area'?'textarea':'input','',{name:key});
   if(options)for(const [value,text] of Object.entries(options))el(input,'option',text,{value});
   else if(type==='area')input.rows=3;else input.type=type;
   input.value=p[key]??'';
   input.oninput=()=>{p[key]=type==='number'?input.valueAsNumber:input.value;paint()};
   input.oninput();return input;
  }
  const setup=group(t('การเผยแพร่','Publishing'));
  field(setup,'name',t('ชื่อภายใน','Internal name')).required=true;
  const row=el(setup,'div','',{className:'row'});
  field(row,'status',t('สถานะ','Status'),'select',states);
  Object.assign(field(row,'priority',t('ลำดับสูงแสดงก่อน','Higher priority first'),'number'),{min:0,max:999,required:true});
  field(setup,'audience',t('กลุ่มผู้ชม','Audience'),'select',{all:t('ทุกคน','Everyone'),member:'Member',vip:'VIP',no_pass:t('ไม่มี Stay Pass ที่ยังใช้งานอยู่','No active Stay Pass'),expiring:t('Stay Pass หมดอายุใน 30 วัน','Pass expires within 30 days')});
  el(setup,'small',t('เวลาไทย · เว้นว่างเพื่อไม่จำกัดเวลา','Asia/Bangkok · Leave blank for no limit'));
  field(setup,'start',t('เริ่มแสดง','Start'),'datetime-local');
  field(setup,'end',t('หยุดแสดง','Stop'),'datetime-local');
  const media=group(t('ภาพปก 16:9 · แนะนำ 1280 × 720','Cover 16:9 · Recommended 1280 × 720'));
  el(media,'small',t('เลือกภาพแล้วเลื่อน X / Y เพื่อจัดกรอบ ระบบบีบอัดให้เมื่อบันทึก','Choose a photo, zoom and adjust X / Y. Compressed on save.'));
  const cover=el(media,'input','',{type:'file',accept:'image/jpeg,image/png,image/webp',name:'cover'});
  const crop=el(media,'div','',{hidden:true}),canvas=el(crop,'canvas','',{width:1280,height:720});
  let photo;
  const sliders=['Zoom','X','Y'].map((key,i)=>{
   const n=el(el(crop,'label',i?key:t('ขยาย','Zoom')),'input','',{type:'range',min:i?0:100,max:i?100:300,value:i?50:100});
   n.oninput=draw;return n;
  });
  function draw(){
   const [z,x,y]=sliders.map(n=>+n.value/100),s=Math.max(1280/photo.width,720/photo.height)*z;
   canvas.getContext('2d').drawImage(photo,(1280-photo.width*s)*x,(720-photo.height*s)*y,photo.width*s,photo.height*s);
   p.cover=canvas.toDataURL('image/jpeg',.82);paint();
  }
  const compress=c=>new Promise((resolve,reject)=>c.toBlob(b=>b&&b.size<=1500000?resolve(b):reject(Error()),'image/jpeg',.82));
  const mediaError=t('กรุณาตรวจภาพปก ชนิดและขนาดไฟล์','Check cover, file format and size');
  function upload(input,key){
   input.onchange=async()=>{
    const f=input.files[0];if(!f)return;
    jobs.add(key);input.disabled=true;status.textContent='';
    try{
     if(f.size>16000000)throw Error();
     if(key==='video'){
      if(f.type!=='video/mp4')throw Error();
      const v=document.createElement('video');v.preload='metadata';v.src=local(f);
      await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=no});
      if(!(v.duration>0&&v.duration<=40))throw Error();
      files.video=f;p.video=v.src;details=true;
     }else{
      if(!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error();
      const img=new Image();img.src=local(f);await img.decode();
      if(key==='cover'){photo=img;crop.hidden=false;details=false;draw()}
      else{
       const c=document.createElement('canvas'),s=Math.min(1,1800/Math.max(img.width,img.height));
       c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
       files.photo=await compress(c);p.photo=local(files.photo);details=true;
      }
     }
     paint();
    }catch{input.value='';status.textContent=mediaError;status.scrollIntoView()}
    finally{jobs.delete(key);input.disabled=false}
   };
   btn(input.parentNode,t('นำออก','Remove'),()=>{
    if(jobs.has(key))return;
    if(key==='cover'){photo=null;crop.hidden=true}
    input.value='';p[key]=null;delete files[key];paint();
   });
  }
  upload(cover,'cover');
  for(const key of ['photo','video']){
   const wrap=el(media,'div');
   el(wrap,'p',key==='video'?'Reel 9:16 · MP4 H.264 ≤ 16 MB / 40 s':t('รูปในรายละเอียด','Detail photo'));
   upload(el(wrap,'input','',{name:key,type:'file',accept:key==='video'?'video/mp4':'image/jpeg,image/png,image/webp'}),key);
  }
  if(p.catalog)el(media,'p',t('แสดงราคาจาก Stay Pass อัตโนมัติ','Live Stay Pass pricing'));
  for(const lang of ['th','en']){
   const box=group(lang==='th'?'ภาษาไทย':'English');
   for(const [key,label,max] of [['title',t('หัวข้อ','Title'),90],['brief',t('ข้อความสั้น','Summary'),240],['body',t('รายละเอียด','Details'),3000],['price',t('ราคา','Price'),200],['terms',t('เงื่อนไข','Terms'),1200],['cta',t('ข้อความบนปุ่ม','Button label'),50]]){
    const input=field(box,key+'_'+lang,label,max>200?'area':'text');input.maxLength=max;
    input.onfocus=()=>{english=lang==='en';details=!['title','brief'].includes(key);paint()};
   }
  }
  const link=group(t('ปลายทาง','Destination'));
  field(link,'url','HTTPS · LINE / Little Paws','url').placeholder='https://lin.ee/9luEUW4';
  el(link,'small','lin.ee · line.me · https://littlepawsphuket.com/book');
  const actions=el(form,'nav','',{className:'actions'});
  btn(actions,t('กลับ','Back'),list);
  btn(actions,t('พรีวิว','Preview'),()=>side.scrollIntoView());
  const save=el(actions,'button',t('บันทึก','Save'),{type:'submit',className:'primary'});
  form.onsubmit=async e=>{
   e.preventDefault();if(jobs.size||save.disabled)return;
   if(p.status==='active'&&!p.cover&&!p.catalog){status.textContent=mediaError;status.scrollIntoView();return}
   save.disabled=true;
   try{
    const data=new FormData();
    if(photo)files.cover=await compress(canvas);
    for(const [key,file] of Object.entries(files))data.append(key,file,'upload.'+(key==='video'?'mp4':'jpg'));
    data.append('data',JSON.stringify({...p,cover:!!p.cover,video:!!p.video,photo:!!p.photo}));
    const res=await fetch(api,{method:'POST',body:data});
    if(!res.ok)throw Error(String(res.status));
    status.textContent=t('บันทึกแล้ว','Saved');await list();
   }catch(err){
    status.textContent=err.message==='409'?t('ข้อมูลเปลี่ยนแล้ว กรุณาโหลดใหม่','Conflict. Reload before editing.'):err.message==='422'?mediaError:t('ตรวจสอบเวลา ลิงก์ และหัวข้อ ข้อความสั้น ปุ่มทั้งสองภาษา พร้อมภาพปกเมื่อเปิดโปร','Check dates, URL, both languages and cover before publishing.');
    status.scrollIntoView();
   }finally{save.disabled=false}
  };
  paint();
 }
 list();
}
