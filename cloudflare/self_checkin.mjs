// Runs inside the staff page. Only explicitly selected controls enter the
// supervised handoff dialog. Payment and final submission stay with staff.
export function selfCheckin({signal,items,packed,terms,acceptLabel,accept,signature,strokes,clearSignature,
  prepare,pets:readPets,ready,snapshot,submit,footer,payments,amount,review,resetWarning,now,formatDate,money,status}){
  const en=document.documentElement.lang==='en',t=(th,english)=>en?english:th;
  const make=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
  const button=(label,action,cls='')=>Object.assign(make('button',label,cls),{type:'button',onclick:action});
  items.addEventListener('input',()=>{accept.checked=false;clearSignature();});
  const panel=make('section','','lp-handoff');
  const hint=make('p'),summary=make('p');
  const start=button(t('เริ่มเช็กอินให้ลูกค้า','Start guest check-in'),open);
  const finish=make('section','','lp-staff-review'),inventory=make('div');
  const choices=make('div','','lp-payment-choices');
  const full=button('',()=>choose('full'),'lp-full');
  const partial=button(t('รับชำระบางส่วน','Record partial payment'),()=>choose('partial'),'lp-partial');
  const unpaid=button(t('เช็กอินและตั้งยอดค้างชำระ','Check in with balance due'),()=>choose('unpaid'),'secondary');
  const change=button(t('เปลี่ยนวิธีรับชำระ','Change payment choice'),()=>choose(null),'secondary');
  const fields=Array.from(payments.querySelectorAll('input'));
  choices.append(make('p',t('ตรวจสอบเงินเข้าก่อนกดรับชำระ การสแกน QR ไม่ได้ยืนยันยอดโอน','Verify the funds before recording payment. Scanning the QR does not confirm receipt.')),full,partial,unpaid);
  panel.append(make('h4',t('เตรียมส่ง iPad ให้ผู้ปกครอง','Prepare the iPad for the guardian')),hint,start);
  finish.append(summary,choices,payments,change,review,inventory);
  footer.before(panel,finish);
  let dlg,confirmed=null,mode=null,warning=false;
  function showFields(editable){
    payments.hidden=!editable;
    for(const field of fields)field.disabled=!editable;
  }
  function choose(next){
    if(start.disabled||!confirmed)return;
    const due=snapshot().due;
    mode=next;
    warning=false;
    resetWarning();
    status.textContent='';
    const split=mode==='partial';
    choices.hidden=!!mode;
    change.hidden=!split;
    showFields(split);
    submit.hidden=!split&&mode!=='settled';
    review.hidden=!mode;
    summary.textContent=due?t('ยอดที่ต้องตรวจสอบ ','Amount to verify ')+money(due):t('ไม่มียอดค้างชำระ','No balance due');
    full.textContent=t('รับชำระครบและยืนยันเช็กอิน · ','Confirm full payment and check in · ')+money(due);
    partial.disabled=due<2;
    amount.min=split?'0.01':'0';
    amount.max=((due-(split?1:0))/100).toFixed(2);
    amount.value=split?'':mode==='full'?amount.max:'0.00';
    now();
    amount.dispatchEvent(new Event('input'));
    if(split){
      submit.textContent=t('ยืนยันรับบางส่วนและเช็กอิน','Confirm partial payment and check in');
      amount.focus();
    }else if(mode==='full'||mode==='unpaid'){
      // Use the same consent, pricing, warning and duplicate-submit checks as other check-ins.
      submit.click();
      if(!start.disabled)busy(false);
    }
  }
  function busy(saving){
    start.disabled=saving;
    change.disabled=saving;
    if(mode==='partial'&&!warning)for(const field of fields)field.disabled=saving;
    if(!saving&&!warning&&(mode==='full'||mode==='unpaid')){
      mode=null;
      amount.value='0.00';
      choices.hidden=false;
      review.hidden=true;
    }
  }
  function onWarning(){
    warning=true;
    submit.hidden=false;
    change.hidden=!snapshot().due;
    showFields(false);
    footer.scrollIntoView({block:'end'});
  }
  function reset(){
    confirmed=null;mode=null;
    warning=false;
    resetWarning();
    showFields(false);
    start.textContent=t('เริ่มเช็กอินให้ลูกค้า','Start guest check-in');
    hint.textContent=t('ตรวจวันเวลาและยอดเงินด้านบน แล้วกดเริ่มก่อนส่ง iPad ให้ผู้ปกครอง','Review dates and charges, then start check-in before handing over the iPad.');
    finish.hidden=submit.hidden=true;
    amount.value='0.00';
    accept.checked=false;clearSignature();
  }
  reset();
  function invalidate(){if(confirmed)reset();}
  function valid(){
    const data=snapshot(),cents=Math.round(amount.valueAsNumber*100);
    if(dlg||confirmed===null||confirmed!==JSON.stringify(data)||!accept.checked||!ready())return false;
    if(mode==='settled')return data.due===0&&cents===0;
    if(data.due<=0)return false;
    if(mode==='partial')return cents>0&&cents<data.due&&amount.validity.valid;
    return (mode==='full'&&cents===data.due)||(mode==='unpaid'&&cents===0);
  }
  function open(){
    if(dlg)return;
    if(confirmed){
      if(!window.confirm(t('เปิดให้ลงนามใหม่และล้างยอดรับที่ยังไม่ได้บันทึกใช่ไหม หากโอนแล้วอย่าโอนซ้ำ','Restart signing and clear the unsaved payment amount? Do not transfer again if already paid.')))return;
      reset();
    }
    if(!prepare())return;
    const data=snapshot();
    if(!Number.isSafeInteger(data.due)||data.due<0)return;
    status.textContent='';
    const modal=dlg=make('dialog','','lp-guest');
    modal.setAttribute('aria-label',t('เช็กอินด้วยตัวเอง','Guest check-in'));
    const shell=make('div','','guest-shell'),head=make('div','','guest-head');
    const brand=make('div','Little Paws','guest-brand');
    const progress=make('span'),nav=make('ol'),main=make('div','','guest-body');
    const foot=make('div','','guest-foot'),msg=make('div','','guest-alert');
    msg.setAttribute('role','alert');
    const labels=en?['Your stay','Belongings','Terms & signature','Payment']:['วันเข้าพัก','ของที่นำมา','ข้อตกลงและเซ็นชื่อ','ชำระเงิน'];
    const steps=labels.map((label,i)=>{
      const li=make('li');li.append(make('b',String(i+1)),make('span',label));nav.append(li);return li;
    });
    const staffButton=button(t('สำหรับพนักงาน','Staff access'),()=>returnToStaff(false),'secondary');
    const prev=button(t('← ย้อนกลับ','← Back'),()=>show(step-1),'secondary');
    const next=button('',advance);
    brand.append(progress);head.append(brand,nav);foot.append(staffButton,prev,next);
    shell.append(head,main,msg,foot);modal.append(shell);
    const pages=labels.map(()=>make('section'));
    const title=(i,text,sub)=>{
      const h=make('h2',text);h.tabIndex=-1;
      pages[i].append(h,make('p',sub,'guest-intro'));
    };
    title(0,t('ยินดีต้อนรับ','Welcome')+' · '+data.customer,t('ตรวจสอบวันและเวลา หากต้องการแก้ไข กรุณาแจ้งพนักงาน','Please check both times. Ask staff if anything needs changing.'));
    const pets=make('div','','guest-pets');
    for(const pet of readPets()){
      const tag=make('span',pet.name);
      const img=make('img');img.alt='';img.onerror=()=>img.remove();img.src=pet.src;
      tag.prepend(img);pets.append(tag);
    }
    const dates=make('div','','guest-dates');
    for(const [label,day,time] of [[t('เข้าพัก','Check-in'),data.arrivalDay,data.arrivalTime],[t('รับกลับ','Check-out'),data.pickupDay,data.pickupTime]]){
      const card=make('div');card.append(make('span',label),make('strong',formatDate(day)),make('b',time+t(' น.','')));dates.append(card);
    }
    const welcome=make('div','','guest-welcome');
    const mascot=make('img');mascot.src='/static/balen-gucci-relax.webp';mascot.alt='';
    welcome.append(mascot,make('span','Little Paws, Big Love.'));
    pages[0].append(pets,dates,welcome);
    title(1,t('วันนี้นำอะไรมาบ้าง','What did you bring?'),t('เลือกเฉพาะของที่นำมา เพิ่มรายละเอียดได้ตามสะดวก หากไม่มีให้กดถัดไป','Select the items you brought. Details are optional. Skip if none.'));
    pages[1].append(items);
    title(2,t('ข้อตกลงการเข้าพัก','Boarding agreement'),t('อ่านข้อตกลง ทำเครื่องหมายยอมรับ แล้วเซ็นด้วยนิ้วหรือ Apple Pencil','Read the terms, accept and sign with your finger or Apple Pencil.'));
    function bill(){
      const block=make('div','','guest-bill');
      const lines=[[t('ยอดสุทธิ','Total'),data.total],[t('ชำระแล้ว','Already paid'),data.paid],[t('คงเหลือ','Balance due'),data.due]];
      if(Number.isSafeInteger(data.vip)&&data.vip>0){
        lines.unshift([t('ยอดก่อนหัก VIP','Total before VIP'),data.total+data.vip],[t('ส่วนลด Paws VIP','Paws VIP discount'),-data.vip]);
      }
      if(data.pass)block.append(make('p','Stay Pass · '+data.pass+t(' วัน',' days')));
      for(const [label,value] of lines){
        const row=make('div',label);row.append(make('strong',money(value)));block.append(row);
      }
      return block;
    }
    // Keep the scroll inside this dialog, including on iPad Safari.
    const reveal=target=>{
      const box=main.getBoundingClientRect(),dest=target.getBoundingClientRect();
      main.scrollTop+=dest.top-box.top-Math.max(8,(box.height-dest.height)/2);
    };
    const canvas=signature.querySelector('canvas');
    const jump=button(t('ข้อมูลส่วนบุคคลและลายเซ็น ↓','Privacy and signature ↓'),()=>reveal(terms.querySelector('.checkin-privacy')||terms),'secondary');
    const onAccept=()=>{
      msg.textContent='';
      if(accept.checked)reveal(canvas);
    };
    accept.addEventListener('change',onAccept);
    pages[2].append(bill(),jump,terms,acceptLabel,signature);
    title(3,data.due?t('สแกน QR เพื่อชำระเงิน','Scan to pay'):t('ไม่มียอดที่ต้องชำระ','No payment due'),
      data.due?t('กรอกยอดคงเหลือในแอปธนาคาร ตรวจสอบยอดก่อนโอน แล้วแสดงสลิปให้พนักงาน','Enter the outstanding amount in your banking app. Check the amount and show the receipt to staff.'):t('กรุณาส่ง iPad คืนให้พนักงานเพื่อยืนยันเช็กอิน','Return the iPad to staff to complete check-in.'));
    const payment=make('div','','guest-payment');payment.append(bill());pages[3].append(payment);
    let step=0,qrLoaded=false;
    function show(i){
      step=i;msg.textContent='';
      progress.textContent=i===3?t('ขั้นที่ 4 จาก 4 · ขั้นตอนสุดท้าย','Step 4 of 4 · Final step'):en?'Step '+(i+1)+' of 4 · '+(3-i)+' left':'ขั้นที่ '+(i+1)+' จาก 4 · เหลือ '+(3-i)+' ขั้น';
      steps.forEach((li,j)=>{
        li.firstChild.textContent=j<i?'✓':String(j+1);
        li.classList.toggle('done',j<i);
        if(i===j)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
      });
      main.replaceChildren(pages[i]);main.scrollTop=0;
      prev.hidden=i===0||i===3;staffButton.hidden=i===3;
      next.textContent=[t('ยืนยันวันและเวลา →','Confirm dates →'),t('ถัดไป →','Next →'),t('ยืนยันและไปต่อ →','Confirm & continue →'),t('ส่งเครื่องคืนพนักงาน','Return to staff')][i];
      if(i===3&&data.due&&!qrLoaded){
        qrLoaded=true;
        const qr=make('img');qr.alt=t('QR ชำระเงินของ Little Paws','Little Paws payment QR');
        qr.onerror=()=>{
          const fallback=make('div',t('โหลด QR ไม่สำเร็จ กรุณาแจ้งพนักงาน','QR unavailable. Please ask staff.'));
          fallback.append(button(t('ลองอีกครั้ง','Retry'),()=>{fallback.remove();qrLoaded=false;show(3);},'secondary'));
          qr.replaceWith(fallback);
        };
        qr.src='/api/payment-qr.jpg';payment.append(qr);
      }
      pages[i].firstChild.focus({preventScroll:true});
    }
    function advance(){
      if(step===3)return returnToStaff(true);
      if(step===2){
        if(!ready())msg.textContent=t('กรุณารอข้อตกลงหรือโหลดอีกครั้ง','Please wait for the terms or retry.');
        else if(!accept.checked)msg.textContent=t('กรุณายอมรับข้อตกลง','Please accept the terms.');
        else if(!strokes.some(s=>s.some(([x,y])=>(x-s[0][0])**2+(y-s[0][1])**2>=64)))msg.textContent=t('กรุณาเซ็นชื่อในกรอบ','Please sign in the box.');
        else return show(3);
        reveal(!ready()?terms:accept.checked?canvas:acceptLabel);
        return;
      }
      show(step+1);
    }
    function returnToStaff(done){
      close();
      if(!done){reset();return;}
      confirmed=JSON.stringify(data);
      finish.hidden=false;
      const packedItems=packed();
      inventory.replaceChildren(...(packedItems?[packedItems]:[]));
      hint.textContent=t('ลูกค้าลงนามแล้ว · ตรวจการชำระเงินและกดยืนยันเช็กอิน','Signed · Verify payment and confirm check-in.');
      choose(data.due?null:'settled');
      start.textContent=t('เปิดให้ลูกค้าตรวจอีกครั้ง','Review with guest again');
      finish.scrollIntoView({block:'start'});
    }
    const warn=e=>{e.preventDefault();e.returnValue='';};
    const here=location.href,state=history.state;
    const guard=e=>{e.stopImmediatePropagation();if(location.href!==here)history.pushState(state,'',here);};
    function close(){
      accept.removeEventListener('change',onAccept);
      window.removeEventListener('beforeunload',warn);
      window.removeEventListener('popstate',guard,true);
      window.removeEventListener('hashchange',guard,true);
      signal.removeEventListener('abort',close);
      modal.close();modal.remove();dlg=null;
    }
    signal.addEventListener('abort',close,{once:true});
    window.addEventListener('beforeunload',warn);
    window.addEventListener('popstate',guard,true);
    window.addEventListener('hashchange',guard,true);
    modal.addEventListener('cancel',e=>e.preventDefault());
    modal.addEventListener('keydown',e=>e.stopPropagation());
    document.body.append(modal);modal.showModal();show(0);
  }
  return {valid,invalidate,busy,onWarning};
}

