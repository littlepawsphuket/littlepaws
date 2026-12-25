export function cancellationButton({booking,node,money,root,back,saved}) {
  const t=(th,en)=>document.documentElement.lang==='en'?en:th;
  const title=t('ยกเลิกการจอง','Cancel booking');
  const open=node('button',title);
  open.type='button';
  open.className='delete-deposit';
  open.onclick=()=>{
    const paid=booking.paid_cents;
    const form=node('form');
    form.style.cssText='display:grid;gap:14px;text-align:left';
    form.append(node('h2',title+' · '+(booking.booking_number||booking.id)),
      node('strong',booking.customer+' · '+t('รับมัดจำแล้ว ','Deposit paid ')+money(paid)),
      node('p',t('เมื่อยกเลิกจะปล่อยวันจองและไม่เรียกเก็บยอดที่เหลือ','Cancellation releases the dates and clears the unpaid balance.')));
    const options=[
      ['keep',paid?t('ไม่คืนมัดจำ','Keep deposit'):t('ยกเลิกโดยไม่มีมัดจำ','Cancel without a deposit')],
      ['refund',t('บันทึกคืนมัดจำเต็มจำนวนหรือบางส่วน','Record a full or partial refund')],
      ['credit',t('เก็บมัดจำทั้งหมดเป็นเครดิตใช้ครั้งถัดไป','Save the full deposit as customer credit')]
    ];
    const refund=node('input');
    Object.assign(refund,{type:'number',min:'0.01',step:'0.01',max:String(paid/100),value:String(paid/100),required:true,disabled:true});
    const field=node('label',t('ยอดที่โอนคืนแล้ว (บาท) · ระบบไม่โอนเงินให้','Already transferred back (THB) · No automatic transfer'));
    field.append(refund);
    field.hidden=true;
    const summary=node('strong');
    let mode='';
    function update(){
      refund.disabled=field.hidden=mode!=='refund';
      field.style.display=field.hidden?'none':'grid';
      const amount=mode==='refund'?Math.round(refund.valueAsNumber*100):0;
      summary.textContent=mode==='credit'?t('เพิ่มเครดิต ','Credit ')+money(paid):
        mode==='refund'&&!refund.validity.valid?t('ตรวจสอบยอดคืนเงิน','Check refund amount'):
        t('คืนเงิน ','Refund ')+money(amount)+t(' · เก็บไว้ ',' · Keep ')+money(paid-amount);
    }
    refund.oninput=update;
    for(const [value,text] of options){
      const label=node('label'), radio=node('input');
      label.style.cssText='display:flex;align-items:center;gap:10px;padding:12px;border:1px solid #d7bea3;border-radius:14px';
      Object.assign(radio,{type:'radio',name:'mode',value,required:true,disabled:!paid&&value!=='keep'});
      radio.style.cssText='width:22px;height:22px;min-height:0;flex:none';
      radio.onchange=()=>{mode=value;update();};
      if(radio.disabled)label.style.opacity='.5';
      label.append(radio,node('span',text));
      form.append(label);
      if(value==='refund'){form.append(field);field.style.display='none';}
    }
    const reason=node('input'), why=node('label',t('เหตุผลที่ยกเลิก','Cancellation reason'));
    Object.assign(reason,{required:true,maxLength:300,pattern:'.*\\S.*'});
    why.append(reason);
    const submit=node('button',t('ยืนยันยกเลิกการจอง','Confirm cancellation'));
    const cancel=node('button',t('กลับไปที่การจอง','Back to booking'));
    cancel.type='button';cancel.onclick=back;
    const error=node('p');
    error.setAttribute('role','alert');
    form.append(why,summary,error,submit,cancel);
    form.onsubmit=async event=>{
      event.preventDefault();
      if(submit.disabled||!mode||!confirm(title+' '+(booking.booking_number||booking.id)+'?\n'+summary.textContent))return;
      const body=JSON.stringify({mode,paid,customer:booking.customer_id,revision:booking.cloud_revision,
        refund:mode==='refund'?Math.round(refund.valueAsNumber*100):0,reason:reason.value.trim()});
      for(const control of form.elements)control.disabled=true;
      try{
        const result=await fetch('/api/bookings/'+booking.id+'/cancel',{method:'POST',headers:{'Content-Type':'application/json'},body});
        if(!result.ok||!(await result.json()).cancelled)throw Error();
      }catch{
        cancel.disabled=false;
        error.textContent=t('ยังยืนยันผลไม่ได้ กรุณากลับไปตรวจสถานะ ยอดมัดจำ และการใช้สิทธิ์ก่อนทำรายการอีกครั้ง','Cannot confirm cancellation. Reopen the booking and check status, deposit and benefits before retrying.');
        return;
      }
      await saved(t('ยกเลิกการจองแล้ว','Booking cancelled'));
    };
    root.replaceChildren(form);
    form.scrollIntoView({block:'start'});
  };
  return open;
}
