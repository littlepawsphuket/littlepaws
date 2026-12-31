// Serialized into the staff page. Only include fields intended for the family.
export function stayLineText(stay,en=false,booking=false){
  const p=stay.pricing||{}, history=p.extensions||[], pass=p?.stay_pass, s=pass?.settlement;
  const pickup=booking&&stay.scheduled_day?{day:stay.scheduled_day,time:stay.scheduled_time}:stay.intake?.scheduled_pickup;
  const due=booking?stay.balance_cents:stay.due_cents;
  const total=booking&&!stay.pickup_tracked?stay.total_cents:(stay.current_total_cents??stay.total_cents);
  const cancelled=stay.linked_status==='cancelled'||stay.status==='cancelled'||!!stay.cancelled_at;
  const t=(th,english)=>en?english:th;
  const money=c=>(c/100).toLocaleString('en-US',{maximumFractionDigits:2})+t(' บาท',' THB');
  const date=(day,time)=>new Intl.DateTimeFormat(en?'en-GB':'th-TH',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
    .format(new Date(day+'T00:00:00Z'))+(time?' '+time.slice(0,5)+t(' น.',''):'');
  const name=(stay.customer||'').trim();
  const pets=(stay.dogs||[]).map(d=>d.name).filter(Boolean).join(', ');
  const unit=stay.service_type==='monthly'?t('เดือน','months'):stay.service_type==='daycare'?t('วัน','days'):t('คืน','nights');
  const validDay=day=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day));
  const before=history[0]?.before;
  const extended=!cancelled&&validDay(before?.checkout);
  const heading=cancelled?t('Little Paws ขอยืนยันการยกเลิกการเข้าพัก','Little Paws · Stay cancelled'):
    booking?t('Little Paws ขอสรุปข้อมูลการจอง','Little Paws booking summary'):
    extended?t('Little Paws ขอแจ้งรายละเอียดการต่อวันพัก','Little Paws stay extension'):
    t('Little Paws ขอสรุปข้อมูลการเข้าพัก','Little Paws stay summary');
  const lines=[t('สวัสดี'+(name&&!name.startsWith('คุณ')?'คุณ':'')+name+'ครับ 😊','Hello '+name+' 😊'),
    heading+(pets?' · '+pets:''),''];
  if(booking&&stay.booking_number)lines.push(t('เลขที่การจอง ','Booking reference ')+stay.booking_number);
  const service={overnight:t('ฝากค้างคืน','Overnight'),daycare:t('ฝากระหว่างวัน','Day care'),monthly:t('ฝากรายเดือน','Monthly stay')}[stay.service_type];
  if(service)lines.push(t('บริการ ','Service ')+service);
  if(validDay(stay.checkin))lines.push(t('🏡 วันเข้าพัก ','🏡 Check-in ')+date(stay.checkin,p.checkin_time||stay.intake?.arrival_time));
  if(extended)lines.push(t('กำหนดรับกลับเดิม ','Original pickup ')+date(before.checkout,before.time));
  const end=pickup?.day||stay.checkout;
  if(validDay(end))lines.push((extended?t('กำหนดรับกลับล่าสุด ','Updated pickup '):t('กำหนดรับกลับ ','Pickup '))+date(end,pickup?.time||p.checkout_time||stay.intake?.pickup_time));
  const signOff=['',t('ขอบคุณที่ไว้วางใจให้เราดูแลน้องนะครับ 🤎','Thank you for trusting us with your pets 🤎'),'Little Paws, Big Love. 🐾'];
  if(cancelled)return [...lines,'','Little Paws, Big Love. 🐾'].join('\n');
  if(stay.charged_nights>0&&end===stay.checkout)lines.push(t('รวมระยะเวลาพัก ','Total stay ')+stay.charged_nights+' '+unit);
  const creditsUsed=pass?.credit_units??stay.stay_pass?.credit_units;
  const pending=booking&&!stay.stay_id;
  if(Number.isInteger(creditsUsed))lines.push('',(pending?t('🎫 กันสิทธิ์ Stay Pass ','🎫 Stay Pass reserved '):t('🎫 ใช้ Stay Pass รวม ','🎫 Stay Pass used '))+creditsUsed/4+t(' วัน',' days'));
  if(booking&&!Number.isSafeInteger(due)){
    lines.push('',t('รอยืนยันราคาค่าบริการ','Price pending confirmation'));
    if(stay.paid_cents>0)lines.push(t('รับชำระแล้ว ','Paid ')+money(stay.paid_cents));
    return [...lines,...signOff].join('\n');
  }
  if(!Number.isSafeInteger(total))return [...lines,...signOff].join('\n');
  const extras=(stay.extra_charges||[]).filter(x=>!x.voided_at).reduce((n,x)=>n+x.amount_cents,0);
  const boarding=total-extras;
  lines.push('',t('💰 สรุปค่าใช้จ่าย','💰 Charges'));
  const rows=s?.rows||[];
  let detailed=false;
  const vip=(p.rewards?.vip_discount_cents||0)+(pass?.settlement?.vip_discount_cents||0),base=p.base_cents,fee=p.fee_cents??0;
  if(Number.isSafeInteger(vip)&&vip>0){
    if(!pass&&!pickup&&!history.length&&Number.isSafeInteger(base)&&base>=vip&&base+fee-vip===boarding){
      detailed=true;
      const rate=vip*100/base;
      lines.push(t('ค่าฝากก่อนส่วนลด ','Boarding before discount ')+money(base),
        t('ส่วนลด Paws VIP','Paws VIP discount')+(Number.isInteger(rate)?' ('+rate+'%)':'')+' −'+money(vip),
        t('ค่าฝากหลังส่วนลด ','Boarding after discount ')+money(base-vip));
      if(fee)lines.push(t('ค่ารับกลับล่าช้า ','Late pickup ')+money(fee));
    }else if(s?.vip_discount_cents>0){
      lines.push(t('ส่วนเกินรวมค่ารับช้าก่อนลด VIP ','Cash charges including late pickup before VIP ')+money(boarding+vip),
        t('ส่วนลด Paws VIP ','Paws VIP discount ')+'−'+money(vip),t('ส่วนเกินสุทธิหลังลด ','Net cash after VIP ')+money(boarding));
    }else lines.push(t('ส่วนลด Paws VIP ที่หักแล้ว ','Paws VIP discount already applied ')+money(vip));
  }
  if(!detailed&&rows.length&&s.cash_cents===boarding&&rows.every(r=>[r.base_cash_cents,r.late_cash_cents,r.base_cash_units,r.late_cash_units].every(Number.isInteger))&&
     rows.reduce((n,r)=>n+r.base_cash_cents+r.late_cash_cents,0)===boarding){
    detailed=true;
    for(const r of rows){
      const prefix=rows.length>1?r.name+' · ':'';
      if(r.base_cash_cents){
        const qty=r.base_cash_units/4;
        const rate=qty*r.regular_rate_cents===r.base_cash_cents?' × '+money(r.regular_rate_cents):'';
        lines.push(prefix+t('ค่าพักส่วนเกินสิทธิ์ ','Stay beyond pass ')+qty+' '+unit+rate+' = '+money(r.base_cash_cents));
      }
      if(r.late_cash_cents)lines.push(prefix+t('ค่ารับกลับล่าช้า ','Late pickup ')+r.late_cash_units/4+t(' วัน = ',' days = ')+money(r.late_cash_cents));
    }
  }else if(!detailed&&!pickup&&Number.isInteger(p.fee_cents)&&p.fee_cents>0&&p.fee_cents<=boarding&&!pass&&!p.rewards_redemption){
    detailed=true;
    lines.push(t('ค่าพักหลังส่วนลด ','Stay after discounts ')+money(boarding-p.fee_cents),t('ค่ารับกลับล่าช้า ','Late pickup ')+money(p.fee_cents));
  }
  const extensionVip=history.reduce((n,e)=>n+(e.vip_discount_cents||0),0);
  if(extensionVip>0&&extensionVip<vip)lines.push(t('ในจำนวนนี้เป็นส่วนลดวันพักเพิ่ม ','Of which the extension discount is ')+money(extensionVip));
  const credits=(p.extension_credits||[]).reduce((n,e)=>n+e.covered_cents,0);
  const added=history.reduce((n,e)=>n+e.added_cents,0)-credits;
  if(extended&&added>=0&&before.total_cents+added===boarding){
    if(!detailed||before.total_cents>0){
      lines.push('',t('ค่าพักก่อนต่อเวลา ','Before extension ')+money(before.total_cents),
        t('ค่าต่อพักสุทธิ (รวมในยอดแล้ว) ','Net extension (included) ')+money(added));
    }else lines.push(t('รวมค่าต่อพัก ','Extension subtotal ')+money(added));
  }else if(!detailed&&(extras>0||extended)){
    lines.push(t('ค่าพักตามนัดล่าสุด ','Updated stay charge ')+money(boarding));
  }
  if(extras>0)lines.push(t('ค่าบริการอื่น ๆ ','Other services ')+money(extras));
  if(!extended||extras||before.total_cents||total!==added)lines.push('',t('ยอดรวมทั้งหมด ','Total ')+money(total));
  const paid=stay.paid_cents??(stay.payments||[]).reduce((n,x)=>n+x.amount_cents,0);
  const deposit=pending&&!stay.payments?.some(x=>x.payment_method==='advance');
  if(paid>0||pending)lines.push((deposit?t('รับมัดจำแล้ว ','Deposit received '):t('ชำระแล้ว ','Paid '))+money(paid));
  if(Number.isSafeInteger(due))lines.push(due>0?t('ยอดคงเหลือที่ต้องชำระ ','Balance due ')+money(due):t('ไม่มียอดค้างชำระ','No outstanding balance'));
  lines.push(...signOff);
  return lines.join('\n');
}

