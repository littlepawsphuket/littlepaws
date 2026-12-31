export function passExtensionUi({root,node,api,money,en,writes,stay,applyToBalance=false,onEarlier,onSaved,onBack}){
 const t=(th,eng)=>en?eng:th,days=value=>(value/4).toLocaleString(en?'en-GB':'th-TH',{maximumFractionDigits:2});
 const existing=!!stay.pricing?.stay_pass;
 const form=Object.assign(node('form'),{className:'stay-extension-form sp-extension'});
 const fields=Object.assign(node('section'),{className:'extension-fields'});
 const wide=tag=>Object.assign(node(tag),{className:'extension-wide'});
 const button=(th,eng)=>Object.assign(node('button',t(th,eng)),{type:'button'});
 const result=wide('section'),status=node('p'),cards=wide('section');
 status.setAttribute('role','status');result.setAttribute('aria-live','polite');
 form.append(node('h3',applyToBalance?t('ใช้พาสกับยอดค้าง','Apply pass to balance'):existing&&onEarlier?t('ปรับวันและเวลารับกลับ · Stay Pass','Change pickup · Stay Pass'):t('ต่อวันเข้าพัก · Stay Pass','Extend stay · Stay Pass')),
  node('p',applyToBalance?t('ใช้โควตาแทนค่าพักส่วนที่ต่อเพิ่มและยังค้างชำระเท่านั้น วันรับกลับและยอดที่รับเงินแล้วจะคงเดิม','Use credits only for unpaid extension time. Pickup and past payments stay unchanged.'):existing&&onEarlier?t('เลือกเวลาที่เร็วขึ้นหรือช้าลง แล้วตรวจยอดก่อนยืนยัน ใช้บัตรเพิ่มเฉพาะกรณีต่อเวลา','Choose an earlier or later pickup and review before saving. Extra passes only apply to extensions.'):t('คงยอดเดิม ใช้โควตาที่เลือกเฉพาะช่วงที่ต่อเพิ่ม ส่วนเกินคิดตามราคาของน้องแต่ละตัวและหักส่วนลด VIP ตามสิทธิ์','Keep the original total. Selected credits cover only the extension. VIP discounts apply to eligible cash charges.')));
 function field(label,props,tag='input'){
  const wrap=node('label',label),element=Object.assign(node(tag),props);
  wrap.append(element);fields.append(wrap);return element;
 }
 const date=field(t('วันรับกลับใหม่','New pickup date'),{type:'date',required:true,min:existing&&onEarlier&&!applyToBalance?stay.checkin:stay.checkout,value:stay.checkout});
 const time=field(t('เวลารับกลับใหม่','New pickup time'),{type:'time',required:true,value:stay.pricing?.checkout_time||stay.intake?.pickup_time||''});
 cards.classList.add('sp-pass-choices');
 if(applyToBalance){
  for(const el of [date,time]){el.disabled=el.parentElement.hidden=true;el.required=false;}
  const pickup=wide('p');pickup.textContent=t('กำหนดรับกลับ ','Pickup ')+date.value+' · '+time.value;
  fields.append(pickup);
 }
 const calc=button('ตรวจยอด','Review charges'),save=button('บันทึกวันรับกลับใหม่','Save new pickup'),back=button('กลับ','Back');
 calc.className='extension-wide';save.type='submit';save.disabled=true;back.onclick=onBack;
 fields.append(cards,calc,result);

 const payment=wide('section'),modes=node('div'),summary=node('p');
 modes.className='sp-payment-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label',t('การชำระเงิน','Payment'));
 const later=button('ค้างชำระไว้ก่อน','Pay later'),now=button('รับชำระตอนนี้','Pay now');
 modes.append(later,now);payment.append(modes);fields.append(payment);
 const amount=field(t('รับชำระครั้งนี้ (บาท)','Payment now (THB)'),{type:'number',min:.01,step:.01,inputMode:'decimal'});
 amount.parentElement.className='extension-wide';
 const day=field(t('วันที่ชำระ','Payment date'),{type:'date'}),clock=field(t('เวลาชำระ','Payment time'),{type:'time'});
 summary.className='extension-wide sp-amount-summary';summary.setAttribute('aria-live','polite');fields.append(summary);
 const reason=field(applyToBalance?t('เหตุผล','Reason'):t('เหตุผลที่ปรับวันหรือเวลา','Reason for change'),{required:true,maxLength:500,rows:2},'textarea');
 reason.parentElement.className='extension-wide';
 if(applyToBalance)reason.value=t('ใช้พาสแทนค่าพักส่วนที่ต่อเพิ่ม','Apply pass to unpaid extension');
 const actions=Object.assign(node('div'),{className:'record-actions extension-wide'});
 actions.append(save,back);form.append(fields,actions,status);root.replaceChildren(form);
 const messages={
  no_extension_balance:t('ไม่มียอดค้างค่าพักส่วนต่อที่ใช้พาสได้ หรือยอดคงเหลือน้อยกว่า 0.25 วัน','No eligible unpaid extension remains, or the balance is less than a quarter day.'),
  invalid_pass_selection:t('เลือกบัตร 1–10 ใบ และระบุจำนวนวันเพิ่มทีละ 0.25 วัน','Choose 1–10 cards and use increments of 0.25 day.'),insufficient_credits:t('โควตาบัตรไม่พอ กรุณาปรับจำนวนวันหรือเลือกบัตรเพิ่ม','Insufficient card credits. Adjust days or select another card.'),no_credit_coverage:t('บัตรไม่ครอบคลุมช่วงนี้ ยกเลิกการเลือกบัตรเพื่อคิดรายวัน หรือเลือกบัตรอื่น','Unselect the card for daily rates or choose another card.'),ineligible_pet:t('บัตรต้องเป็นของครอบครัวนี้ และตรงกับน้องที่เข้าพัก','Cards must belong to this family and cover the staying dogs.'),invalid_extension:t('เลือกวันและเวลาที่ช้ากว่ากำหนดเดิม','Choose a later pickup than the existing agreement.'),capacity_review_required:t('กรุณาตรวจวันหยุด การจองซ้อน หรือที่ว่างในปฏิทินก่อน','Review shop holidays, overlapping bookings and capacity first.'),extension_expiry_review_required:t('ช่วงที่ขยายเกินอายุ Stay Pass ต้องจัดการวันหมดอายุก่อน','The new pickup exceeds Pass validity. Review expiry first.'),pass_not_active:t('Stay Pass นี้ยังใช้ต่อวันพักไม่ได้ กรุณาตรวจสถานะ','Review the Pass status before extending.'),extension_confirmation_required:t('ข้อมูลเปลี่ยนแล้ว กรุณาคำนวณใหม่','Data changed. Calculate again.'),payment_exceeds:t('เงินรับมากกว่ายอดค้าง','Payment exceeds the balance.'),forbidden:t('กรุณาใช้บัญชีแอดมินที่มีสิทธิ์','An authorized administrator is required.')};
 let choices=[],quote=null,reviewedInput=null,serial=0,allocation,pending=null,collect=false,loading=false;
 const paymentFields=[amount,day,clock];
 const centsNow=()=>collect?Math.round(Number(amount.value)*100):0;
 function showBalance(){
  const balance=(quote?.due_cents||0)-centsNow();
  summary.textContent=balance<0?messages.payment_exceeds:
   t('ยอดค้างหลังบันทึก ','Outstanding after saving ')+money(balance);
 }
 function setPayment(receive){
  payment.hidden=summary.hidden=applyToBalance||!(quote?.due_cents>0);
  collect=receive&&!payment.hidden;
  later.setAttribute('aria-pressed',String(!collect));now.setAttribute('aria-pressed',String(collect));
  for(const el of paymentFields){
   el.parentElement.hidden=el.disabled=!collect;
   el.required=collect;
  }
  if(collect){
   const local=new Date(Date.now()+7*3600000).toISOString();
   amount.max=amount.value=(quote.due_cents/100).toFixed(2);
   day.value=local.slice(0,10);clock.value=local.slice(11,16);
  }else amount.value='';
  save.textContent=applyToBalance?t('ยืนยันใช้พาส','Confirm pass use'):payment.hidden?t('บันทึกวันรับกลับใหม่','Save new pickup'):
   collect?t('บันทึกและรับชำระ','Save and take payment'):t('บันทึกและตั้งยอดค้าง','Save as outstanding');
  showBalance();
 }
 later.onclick=()=>setPayment(false);now.onclick=()=>{if(!collect)setPayment(true);};
 amount.oninput=showBalance;
 function invalidate(){
  serial++;quote=null;reviewedInput=null;allocation=undefined;save.disabled=true;
  status.textContent='';result.replaceChildren();setPayment(false);
 }
 function selectedCards(){
  return choices.filter(v=>v.check.checked&&(v.cap.value===''||Number(v.cap.value)!==0)).map(({p,cap})=>({passId:p.id,...(cap.value!==''?{units:Number(cap.value)*4}:{})}));
 }
 const hint=node('p');
 function updateHint(){
  const daily=existing&&!selectedCards().length;
  if(applyToBalance){
   hint.textContent=daily?t('เลือกบัตรที่ต้องการใช้ หรือซื้อบัตรแล้วโหลดรายการใหม่','Select a pass or buy one and refresh the list.'):t('ตรวจจำนวนวันที่จะหักและยอดค้างก่อนยืนยัน','Review the days to be deducted and the remaining balance before confirming.');
   return;
  }
  hint.textContent=daily?t('คิดรายวันและหักส่วนลด VIP ตามสิทธิ์ บันทึกยอดค้างได้โดยไม่ต้องซื้อบัตรเพิ่ม','Daily rates include eligible VIP discounts. You can pay later without buying another pass.'):
   t('ใช้โควตาตามลำดับบัตรที่เลือก','Credits are used in the order shown.');
 }
 function addCard(p){
  const check=Object.assign(node('input'),{type:'checkbox',checked:true});
  const cap=Object.assign(node('input'),{type:'number',min:0,max:p.available_units/4,step:.25,placeholder:t('อัตโนมัติ','Automatic')});
  const label=node('label',p.pass_number+' · '+days(p.available_units)+t(' วันว่าง',' days available'));
  const limit=node('label',t('ใช้ไม่เกิน (วัน)','Maximum days to use')),card=node('article');
  card.className='card';label.className='sp-pass-choice';label.prepend(check);
  card.title=t('ใช้ได้ถึง ','Valid through ')+new Date(Date.parse(p.expires_at)-1).toLocaleDateString(en?'en-GB':'th-TH',{timeZone:'Asia/Bangkok'});
  limit.append(cap);card.append(label,limit);cards.append(card);choices.push({p,check,cap});
  check.oninput=cap.oninput=()=>{cap.disabled=limit.hidden=!check.checked;invalidate();updateHint();};
 }
 async function loadCards(){
  invalidate();choices=[];calc.disabled=loading=true;
  cards.replaceChildren(node('p',t('กำลังตรวจโควตา…','Checking credits…')));
  const refresh=button('โหลดบัตรล่าสุด','Refresh cards');refresh.className='secondary';refresh.onclick=loadCards;
  try{
   const data=await api('/customer-booking-options?customer='+stay.customer_id);
   const dogs=(stay.dogs||[]).map(d=>d.id??d.dog_id);
   const matches=data.passes.filter(p=>p.available_units>0&&dogs.length&&dogs.every(id=>p.dog_ids.includes(id)));
   cards.replaceChildren(node('h4',matches.length?t('เลือกบัตรที่ใช้','Select passes'):t('ไม่มีโควตาที่ใช้ได้','No credits available')));
   for(const p of matches)addCard(p);
   if(existing||matches.length){updateHint();cards.append(hint);}
   else cards.append(node('p',t('หากต้องการคิดรายวัน ให้ย้อนกลับแล้วเลือก “ต่อวันเข้าพัก”','For daily rates, go back and choose Extend stay.')));
   const options=node('details'),buy=node('a',t('ซื้อบัตรเพิ่ม ↗','Buy another pass ↗'));
   options.open=applyToBalance&&!matches.length;options.className='extension-wide';buy.href='/stay-pass?workspace=sales&customer='+stay.customer_id+'&lang='+(en?'en':'th');
   buy.target='_blank';buy.rel='noopener';
   options.append(node('summary',t('ซื้อหรือโหลดบัตรเพิ่ม','Buy or refresh passes')),buy,refresh);cards.append(options);
   calc.disabled=(applyToBalance||!existing)&&!choices.length;
  }catch(e){cards.replaceChildren(node('p',t('ตรวจโควตาไม่สำเร็จ กรุณาลองใหม่','Could not check credits. Please retry.')),refresh);}
  finally{loading=false;}
 }
 date.oninput=time.oninput=invalidate;
 function displayQuote(q){
  const s=q.review.settlement,metrics=Object.assign(node('dl'),{className:'record-facts sp-pass-metrics'});
  const metric=(label,value)=>metrics.append(node('dt',label),node('dd',value));
  const charge=cents=>cents===null?'—':money(cents);
  result.replaceChildren(metrics);
  metric(t('ค่าพักเดิม','Previous stay total'),money(q.old_total_cents));
  metric(t('ใช้โควตาเพิ่ม','Extra credits'),days(s.extra_covered_units)+t(' วัน',' days'));
  if(s.extra_covered_units)metric(t('โควตาที่จองได้หลังต่อ','Available after extension'),days(s.available_after_units)+t(' วัน',' days'));
  if(applyToBalance){
   metric(t('ยอดค้างเดิม','Prior balance'),money(q.due_cents+q.covered_cents));
   metric(t('หักด้วยพาส','Covered by pass'),money(q.covered_cents));
  }else{
   if(s.added_vip_discount_cents>0){
    metric(t('ค่าพักเพิ่มก่อนลด','Before VIP discount'),money(q.added_cents+s.added_vip_discount_cents));
    metric(t('ส่วนลด Paws VIP','Paws VIP discount'),'−'+money(s.added_vip_discount_cents));
   }
   metric(t('ค่าพักเพิ่ม','Additional charge'),charge(q.added_cents));
  }
  metric(t('ค่าพักรวม','New stay total'),charge(q.total_cents));
  if(s.extra_cents)metric(t('ค่าใช้จ่ายอื่น','Other charges'),money(s.extra_cents));
  metric(t('ชำระแล้ว','Received'),money(q.paid_cents));
  metric(t('ค้างชำระรวม','Total outstanding'),charge(q.due_cents));
  for(const p of q.review.pass_sources||[]){
   const units=s.extra_lines.filter(l=>l.passId===p.id).reduce((n,l)=>n+l.units,0);
   if(units)result.append(node('p',p.pass_number+' · '+t('ใช้เพิ่ม ','Additional ')+days(units)+t(' วัน',' days')));
  }
  for(const row of s.rows){
   const previous=q.review.agreement_snapshot.settlement.rows.find(d=>d.dog_id===row.dog_id);
   if(row.cash_cents===null)continue;
   if(applyToBalance){
    if(row.extra_covered_units)result.append(node('p',row.name+' · '+days(row.extra_covered_units)+t(' วัน · ',' days · ')+money(previous.cash_cents-row.cash_cents)));
    continue;
   }
   const units=row.after_units-row.before_units-row.extra_covered_units;
   if(units>0&&row.vip_cash)result.append(node("p",row.name+" · "+days(units)+t(" วัน หลังลด VIP "," days after VIP ")+money(row.cash_cents-previous.cash_cents)));
   else if(units>0)result.append(node('p',row.name+' · '+days(units)+t(' วัน × ',' days × ')+money(row.regular_rate_cents)+' = '+money(row.cash_cents-previous.cash_cents)));
   else if(s.rows.length>1)result.append(node('p',row.name+' · '+t('ใช้โควตาเพิ่ม ','Extra credits ')+days(row.extra_covered_units)+t(' วัน',' days')));
  }
   if(s.blockers.includes('per_pet_credit_allocation_required')){result.append(node('p',t('ราคาของน้องแต่ละตัวต่างกัน เลือกโควตาเพิ่มให้ครบตามยอดที่ใช้ได้ก่อน','Dog rates differ. Allocate the available additional credits before confirming.')));const inputs=s.rows.map(row=>{const wrap=node('label',row.name),value=Object.assign(node('input'),{type:'number',min:0,max:(row.after_units-row.before_units)/4,step:.25,value:0});wrap.append(value);result.append(wrap);return {dog_id:row.dog_id,value};});const choose=Object.assign(node('button',t('ใช้การจัดสรรนี้และตรวจยอดใหม่','Apply allocation and review again')),{type:'button'});choose.onclick=()=>{allocation=inputs.map(i=>({dog_id:i.dog_id,credit_units:Number(i.value.value)*4}));calc.click();};result.append(choose);}
  if(q.warnings.length)result.append(node('p',messages.capacity_review_required));
  if(!s.blockers.length&&!q.warnings.length){save.disabled=!writes;setPayment(false);}
 }
 calc.onclick=async()=>{
  if(loading||pending)return;
  const extra=allocation;
  invalidate();
  if(existing&&onEarlier&&!applyToBalance&&date.reportValidity()&&time.reportValidity()){
   const original=stay.pricing?.checkout_time||stay.intake?.pickup_time;
   const chosen=date.value+'T'+time.value.slice(0,5);
   const planned=stay.checkout+'T'+(original||'').slice(0,5);
   if(chosen<planned)return onEarlier({checkout:date.value,checkoutTime:time.value.slice(0,5),reason:reason.value});
   if(chosen===planned){status.textContent=t('กรุณาเลือกวันหรือเวลาที่ต่างจากนัดเดิม','Choose a different pickup date or time.');return;}
  }
  if(![date,time,...choices.map(v=>v.cap)].every(el=>el.reportValidity()))return;
  // An omitted selection would automatically use the linked pass again.
  const input={stayId:stay.id,checkout:date.value,checkoutTime:time.value,passSelections:selectedCards()};
  if(applyToBalance)input.applyToBalance=true;
  if(!input.passSelections.length&&(applyToBalance||!existing)){status.textContent=t('เลือก Stay Pass อย่างน้อยหนึ่งใบ','Select at least one Stay Pass.');return;}
  if(extra!==undefined)input.extraAllocations=extra;
  const seq=serial;calc.disabled=true;
  result.replaceChildren(node('p',t('กำลังคำนวณ…','Calculating…')));
  try{
   const q=await api('/extension-quote',input);
   if(seq!==serial||!form.isConnected)return;
   quote=q;reviewedInput=input;displayQuote(q);
  }catch(error){
   if(seq===serial)result.replaceChildren(node('p',messages[error.code]||error.message));
  }finally{if(!loading)calc.disabled=false;}
 };
 let locked=[];
 form.onsubmit=async event=>{
  event.preventDefault();
  if(save.disabled||!quote)return;
  if(!pending){
   const cents=centsNow();
   if(collect&&(!/^\d+(?:\.\d{1,2})?$/.test(amount.value)||!Number.isSafeInteger(cents)||cents<=0||cents>quote.due_cents)){
    status.textContent=messages.payment_exceeds;return;
   }
   if(!reason.value.trim()){reason.focus();return;}
   const confirmText=applyToBalance?
    t('ยืนยันใช้พาส ','Confirm use of ')+days(quote.review.settlement.extra_covered_units)+t(' วัน แทนค่าพัก ',' days to cover ')+money(quote.covered_cents)+
    '\n'+t('ค้างชำระหลังบันทึก ','Outstanding after saving ')+money(quote.due_cents):
    t('ยืนยันเลื่อนวันรับกลับเป็น ','Confirm new pickup ')+reviewedInput.checkout+' '+reviewedInput.checkoutTime+
    '\n'+t('รับชำระครั้งนี้ ','Payment now ')+money(cents)+'\n'+t('ค้างชำระหลังบันทึก ','Outstanding after saving ')+money(quote.due_cents-cents);
   if(!window.confirm(confirmText))return;
   pending={...reviewedInput,key:crypto.randomUUID().replaceAll('-',''),quoteHash:quote.quote_hash,reason:reason.value.trim(),
    payment:collect?{amountCents:cents,paymentDate:day.value,receivedTime:clock.value}:null};
   locked=[...form.querySelectorAll('input:enabled,textarea:enabled,button:enabled')];
  }
  locked.forEach(el=>el.disabled=true);status.textContent=t('กำลังบันทึก…','Saving…');
  try{
   const saved=await api('/extension-confirm',pending);
   if(saved.status!=='saved')throw Object.assign(Error(messages.extension_confirmation_required),{httpStatus:409});
   await onSaved(saved);
  }catch(error){
   if(error.httpStatus){
    pending=null;locked.forEach(el=>el.disabled=false);invalidate();status.textContent=messages[error.code]||error.message;
   }else{
    save.disabled=false;save.textContent=t('ตรวจผลและลองอีกครั้ง','Check result and retry');
    status.textContent=t('ยังยืนยันผลไม่ได้ ลองคำขอเดิมซ้ำได้โดยไม่หักโควตาหรือรับเงินซ้ำ','Result uncertain. Retry the same request without duplicate credits or payment.');
   }
  }
 };
 loadCards();
}
