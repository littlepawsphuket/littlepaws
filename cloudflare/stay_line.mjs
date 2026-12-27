// Serialized into the staff page. Only include fields intended for the family.
export function stayLineText(stay,en=false){
  const p=stay.pricing, history=p?.extensions, pass=p?.stay_pass, s=pass?.settlement;
  const pickup=stay.intake?.scheduled_pickup;
  const total=stay.current_total_cents??stay.total_cents,due=stay.due_cents;
  if(!history?.length||stay.status==='cancelled'||stay.cancelled_at||
     ![total,due].every(Number.isSafeInteger))return '';
  const t=(th,english)=>en?english:th;
  const money=c=>(c/100).toLocaleString('en-US',{maximumFractionDigits:2})+t(' บาท',' THB');
  const date=(day,time)=>new Intl.DateTimeFormat(en?'en-GB':'th-TH',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
    .format(new Date(day+'T00:00:00Z'))+(time?' '+time.slice(0,5)+t(' น.',''):'');
  const name=(stay.customer||'').trim();
  const pets=(stay.dogs||[]).map(d=>d.name).filter(Boolean).join(', ');
  const unit=stay.service_type==='monthly'?t('เดือน','months'):stay.service_type==='daycare'?t('วัน','days'):t('คืน','nights');
  const before=history[0].before;
  if(![stay.checkin,pickup?.day||stay.checkout,before?.checkout].every(day=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))))return '';
  const lines=[t('สวัสดี'+(name&&!name.startsWith('คุณ')?'คุณ':'')+name+'ครับ 😊','Hello '+name+' 😊'),
    t('Little Paws ขอแจ้งรายละเอียดการต่อวันพัก','Little Paws stay extension')+(pets?t('ของน้อง',' · ')+pets:''),'',
    t('🏡 วันเข้าพัก ','🏡 Check-in ')+date(stay.checkin,p.checkin_time),
    t('กำหนดรับกลับเดิม ','Original pickup ')+date(before.checkout,before.time),
    t('กำหนดรับกลับล่าสุด ','Updated pickup ')+date(pickup?.day||stay.checkout,pickup?.time||p.checkout_time),
    ];
  if(!pickup||pickup.day===stay.checkout)lines.push(t('รวมระยะเวลาพัก ','Total stay ')+stay.charged_nights+' '+unit);
  if(pass&&Number.isInteger(pass.credit_units))lines.push('',t('🎫 ใช้ Stay Pass รวม ','🎫 Stay Pass used ')+pass.credit_units/4+t(' วัน',' days'));
  const extras=(stay.extra_charges||[]).filter(x=>!x.voided_at).reduce((n,x)=>n+x.amount_cents,0);
  const boarding=total-extras;
  lines.push('',t('💰 สรุปค่าใช้จ่าย','💰 Charges'));
  const rows=s?.rows||[];
  let detailed=false;
  if(rows.length&&s.cash_cents===boarding&&rows.every(r=>[r.base_cash_cents,r.late_cash_cents,r.base_cash_units,r.late_cash_units].every(Number.isInteger))&&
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
  }else if(!pickup&&Number.isInteger(p.fee_cents)&&p.fee_cents>0&&p.fee_cents<=boarding&&!pass&&!p.rewards_redemption){
    detailed=true;
    lines.push(t('ค่าพักหลังส่วนลด ','Stay after discounts ')+money(boarding-p.fee_cents),t('ค่ารับกลับล่าช้า ','Late pickup ')+money(p.fee_cents));
  }
  const credits=(p.extension_credits||[]).reduce((n,e)=>n+e.covered_cents,0);
  const added=history.reduce((n,e)=>n+e.added_cents,0)-credits;
  if(added>=0&&before.total_cents+added===boarding){
    if(!detailed||before.total_cents>0){
      lines.push('',t('ค่าพักก่อนต่อเวลา ','Before extension ')+money(before.total_cents),
        t('ค่าต่อพักสุทธิ (รวมในยอดแล้ว) ','Net extension (included) ')+money(added));
    }else lines.push(t('รวมค่าต่อพัก ','Extension subtotal ')+money(added));
  }else if(!detailed){
    lines.push(t('ค่าพักตามนัดล่าสุด ','Updated stay charge ')+money(boarding));
  }
  if(extras>0)lines.push(t('ค่าบริการอื่น ๆ ','Other services ')+money(extras));
  if(extras||before.total_cents||total!==added)lines.push('',t('ยอดรวมทั้งหมด ','Total ')+money(total));
  const paid=stay.paid_cents??(stay.payments||[]).reduce((n,x)=>n+x.amount_cents,0);
  if(paid>0)lines.push(t('ชำระแล้ว ','Paid ')+money(paid));
  lines.push(due>0?t('ยอดคงเหลือที่ต้องชำระ ','Balance due ')+money(due):t('ไม่มียอดค้างชำระ','No outstanding balance'),
    '',t('ขอบคุณที่ไว้วางใจให้เราดูแลน้องนะครับ 🤎','Thank you for trusting us with your pets 🤎'),'Little Paws, Big Love. 🐾');
  return lines.join('\n');
}

export function linePreview(node,text,en){
  const panel=node('details');
  const label=en?'Stay extension summary for LINE':'สรุปการต่อพักสำหรับส่ง LINE';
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
