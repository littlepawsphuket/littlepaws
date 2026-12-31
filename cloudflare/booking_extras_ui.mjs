export function bookingExtraPanel({node,record,money,reload,en=false,editable=true,stayOnly=false,hideAdd=false}){
 const t=(th,eng)=>en?eng:th,box=node('section');box.className='card booking-extra-panel';box.append(node('h3',t('สรุปค่าใช้จ่าย','Charge breakdown')));
 const active=(record.extra_charges||[]).filter(r=>!r.voided_at),extras=active.reduce((n,r)=>n+r.amount_cents,0);
 const row=(label,value)=>{const line=node('div');line.className='booking-extra-row';line.append(node('span',label),node('strong',money(value)));box.append(line);return line;};
 const vip=(record.pricing?.rewards?.vip_discount_cents||0)+(record.pricing?.stay_pass?.settlement?.vip_discount_cents||0);
 if(Number.isSafeInteger(vip)&&vip>0){
   row(t('ค่ารับฝากรวมรับล่าช้าก่อนหัก VIP','Boarding & late pickup before VIP'),(record.boarding_cents??record.total_cents-extras)+vip);
   row(t('ส่วนลด Paws VIP','Paws VIP discount'),-vip);
 }
 row(t('ค่ารับฝากและค่ารับกลับล่าช้า (หลังส่วนลด)','Boarding & late pickup (after discounts)'),record.boarding_cents??record.total_cents-extras);
 const status=node('p');status.setAttribute('role','status');
 let sending=false;
 function stayEditor(item){
  const status=node('p');status.setAttribute('role','status');
  const label=item?t('แก้ไข','Edit'):t('+ เพิ่มค่าใช้จ่าย','+ Add charge');
  const host=node('div'),toggle=node('button',label);
  toggle.type='button';toggle.setAttribute('aria-expanded','false');
  const form=node('form');form.className='booking-extra-form';form.hidden=true;
  const choices=item?[]:(record.extra_types||[]).filter(x=>x.active);
  const select=node('select');select.required=true;
  if(choices.length)select.append(new Option(t('เลือกรายการ','Choose a charge'),''));
  for(const item of choices)select.append(new Option(item.name,item.id));
  select.append(new Option(t('อื่น ๆ ระบุชื่อเอง','Other · enter a name'),'custom'));
  const name=Object.assign(node('input'),{maxLength:100,required:true});
  const amount=Object.assign(node('input'),{type:'number',min:0.01,max:999999.99,step:'.01',required:true,inputMode:'decimal'});
  const field=(caption,input)=>{const label=node('label',caption);label.append(input);form.append(label);return label;};
  field(t('รายการ','Item'),select).hidden=!choices.length;
  const custom=field(t('ชื่อค่าใช้จ่าย','Charge name'),name);
  field(t('จำนวนเงิน (บาท)','Amount (THB)'),amount);
  const preview=node('p'),save=node('button',item?t('บันทึกการแก้ไข','Save changes'):t('บันทึกค่าใช้จ่าย','Save charge'));
  preview.setAttribute('aria-live','polite');save.type='submit';
  form.append(preview,save);host.append(toggle,form,status);
  const del=node('button',t('ลบ','Delete'));
  del.type='button';
  if(item){
   host.className='stay-correction';
   host.insertBefore(del,form);
   del.onclick=()=>{
    if(!sending&&confirm(t('ลบรายการ ','Delete ')+item.name+' · '+money(item.amount_cents)+'?'))
     submit({action:'void',id:item.id,key:crypto.randomUUID().replaceAll('-',''),revision:record.stay_revision,snapshot:record.stay_extra_snapshot});
   };
  }
  let attempt;
  function update(){
   attempt=null;status.textContent='';
   const cents=Math.round(Number(amount.value)*100);
   const due=record.due_cents??record.balance_cents;
   preview.textContent=(item?t('แก้ไขยอดค้างโดยไม่เปลี่ยนยอดรับชำระ','Payments stay unchanged'):t('เพิ่มในยอดค้าง ยังไม่รับชำระเงิน','Adds to the balance without recording a payment'))+
    (due!=null&&amount.validity.valid?' · '+t('ยอดคงเหลือใหม่ ','New balance ')+money(due+cents-(item?.amount_cents||0)):'');
  }
  select.onchange=()=>{
   custom.hidden=name.disabled=select.value!=='custom';
   const item=choices.find(x=>x.id===select.value);
   amount.value=item?.amount_cents?(item.amount_cents/100).toFixed(2):'';
   update();
  };
  select.onchange();if(item){name.value=item.name;amount.value=(item.amount_cents/100).toFixed(2);update();}amount.oninput=name.oninput=update;
  toggle.onclick=()=>{
   form.hidden=!form.hidden;toggle.setAttribute('aria-expanded',String(!form.hidden));
   toggle.textContent=form.hidden?label:t('ปิดแบบฟอร์ม','Close form');
   if(!form.hidden){form.scrollIntoView({block:'nearest'});(choices.length?select:name).focus();}
  };
  form.onsubmit=async e=>{
   e.preventDefault();if(sending||!form.reportValidity())return;
   if(!name.disabled&&!name.value.trim()){name.focus();return;}
   attempt||={action:item?'edit':'add',id:item?.id,key:crypto.randomUUID().replaceAll('-',''),type_id:name.disabled?select.value:null,
     name:name.disabled?undefined:name.value.trim(),amount_cents:Math.round(Number(amount.value)*100),
     revision:record.stay_revision,snapshot:record.stay_extra_snapshot};
   await submit(attempt);
  };
  async function submit(payload){
   sending=true;del.disabled=save.disabled=toggle.disabled=select.disabled=amount.disabled=name.disabled=true;
   status.textContent=t('กำลังบันทึก…','Saving…');
   try{
    const response=await fetch('/api/stays/'+(record.stay_id||record.id)+'/extras',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const result=await response.json();
    if(!response.ok||result.status!=='saved'){
     status.textContent=result.status==='payment_exceeds'?t('รายการนี้ผูกกับการรับเงินแล้ว หรือยอดใหม่ต่ำกว่าที่รับไว้ กรุณาตรวจสอบการชำระเงิน','Payment linked or total below payments received. Review payments first.'):response.status===409?t('ข้อมูลเปลี่ยนหรือสิ้นสุดการเข้าพักแล้ว กรุณาเปิดรายการล่าสุด','Stay changed or closed. Reopen to review.'):t('บันทึกไม่ได้ กรุณาตรวจรายการและจำนวนเงิน','Check the charge and amount.');
     return;
    }
    await reload(payload.action==='void'?t('ลบรายการแล้ว','Charge removed'):item?t('แก้ไขรายการแล้ว','Charge updated'):t('เพิ่มค่าใช้จ่ายแล้ว','Charge added')+' · '+money(payload.amount_cents));
   }catch{status.textContent=t('ยังยืนยันผลไม่ได้ กรุณาลองบันทึกอีกครั้ง','Unable to confirm. Retry saving.');}
   finally{sending=false;del.disabled=save.disabled=toggle.disabled=select.disabled=amount.disabled=false;name.disabled=select.value!=='custom';}
  };
  return host;
 }
 if(stayOnly)return stayEditor();

 async function send(form){if(sending)return;sending=true;status.textContent=t('กำลังบันทึก…','Saving…');try{const response=await fetch('/api/bookings/'+record.id+'/extras',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...form,revision:record.cloud_revision,snapshot:record.extra_snapshot})});const r=await response.json();if(!response.ok){status.textContent=r.status==='payment_exceeds'?t('ยอดใหม่ต่ำกว่าที่รับชำระแล้ว กรุณาจัดการเงินคืนก่อน','The new total is below payments received. Review the refund first.'):r.status==='conflict'?t('ข้อมูลเปลี่ยนแล้ว กรุณาเปิดรายการล่าสุด','This changed. Reopen the latest booking.'):t('บันทึกไม่ได้ กรุณาตรวจข้อมูลหรือลองใหม่','Unable to save. Check the details or retry.');return;}await reload();}catch{status.textContent=t('ยังยืนยันผลไม่ได้ กรุณาลองบันทึกอีกครั้ง','Unable to confirm. Retry saving.');}finally{sending=false;}}
 const correctable=new Set(editable&&record.can_add_extra?JSON.parse(record.stay_extra_snapshot||'[]').map(x=>x.id):[]);
 const mutable=editable&&!record.stay_id&&record.status==='pending';
 for(const item of active){const line=row(item.name,item.amount_cents);if(mutable){const remove=node('button',t('นำออก','Remove'));remove.type='button';let key;remove.onclick=()=>send({action:'void',id:item.id,key:key||=(crypto.randomUUID().replaceAll('-',''))});line.append(remove);}else if(correctable.has(item.id)){line.append(stayEditor(item));}}
 if(!active.length)box.append(node('p',t('ยังไม่มีค่าใช้จ่ายเพิ่มเติม','No additional charges.')));
 row(t('รวมค่าใช้จ่ายเพิ่มเติม','Additional charges total'),extras);row(record.stay_id||record.status==='checked_in'?t('ยอดรวมการเข้าพัก','Stay total'):t('ยอดรวมการจอง','Booking total'),record.total_cents);
 box.append(node('p',t('ค่าใช้จ่ายเพิ่มเติมไม่เพิ่ม Paws Points แต่ยอดที่รับชำระแล้วนับสะสมเพื่อรับสถานะ VIP','Additional charges do not earn Paws Points. Payments received count toward VIP qualifying spend.')));
 if(mutable){const form=node('form');form.className='booking-extra-form';const select=node('select');select.required=true;select.append(new Option(t('เลือกรายการค่าใช้จ่าย','Choose an additional charge'),''));for(const item of (record.extra_types||[]).filter(r=>r.active))select.append(new Option(item.name,item.id));
 const amount=Object.assign(node('input'),{type:'number',min:0,max:999999.99,step:'.01',required:true,inputMode:'decimal'});for(const [caption,input]of [[t('รายการ','Item'),select],[t('ราคาในการจองนี้ (บาท)','Price for this booking (THB)'),amount]]){const label=node('label',caption);label.append(input);form.append(label);}
 let attempt=null;select.onchange=()=>{const item=record.extra_types.find(r=>r.id===select.value);amount.value=item?(item.amount_cents/100).toFixed(2):'';attempt=null;};amount.oninput=()=>attempt=null;
 const save=node('button',t('เพิ่มรายการค่าใช้จ่าย','Add charge'));save.type='submit';form.append(save);form.onsubmit=async e=>{e.preventDefault();if(!form.reportValidity())return;attempt||={action:'add',type_id:select.value,amount_cents:Math.round(Number(amount.value)*100),key:crypto.randomUUID().replaceAll('-','')};save.disabled=true;try{await send(attempt);}finally{save.disabled=false;}};
 if(!record.extra_types?.some(r=>r.active)){save.disabled=true;box.append(node('p',t('เพิ่มชื่อรายการและราคาเริ่มต้นได้ที่ ตั้งค่าระบบ → ค่าใช้จ่ายเพิ่มเติม','Configure names and default prices in Settings → Additional charges.')));}box.append(form);
 }else if(!hideAdd&&editable&&record.can_add_extra){box.append(stayEditor());}
 if(record.extra_charges?.some(r=>r.voided_at)){const history=node('details');history.append(node('summary',t('รายการที่นำออก','Removed charges')));for(const item of record.extra_charges.filter(r=>r.voided_at))history.append(node('p',item.name+' · '+money(item.amount_cents)));box.append(history);}if(!status.parentNode)box.append(status);return box;
}
export const bookingExtraCss=`.stay-correction{width:100%;min-width:0}.stay-correction>button+button{margin-inline-start:8px}.stay-correction>p:empty{display:none}.booking-extra-panel{min-width:0}.booking-extra-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;padding:12px 0;border-bottom:1px solid var(--lp-border,var(--season-border,#ddceb7))}.booking-extra-row>span{flex:1;min-width:120px;overflow-wrap:anywhere}.booking-extra-row strong{white-space:nowrap}.booking-extra-row button{min-height:44px}.booking-extra-form[hidden],.booking-extra-form label[hidden]{display:none!important}.booking-extra-form p{grid-column:1/-1;margin:0;overflow-wrap:anywhere}.booking-extra-form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;margin-top:20px}.booking-extra-form label{display:grid;min-width:0;gap:6px}.booking-extra-form input,.booking-extra-form select{width:100%;min-width:0;box-sizing:border-box;min-height:44px}.booking-extra-form>button{grid-column:1/-1;min-height:48px}@media(max-width:480px){.booking-extra-form{grid-template-columns:1fr}}`;
