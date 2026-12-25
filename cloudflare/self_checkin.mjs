// Runs inside the staff page. Only explicitly selected controls enter the
// supervised handoff dialog. Payment and final submission stay with staff.
export function selfCheckin({signal,items,packed,terms,acceptLabel,accept,signature,strokes,clearSignature,
  prepare,pets:readPets,ready,snapshot,submit,footer,payments,amount,review,now,formatDate,money,status}){
  const en=document.documentElement.lang==='en',t=(th,english)=>en?english:th;
  const make=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
  const button=(label,action,cls='')=>Object.assign(make('button',label,cls),{type:'button',onclick:action});
  items.addEventListener('input',()=>{accept.checked=false;clearSignature();});
  const panel=make('section','','lp-handoff');
  const code=make('strong'),hint=make('p'),summary=make('p');
  const start=button(t('เริ่มเช็กอินให้ลูกค้า','Start guest check-in'),open);
  const finish=make('section','','lp-staff-review'),inventory=make('div');
  const paid=button(t('ยืนยันว่ารับครบแล้ว','Confirm full payment received'),()=>{
    amount.value=(snapshot().due/100).toFixed(2);
    amount.dispatchEvent(new Event('input'));now();
  },'secondary');
  panel.append(make('h4',t('เตรียมส่ง iPad ให้ผู้ปกครอง','Prepare the iPad for the guardian')),hint,code,start);
  finish.append(inventory,summary,make('p',t('ตรวจเงินเข้าก่อนบันทึก หากยังไม่รับเงินให้คงยอด 0 บาทไว้','Verify the transfer before saving. Leave the amount at zero if unpaid.')),paid,payments,review);
  footer.before(panel,finish);
  let dlg,confirmed=null,pin;
  function newPin(){
    pin=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);
    code.textContent=t('รหัสรับเครื่องคืน · ','Return code · ')+pin;
  }
  function reset(){
    confirmed=null;
    newPin();
    start.textContent=t('เริ่มเช็กอินให้ลูกค้า','Start guest check-in');
    hint.textContent=t('ตรวจวันเวลาและยอดเงินด้านบน จดจำรหัสก่อนกดเริ่ม ใช้รหัสนี้เมื่อรับเครื่องคืน','Review dates and charges. Remember this code to return to staff mode.');
    code.hidden=false;finish.hidden=submit.hidden=true;
    amount.value='0.00';
    accept.checked=false;clearSignature();
  }
  reset();
  function invalidate(){if(confirmed)reset();}
  function valid(){
    return !dlg&&confirmed!==null&&confirmed===JSON.stringify(snapshot())&&accept.checked&&ready();
  }
  function open(){
    if(dlg||!prepare())return;
    if(confirmed){
      if(!window.confirm(t('เปิดให้ลงนามใหม่และล้างยอดรับที่ยังไม่ได้บันทึกใช่ไหม หากโอนแล้วอย่าโอนซ้ำ','Restart signing and clear the unsaved payment amount? Do not transfer again if already paid.')))return;
      confirmed=null;
      accept.checked=false;clearSignature();amount.value='0.00';
      finish.hidden=submit.hidden=true;
    }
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
    const unlock=button(t('สำหรับพนักงาน','Staff access'),()=>gate(false),'secondary');
    const prev=button(t('← ย้อนกลับ','← Back'),()=>show(step-1),'secondary');
    const next=button('',advance);
    brand.append(progress);head.append(brand,nav);foot.append(unlock,prev,next);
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
    const jump=button(t('ไปที่ช่องยอมรับและเซ็นชื่อ ↓','Go to agreement and signature ↓'),()=>reveal(acceptLabel),'secondary');
    const onAccept=()=>{
      msg.textContent='';
      if(accept.checked)reveal(canvas);
    };
    accept.addEventListener('change',onAccept);
    pages[2].append(bill(),jump,terms,acceptLabel,signature);
    title(3,data.due?t('สแกน QR เพื่อชำระเงิน','Scan to pay'):t('ไม่มียอดที่ต้องชำระ','No payment due'),
      data.due?t('กรอกยอดคงเหลือในแอปธนาคาร ตรวจสอบยอดก่อนโอน แล้วแสดงสลิปให้พนักงาน','Enter the outstanding amount in your banking app. Check the amount and show the receipt to staff.'):t('กรุณาส่ง iPad คืนให้พนักงานเพื่อยืนยันเช็กอิน','Return the iPad to staff to complete check-in.'));
    const payment=make('div','','guest-payment');payment.append(bill());pages[3].append(payment);
    let step=0,qrLoaded=false,attempts=0,lockedUntil=0;
    function show(i){
      step=i;msg.textContent='';
      progress.textContent=i===3?t('ขั้นที่ 4 จาก 4 · ขั้นตอนสุดท้าย','Step 4 of 4 · Final step'):en?'Step '+(i+1)+' of 4 · '+(3-i)+' left':'ขั้นที่ '+(i+1)+' จาก 4 · เหลือ '+(3-i)+' ขั้น';
      steps.forEach((li,j)=>{
        li.firstChild.textContent=j<i?'✓':String(j+1);
        li.classList.toggle('done',j<i);
        if(i===j)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
      });
      main.replaceChildren(pages[i]);main.scrollTop=0;
      prev.hidden=i===0||i===3;unlock.hidden=i===3;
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
      if(step===3)return gate(true);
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
    function gate(done){
      const lock=make('div','','guest-lock');
      const input=Object.assign(make('input'),{type:'password',inputMode:'numeric',maxLength:4,autocomplete:'off'});
      const label=make('label',t('รหัสรับเครื่องคืน 4 หลัก','4-digit return code'));label.append(input);
      const error=make('p');error.setAttribute('role','alert');
      const ok=button(t('กลับสู่หน้าพนักงาน','Return to staff'),()=>{
        if(Date.now()<lockedUntil){error.textContent=t('กรุณารอ 30 วินาทีแล้วลองใหม่','Try again in 30 seconds.');return;}
        if(input.value!==pin){
          if(++attempts%5===0)lockedUntil=Date.now()+30000;
          input.value='';error.textContent=t('รหัสไม่ถูกต้อง','Incorrect code');input.focus();return;}
        close();
        if(!done){reset();return;}
        confirmed=JSON.stringify(data);
        newPin();finish.hidden=submit.hidden=false;paid.hidden=!data.due;
        const packedItems=packed();
        inventory.replaceChildren(...(packedItems?[packedItems]:[]));
        hint.textContent=t('ลูกค้าลงนามแล้ว · ตรวจการชำระเงินและกดยืนยันเช็กอิน','Signed · Verify payment and confirm check-in.');
        summary.textContent=t('ยอดที่ต้องตรวจสอบ ','Amount to verify ')+money(data.due);
        start.textContent=t('เปิดให้ลูกค้าตรวจอีกครั้ง','Review with guest again');
        amount.value='0.00';now();amount.dispatchEvent(new Event('input'));
        finish.scrollIntoView({block:'start'});
      });
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok.click();}};
      lock.append(make('h2',t('กรุณาส่ง iPad คืนพนักงาน','Please return the iPad to staff')),label,error,ok,
        button(t('ย้อนกลับ','Back'),()=>{lock.remove();shell.hidden=false;next.focus();},'secondary'));
      shell.hidden=true;modal.append(lock);input.focus();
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
  return {valid,invalidate};
}

export const guestCss=`
body.staff-app .lp-handoff,body.staff-app .lp-staff-review{grid-column:1/-1;padding:18px;border:1px solid #dfc6a7;background:#fff9f0;border-radius:20px}
.lp-handoff strong{display:block;color:#325f4a;font-size:21px;padding-bottom:12px}
body.staff-app :is(.lp-handoff,.lp-staff-review,.checkin-form-actions,.lp-guest) [hidden],body.staff-app .lp-staff-review[hidden]{display:none!important}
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
.lp-guest .guest-lock{width:min(92%,460px);padding:24px;background:#fffaf1;border-radius:22px;max-height:95dvh;overflow:auto}
.lp-guest .guest-lock :is(label,button){display:block;width:100%;margin-top:14px}
.lp-guest .guest-lock input{text-align:center;letter-spacing:1em}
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