export function linePreview(node,text,en,booking=false){
  const panel=node('details');
  const label=booking?(en?'Booking summary for LINE':'สรุปการจองสำหรับส่ง LINE'):en?'Stay summary for LINE':'สรุปการเข้าพักสำหรับส่ง LINE';
  const toggle=node('summary',label);
  toggle.style.cssText='cursor:pointer;padding:12px 14px;border-radius:14px;background:#305d49;color:white;font-weight:600';
  const preview=node('textarea');
  preview.readOnly=true;
  preview.setAttribute('aria-label',label);
  preview.rows=12;
  preview.value=text;
  preview.style.cssText='display:block;width:100%;box-sizing:border-box;margin:10px 0;line-height:1.55;font-size:16px;height:36vh';
  const copy=node('button',en?'Copy message':'คัดลอกข้อความ');
  copy.type='button';
  const status=node('p');
  status.setAttribute('role','status');
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(text);
      status.textContent=en?'Copied. Paste into LINE.':'คัดลอกแล้ว วางใน LINE ได้เลยครับ';
    }catch{
      preview.focus();preview.select();preview.setSelectionRange(0,text.length);
      status.textContent=en?'Select Copy, then paste into LINE.':'กรุณาเลือก “คัดลอก” จากข้อความที่เลือกไว้ แล้ววางใน LINE';
    }
  };
  panel.append(toggle,preview,copy,status);
  return panel;
}