export const guestCss=`
body.staff-app .lp-handoff,body.staff-app .lp-staff-review{grid-column:1/-1;padding:18px;border:1px solid #dfc6a7;background:#fff9f0;border-radius:20px}
body.staff-app :is(.lp-handoff,.lp-staff-review,.checkin-form-actions,.lp-guest) [hidden],body.staff-app .lp-staff-review[hidden]{display:none!important}
body.staff-app .lp-staff-review{display:grid;gap:14px;min-width:0}
body.staff-app .lp-staff-review>p{font-size:20px;font-weight:700;margin:0}
body.staff-app .lp-payment-choices{display:grid;gap:12px}
body.staff-app .lp-payment-choices p{margin:0}
body.staff-app .lp-payment-choices button{width:100%;min-height:54px;white-space:normal;font-size:17px;line-height:1.5;margin:0}
body.staff-app .lp-payment-choices .lp-full{background:#305d46!important;color:white!important;border-color:#305d46}
body.staff-app .lp-payment-choices .lp-partial{background:#ffe4ac!important;color:#613b18!important;border-color:#d0a25e}
body.staff-app:has(.lp-guest[open]){overflow:hidden}
body.staff-app dialog.lp-guest[open]{position:fixed;inset:0;margin:0;padding:0;border:0;border-radius:0;width:100%;max-width:none;height:100vh;height:100dvh;max-height:100%;min-height:0;overflow-y:auto;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at top left,#f8e6cf,transparent 60%),#faf4eb;color:#482e21;font-size:18px;line-height:1.55}
.lp-guest::backdrop{background:#faf4eb}
.lp-guest *{box-sizing:border-box;min-width:0}
.lp-guest .guest-shell{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;width:min(100%,950px);min-height:0;height:100vh;height:100dvh;max-height:100%;padding:max(16px,env(safe-area-inset-top)) clamp(12px,4vw,42px) max(14px,env(safe-area-inset-bottom))}
.lp-guest .guest-brand,.lp-guest .guest-foot,.lp-guest .guest-bill>div{display:flex;justify-content:space-between;gap:12px;align-items:center}
.lp-guest .guest-brand{font:bold 28px Georgia,serif}
.lp-guest .guest-brand span{font:600 16px/1.5 system-ui;color:#325d48}
.lp-guest ol{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:0;gap:8px;margin:20px 0}
.lp-guest ol li{list-style:none;display:flex;align-items:center;justify-content:center;gap:7px;color:#694a34;background:#f1e4d4;border-radius:16px;padding:12px 4px;font-size:16px;text-align:center}
.lp-guest ol b{border-radius:100%;background:#fff9ee;color:#523320;flex:none;width:29px;line-height:29px}
.lp-guest ol li.done{color:#28553e;background:#deebdf}
.lp-guest ol li[aria-current]{background:#55321f;color:white;font-weight:bold}
.lp-guest .guest-body{background:#fffcf6;padding:clamp(18px,4vw,40px);border-radius:26px;border:1px solid #ead6be;min-height:0;overflow-y:auto;overscroll-behavior:contain;overflow-wrap:anywhere;-webkit-overflow-scrolling:touch}
.lp-guest h2{font-size:clamp(23px,3.6vw,34px);line-height:1.35;margin:0;color:#492b19;outline:0}
.lp-guest .guest-intro{margin:8px 0 24px;color:#745744}
.lp-guest .guest-welcome{margin:clamp(18px,6vh,72px) auto 0;display:grid;justify-items:center;gap:8px;color:#825739;font:italic 20px Georgia,serif}
.lp-guest .guest-welcome img{width:min(250px,65%);height:auto}
.lp-guest .guest-pets,.lp-guest .guest-pets span{display:flex;align-items:center;flex-wrap:wrap;gap:14px}
.lp-guest .guest-pets span{font-weight:600;font-size:22px}
.lp-guest .guest-pets img{width:74px;height:74px;object-fit:cover;border-radius:22px}
.lp-guest .guest-dates,.lp-guest .intake-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:22px}
.lp-guest .guest-dates>div,.lp-guest .guest-bill{display:grid;gap:6px;background:#f7ebda;border-radius:20px;padding:22px}
.lp-guest .guest-dates>div+div{background:#e4eee4}
.lp-guest .guest-dates strong,.lp-guest .guest-dates b{font-size:clamp(20px,3vw,28px)}
.lp-guest .guest-foot{padding-top:16px}
body.staff-app .lp-guest button{min-height:52px;margin:0;padding:12px 20px;font-size:17px;border-radius:16px;touch-action:manipulation}
body.staff-app .lp-guest .guest-foot button:last-child{background:#305d46!important;color:#fff;border:none;flex:1;max-width:380px;margin-left:auto}
.lp-guest .guest-foot button:first-child{margin-right:auto;font-size:14px}
.lp-guest .guest-alert:not(:empty){color:#932f24;padding:8px 0}
.lp-guest fieldset,.lp-guest .intake-details{border:none;padding:0;margin:0;background:transparent}
.lp-guest .intake-grid>label{grid-column:1/-1}
body.staff-app .lp-guest :is(.lp-toggle-row,.checkin-acknowledgement){display:flex;align-items:center;gap:12px;padding:16px;background:#f7ecdd;border-radius:16px;min-height:64px;font-size:18px}
body.staff-app .lp-guest label:has(input:checked){background:#e1eddf}
body.staff-app .lp-guest input[type=checkbox]{width:25px;height:25px;flex:none;accent-color:#305d46}
body.staff-app .lp-guest :is(input:not([type=checkbox]),textarea){width:100%;font-size:18px;min-height:50px}
.lp-guest .checkin-terms{max-height:none;overflow:visible}
body.staff-app .lp-guest .guest-bill+button{margin:12px 0}
body.staff-app .lp-guest .checkin-signature{touch-action:auto}
body.staff-app .lp-guest .checkin-terms details{max-height:none;overflow:visible;padding:16px;border:1px solid #dac6b0;border-radius:16px;margin:12px 0;font-size:17px}
.lp-guest .checkin-signature canvas{background:white;width:100%;height:auto;aspect-ratio:3/1;border:2px dashed #b39274;border-radius:16px;touch-action:none;display:block;margin:8px 0}
.lp-guest .guest-payment{display:grid;justify-items:center;gap:16px}
.lp-guest .guest-payment img{width:min(100%,340px);max-height:420px;object-fit:contain}
.lp-guest .guest-bill{width:100%;padding:12px 18px}
@media(min-width:760px) and (orientation:landscape){
 .lp-guest .guest-payment:has(img){grid-template-columns:1fr 1fr;align-items:center}
 .lp-guest .guest-payment img{max-height:40dvh}
 .lp-guest .guest-welcome{margin-top:16px}.lp-guest .guest-welcome img{width:140px}
}
.lp-guest .guest-bill>div:last-child{color:#2e5d44;font-size:22px;font-weight:bold}
body.staff-app .lp-exam .intake-choice{display:flex;flex-wrap:wrap;gap:10px}
body.staff-app .lp-exam .intake-choice label{display:flex;align-items:center;min-height:46px;gap:6px}
body.staff-app .lp-exam .intake-choice input{width:22px;height:22px;min-height:0}
@media(max-width:840px){
 .lp-guest ol li{flex-direction:column;padding:8px 3px;font-size:14px}
}
@media(orientation:landscape) and (max-height:760px){
 .lp-guest ol{margin:8px 0}
 .lp-guest ol li{flex-direction:row;font-size:14px;padding:6px 3px}
 .lp-guest .guest-body{padding:18px}
 .lp-guest .guest-foot{padding-top:8px}
}
@media(max-width:560px),(max-height:620px){
 .lp-guest .guest-brand{font-size:20px}.lp-guest .guest-brand span{font-size:13px}
 .lp-guest ol{margin:9px 0;gap:4px}.lp-guest ol li{font-size:12px;line-height:1.3}
 .lp-guest .guest-foot{gap:6px;padding-top:8px}
 body.staff-app .lp-guest .guest-foot button{font-size:14px;padding:8px;min-height:46px}
 .lp-guest .guest-dates,.lp-guest .intake-grid{grid-template-columns:1fr}
}
`;
