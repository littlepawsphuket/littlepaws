export function dashboardScreen({contactNode,stayDates,mountSectionTabs,translateLabel,node,results,baht,dateLabel,monthLabel,today,receivePayment,openStay,openCustomer,openTimeline,
  checkInBooking,viewBooking,checkout,discussionView,markDiscussionRead,setMode,activityIcon,onCareChange,onRendered}) {
  const colors = {"ค่าฝากเลี้ยง":"#24796b","อาหารและขนม":"#a54a4b","อุปกรณ์":"#3b6dab",
    "ทำความสะอาด":"#43804a","ค่าน้ำไฟ":"#a86818","การตลาด":"#8255a0","ค่ารักษาพยาบาล":"#a94d7b","เอกสาร":"#546779","อื่นๆ":"#846343"};
  const button = (label,action,secondary = false,icon) => {
    const element = Object.assign(node("button",label,icon),{type:"button",className:secondary ? "secondary" : ""});
    element.onclick = action;
    return element;
  };
  function photo(dog,upcoming=false) {
    const avatar = Object.assign(node("span"),{className:"dog-avatar"});
    const image = Object.assign(node("img"),{width:64,height:64});
    function defaultPhoto(){
      image.alt="";
      avatar.setAttribute("aria-label","สุนัข "+dog.dog);
      image.src="/static/little-paws-icon.png";
    }
    if(dog.has_photo){
      image.alt=dog.dog;
      image.loading="lazy";
      if(upcoming)image.addEventListener("error",defaultPhoto,{once:true});
      image.src="/api/customers/"+dog.customer_id+"/dogs/"+dog.dog_id+"/photo";
    }else defaultPhoto();
    avatar.append(image);
    if(!dog.is_vip)return avatar;
    const portrait=Object.assign(node('span'),{className:'dashboard-pet-portrait'}),frame=Object.assign(node('span'),{className:'dashboard-vip-photo'}),crown=Object.assign(node('span'),{className:'dashboard-vip-crown'});
    crown.setAttribute('aria-hidden','true');crown.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m5 10 6 6 5-10 5 10 6-6-3 14H8Z"/><path d="M9 28h14"/></svg>';
    frame.append(avatar,crown);portrait.append(frame,Object.assign(node('span','Paws VIP'),{className:'dashboard-vip-label'}));return portrait;
  }
  function section(title,count,actionLabel,action) {
    const view = Object.assign(node("section"),{className:"card"});
    const heading = Object.assign(node("div"),{className:"heading"});
    const text = node("h2",title+" ");
    text.append(Object.assign(node("span",String(count)),{className:"count"}));
    heading.append(text,button(actionLabel,action,true,'list'));
    view.append(heading);
    return view;
  }
  function countdownBadge(label,days) {
    const badge=node("strong",label);
    badge.className="stay-countdown";
    badge.dataset.urgency=days===0?"today":days===1||days===2?"soon":"later";
    return badge;
  }
  function petCount(count){
    const lang=document.documentElement.lang;
    return lang==='en'?count+(count===1?' dog':' dogs'):'สุนัข '+count+' ตัว';
  }
  function currentDogs(rows) {
    const view = section("น้องที่พักวันนี้",rows.length,"ดูรายการฝากเลี้ยง",() => setMode("current"));
    if (!rows.length) { view.append(Object.assign(node("p","ขณะนี้ไม่มีสุนัขที่อยู่ในสถานะเข้าพัก"),{className:"muted"})); return view; }
    const list = Object.assign(node("div"),{className:"boarding-list current-boarding"});
    const groups=new Map();
    for(const dog of rows){
      const key=dog.customer_id+':'+dog.stay_id;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(dog);
    }
    function petPanel(dog,first,count) {
      const panel=Object.assign(node('div'),{className:'lp-pet-panel'});
      const heading = Object.assign(node("div"),{className:"boarding-dog-heading current-dog-heading"});
      const identity = Object.assign(node("div"),{className:"current-dog-identity"});
      const details = node("div");
      const owner = button(dog.owner,() => openCustomer(dog.customer_id),true);
      owner.className = "text-button";
      const name = node("strong",dog.dog);
      if(first){
        const row=Object.assign(node("div"),{className:"stay-countdown-row"});
        const due = dog.checkout === today();
        row.append(name,countdownBadge(due ? "กลับบ้านวันนี้" : "เหลือ "+dog.days_left+" วัน",due ? 0 : dog.days_left || null));
        const family=Object.assign(node('div'),{className:'overview-family'});
        family.append(owner,node('small',petCount(count)));
        details.append(row,family,contactNode("small",dog.contact || "ยังไม่มีช่องทางติดต่อ"));
      }else details.append(name);
      const open=button('',()=>openTimeline(dog.stay_id,{...dog,id:dog.dog_id,name:dog.dog},'record'),true);
      open.className='care-pet-portrait';open.setAttribute('aria-label',translateLabel('บันทึกกิจกรรม')+' · '+dog.dog);open.append(photo(dog));
      identity.append(open,details);
      heading.append(identity);
      if(first)heading.append(stayDates(dog.arrival_day||dog.checkin,dog.arrival_time,dog.checkout,dog.pickup_time));
      const care = Object.assign(node("details"),{className:"dog-care today-details"});
      const summary = node("summary","การดูแลวันนี้ · "+dog.care_count);
      if (dog.latest_care) {
        const event = dog.latest_care;
        summary.append(Object.assign(node("small","ล่าสุด "+event.time+" · "+
          (event.label ? translateLabel(event.label) : {food:"ให้อาหารแล้ว",medicine:"ให้ยาแล้ว"}[event.kind] || event.note)),{className:"care-latest"}));
      }
      const careActions = Object.assign(node("div"),{className:"actions care-dashboard-actions"});
      const identityForCare={...dog,id:dog.dog_id,name:dog.dog};
      careActions.append(button("บันทึกกิจกรรม",()=>openTimeline(dog.stay_id,identityForCare,"record"),false,"edit"),
        button("ดูไทม์ไลน์",()=>openTimeline(dog.stay_id,identityForCare),true,"history"));
      const feed=Object.assign(node("div"),{className:"today-care-feed"});
      care.append(summary,feed);
      let careLoaded=false;
      care.addEventListener("toggle",async()=>{
        if(!care.open || careLoaded)return;
        careLoaded=true;feed.replaceChildren(node("p","กำลังโหลด…"));
        try{
          const response=await fetch("/api/stays/"+dog.stay_id+"/dogs/"+dog.dog_id+"/timeline?day="+today());
          if(!response.ok)throw Error();
          const data=await response.json();
          if(!feed.isConnected)return;
          feed.replaceChildren();
          for(const event of data.events){
            const item=Object.assign(node("article"),{className:"care-event"});
            const heading=Object.assign(node("div"),{className:"care-event-heading"});
            const copy=Object.assign(node("div"),{className:"care-event-copy"});
            const meta=Object.assign(node("div"),{className:"care-event-meta"});
            meta.append(Object.assign(node("span",event.recorded_at.slice(11,16)),{className:"care-event-clock"}),node("strong",translateLabel(event.activity_label || {food:"ให้อาหารแล้ว",medicine:"ให้ยาแล้ว",custom:"กิจกรรมอื่น"}[event.kind] || event.kind)));
            copy.append(meta);
            if(event.note)copy.append(Object.assign(node("p",event.note),{className:"care-event-note"}));
            const actions=Object.assign(node("div"),{className:"care-event-actions"});
            const edit=button("แก้ไขกิจกรรม",()=>openTimeline(dog.stay_id,identityForCare,{eventId:event.id}),true);
            const remove=button("ลบกิจกรรม",async()=>{
              if(!confirm("ลบกิจกรรมนี้หรือไม่?"))return;
              remove.disabled=true;
              try{
                const response=await fetch("/api/stays/"+dog.stay_id+"/dogs/"+dog.dog_id+"/timeline",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"remove-event",eventId:event.id,revision:event.revision})});
                if(!response.ok)throw Error();await onCareChange();
              }catch{const status=node("p","โหลดไทม์ไลน์ไม่ได้ กรุณาลองใหม่");status.setAttribute("role","status");item.append(status);remove.disabled=false;}
            });
            for(const [control,icon] of [[edit,"edit"],[remove,"delete"]]){control.setAttribute("aria-label",control.textContent);control.title=control.textContent;control.className=icon==="delete"?"danger":"secondary";control.replaceChildren(activityIcon(icon));}
            actions.append(edit,remove);heading.append(copy,actions);
            item.append(heading);
            const gallery=Object.assign(node("div"),{className:"care-media-gallery"});
            for(const photo of event.photos){
              const link=Object.assign(node("a"),{href:"/api/stays/"+dog.stay_id+"/dogs/"+dog.dog_id+"/timeline/photos/"+photo.id});
              link.dataset.carePhoto="";link.setAttribute("aria-haspopup","dialog");
              link.append(Object.assign(node("img"),{src:link.href,alt:"รูปกิจกรรม",loading:"lazy"}));
              const tile=Object.assign(node("div"),{className:"care-photo-tile"});tile.append(link);
              if(photo.hearted)tile.append(Object.assign(node("span","❤️ ผู้ปกครองส่งหัวใจ"),{className:"care-heart-count"}));
              gallery.append(tile);
            }
            if(event.photos.length)item.append(gallery);
            item.append(discussionView(event,dog.stay_id,dog.dog_id));feed.append(item);
          }
          if(!data.events.length)feed.append(node("p","ยังไม่มีกิจกรรมในช่วงนี้"));
          else markDiscussionRead(dog.stay_id,dog.dog_id,data.events.map(event=>event.id));
        }catch{careLoaded=false;feed.replaceChildren(node("p","โหลดไทม์ไลน์ไม่ได้ กรุณาลองใหม่"));}
      });
      panel.append(heading,careActions,care);
      return panel;
    }
    for(const family of groups.values()){
      const [dog]=family;
      const article=Object.assign(node('article'),{className:'lp-family-stay'});
      article.dataset.lookup=[dog.owner,...family.map(p=>p.dog)].join(' ');
      family.forEach((pet,i)=>article.append(petPanel(pet,i===0,family.length)));
      const actions = Object.assign(node("div"),{className:"boarding-checkout-actions"});
      const checkOut = button("เช็กเอาต์",() => checkout(dog.stay_id,checkOut),true,"logout");
      checkOut.classList.add("stay-checkout-button");
      actions.append(button("ดูการเข้าพัก",() => openStay(dog.stay_id),true,"current"),checkOut);
      article.append(actions);
      list.append(article);
    }
    view.append(list);
    return view;
  }
  function upcomingDogs(rows) {
    const view = section("สุนัขที่มีกำหนดเข้าพัก",rows.length,"ดูปฏิทินการจอง",() => setMode("calendar"));
    if (!rows.length) {view.append(Object.assign(node("p","ไม่มีการจองที่รอเช็กอิน"),{className:"muted"})); return view;}
    const list = Object.assign(node("div"),{className:"boarding-list"});
    const groups=new Map();
    for(const dog of rows){
      const key=dog.source+':'+dog.id;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(dog);
    }
    for(const dogs of groups.values()){
      const [dog]=dogs;
      const article=node('article');
      article.dataset.lookup=[dog.owner,...dogs.map(p=>p.dog)].join(' ');
      const heading=Object.assign(node('div'),{className:'upcoming-dog-heading stay-countdown-row'});
      const portraits=Object.assign(node('div'),{className:'upcoming-portraits'});
      const countdown = dog.days_until>0 ? "อีก "+dog.days_until+" วันจะเข้าพัก" :
        dog.days_until === 0 ? "เข้าพักวันนี้" : "เลยวันเข้าพัก "+(-dog.days_until)+" วัน";
      for(const pet of dogs){
        const portrait=node('div');
        portrait.append(photo(pet,true),node('strong',pet.dog));
        portraits.append(portrait);
      }
      heading.append(portraits,countdownBadge(countdown,dog.days_until));
      const en=document.documentElement.lang==='en';
      const period=stayDates(dog.checkin,dog.checkin_time,dog.checkout,dog.checkout_time);
      const family=Object.assign(node('div'),{className:'overview-family'});
      const duration=dog.charged_nights+" "+(dog.service_type === "monthly" ? "เดือน" : "วัน");
      family.append(node('strong',dog.owner),node('small',petCount(dogs.length)+' · '+duration));
      const price=Object.assign(node("div"),{className:"upcoming-price"});
      const paid=dog.paid_cents??0;
      const amounts=[[en?'Booking total':'ยอดรวมการจอง',dog.total_cents],
        [en?'Received':'รับชำระแล้ว',paid],
        [en?'Balance due':'ยอดคงเหลือ',dog.total_cents==null?null:Math.max(0,dog.total_cents-paid)]];
      for(const [label,cents] of amounts){
        const line=node('div');
        const value=document.body.dataset.staffAdmin!=='1'||dog.paid_cents==null?'****':
          cents==null?(en?'Pending quote':'รอสรุปราคา'):baht.format(cents/100);
        line.append(node('span',label),node('strong',value));
        price.append(line);
      }
      const actions = Object.assign(node("div"),{className:"boarding-checkout-actions"});
      actions.append(button("ดูการจอง",() => dog.source === "booking" ? viewBooking(dog.id) : openStay(dog.id),true,"calendar"),
        button("เช็กอิน",() => dog.source === "booking" ? checkInBooking(dog.id) : openStay(dog.id),false,"enter"));
      article.append(heading,family);
      if (dog.contact) article.append(contactNode("small",dog.contact));
      article.append(period,price,actions);
      list.append(article);
    }
    view.append(list);
    return view;
  }
  function finance(data) {
    const view = Object.assign(node("div"),{className:"dashboard-finance"});
    const stats = Object.assign(node("div"),{className:"stats lp-finance-stats"});
    const gross=Object.assign(node("div"),{className:"card stat finance-gross"});
    const amount=cents=>baht.format(cents/100);
    const due=node("div");
    due.className="card stat overview-net";
    due.append(node("small","ยอดค้างชำระจากการเข้าพัก"),
      Object.assign(node("strong",amount(data.outstanding_cents)),{className:data.outstanding_cents>0?"red":""}),
      node("small",data.outstanding_cents?"ยอดคงเหลือล่าสุด · แตะยอดเพื่อดูรายละเอียด":"ชำระครบแล้ว"));
    const carried=data.carried_cents||0;
    for(const [isCarry,label,total] of [[false,"เช็กอินในช่วงที่เลือก",data.outstanding_cents-carried],[true,"ค้างชำระข้ามเดือน",carried]]){
      const group=node(total?"details":"div");
      group.className="stay-due-group";
      group.dataset.balance=isCarry?"carried":"current";
      const title=node(total?"summary":"div",label+" · "+amount(total));
      group.append(title);
      for(const row of (data.unpaid||[]).filter(r=>r.carried===isCarry)){
        const item=node("div");
        item.className="stay-due-item";
        item.append(node("b",row.dogs||"การเข้าพัก"),node("small","เช็กอิน "+dateLabel(row.arrival)),
          node("div","ค่าฝาก "+amount(row.boarding_cents)));
        let charges=row.boarding_cents;
        for(const extra of row.extras){
          charges+=extra.cents;
          item.append(node("div",(extra.name||"ค่าใช้จ่ายเพิ่มเติม")+" · "+amount(extra.cents)));
        }
        item.append(node("div","ชำระสุทธิ "+amount(charges-row.outstanding_cents)),
          node("b","ค้างชำระ "+amount(row.outstanding_cents)),
          button("ดูการเข้าพัก",()=>openStay(row.id),true,"current"));
        const panel=node("div");
        panel.className="due-payment";
        panel.hidden=true;
        const pay=button("รับชำระเงิน",async()=>{
          panel.hidden=!panel.hidden;
          pay.setAttribute("aria-expanded",String(!panel.hidden));
          if(panel.hidden)return;
          pay.disabled=true;
          try{await receivePayment(row.id,panel);}
          finally{pay.disabled=false;}
        });
        pay.setAttribute("aria-expanded","false");
        item.append(pay,panel);
        group.append(item);
      }
      due.append(group);
    }
    gross.append(node("small","รับแล้ว + จองรอรับ + ค้างชำระ"),
      node("strong",amount(data.gross_cents)),
      node("small","รับแล้ว "+amount(data.received_cents)),
      node("small","จองรอรับ "+amount(data.pending_cents)),
      node("small","ค้างในช่วง "+amount(data.outstanding_cents-carried)),
      node("small","ค้างข้ามเดือน "+amount(carried)),
      node("small","ก่อนหักเงินคืนและรายจ่าย · นับยอดจองตามวันเช็กอิน หักมัดจำแล้ว"));
    stats.append(gross);
    let net;
    for (const [name,label] of Object.entries({income_cents:"รายรับคงเหลือหลังหักส่วนที่คืน",refund_cents:"คืนเงิน",
      expense_cents:"รายจ่าย",cash_flow_cents:"กระแสเงินสดสุทธิ"})) {
      const stat = Object.assign(node("div"),{className:"card stat"});
      stat.append(node("small",label),Object.assign(node("strong",baht.format(data.totals[name]/100)),{
        className:name === "expense_cents" || data.totals[name]<0 ? "red" : "green",
      }));
      if (name === "cash_flow_cents") {net = stat;net.classList.add("overview-net");}
      else stats.append(stat);
    }
    const serviceStats = Object.assign(node("dl"),{className:"card overview-service-counts"});
    for (const [name,label] of Object.entries({stays:"การเข้าพัก (ครั้ง)",dogs:"สุนัขเข้าพัก (ตัว/ครั้ง)",nights:"จำนวนวันเข้าพัก"})) {
      const metric = node("div");
      metric.append(node("dt",label),node("dd",String(data.stats[name])));
      serviceStats.append(metric);
    }
    const chart = Object.assign(node("section"),{className:"card"});
    chart.append(node("h2","รายรับคงเหลือเทียบรายจ่าย · รายเดือน"));
    const frame=Object.assign(node('div'),{className:'finance-chart'});
    const axis=Object.assign(node('div'),{className:'finance-y-axis'});
    axis.setAttribute('aria-hidden','true');
    const scroller=Object.assign(node('div'),{className:'finance-chart-scroll',tabIndex:0});
    scroller.setAttribute('role','region');scroller.setAttribute('aria-label',translateLabel('รายรับคงเหลือเทียบรายจ่าย · รายเดือน'));
    const bars=Object.assign(node('div'),{className:'dashboard-trend finance-labelled'});
    const values=data.trend.flatMap(m=>[m.income_cents,m.expense_cents]);
    const low=Math.min(0,...values),high=Math.max(0,...values),raw=Math.max(100,high-low)/4;
    const power=10**Math.floor(Math.log10(raw)),fraction=raw/power;
    const step=(fraction<=1?1:fraction<=2?2:fraction<=5?5:10)*power;
    const min=Math.floor(low/step)*step,max=Math.max(step,Math.ceil(high/step)*step),span=max-min,baseline=-min/span*100;
    const tickFormat=new Intl.NumberFormat(document.documentElement.lang==='en'?'en-GB':'th-TH',{style:'currency',currency:'THB',maximumFractionDigits:step>=100?0:2});
    for(let tick=min;tick<=max+step/2;tick+=step){const label=node('span',tickFormat.format(tick/100));label.style.bottom=(tick-min)/span*100+'%';axis.append(label);}
    const longest=Math.max(8,...values.map(v=>baht.format(v/100).length));
    for(const month of data.trend){
      const column=Object.assign(node('div'),{className:'dashboard-month'});column.style.minWidth=Math.max(190,longest*14+28)+'px';
      const pair=Object.assign(node('div'),{className:'dashboard-bars'});
      for(let tick=min;tick<=max+step/2;tick+=step){const line=Object.assign(node('i'),{className:'finance-grid-line'});line.style.bottom=(tick-min)/span*100+'%';if(tick===0)line.classList.add('is-zero');pair.append(line);}
      for(const [name,label,color]of [['income_cents','รายรับคงเหลือ','#23928f'],['expense_cents','รายจ่าย','#dfa05b']]){
        const amount=month[name],slot=Object.assign(node('div'),{className:'finance-series'}),bar=Object.assign(node('span'),{className:'dashboard-bar'});
        const height=Math.abs(amount)/span*100,bottom=baseline+Math.min(0,amount)/span*100;
        bar.style.height=height+'%';bar.style.bottom=bottom+'%';bar.style.backgroundColor=color;
        const text=translateLabel(label)+' '+baht.format(amount/100);bar.title=text;bar.setAttribute('aria-label',text);
        const value=Object.assign(node('span',baht.format(amount/100)),{className:'finance-bar-value'});
        value.style.bottom='calc('+(bottom+height)+'% + 6px)';
        slot.append(bar,value);pair.append(slot);
      }
      column.append(pair,node('small',monthLabel(month.month)));bars.append(column);
    }
    scroller.append(bars);frame.append(axis,scroller);
    chart.append(frame,Object.assign(node('p','🟢 '+translateLabel('รายรับคงเหลือ')+' · 🟠 '+translateLabel('รายจ่าย')),{className:'legend'}));
    const categories = Object.assign(node("section"),{className:"card overview-expenses"});
    categories.append(node("h2","รายจ่ายตามหมวดหมู่"));
    if (!data.categories.length) categories.append(node("p","ยังไม่มีรายจ่ายในช่วงนี้"));
    for (const entry of data.categories) {
      const row = Object.assign(node("div"),{className:"overview-expense-row"});
      const heading = node("div");
      heading.append(node("span",translateLabel(entry.category)),node("b",baht.format(entry.cents/100)));
      const track = Object.assign(node("div"),{className:"overview-expense-share"});
      const fill = node("div");
      fill.style.width = (data.totals.expense_cents ? entry.cents/data.totals.expense_cents*100 : 0)+"%";
      fill.style.backgroundColor = colors[entry.category] || "#576a71";
      track.append(fill);
      row.append(heading,track);
      categories.append(row);
    }

    const recent = Object.assign(node("section"),{className:"card"});
    recent.append(node("h2","รายการล่าสุดในช่วงนี้"));
    if (!data.recent.length) recent.append(node("p","ยังไม่มีรายการ"));
    for (const item of data.recent) {
      const row = Object.assign(node("div"),{className:"dashboard-recent"});
      row.append(node("small",dateLabel(item.occurred_on)),
        node("span",[{income:"รับเงิน",expense:"รายจ่าย",refund:"คืนเงิน"}[item.kind],item.description].join(" · ")),
        node("strong",baht.format(item.amount_cents/100)));
      recent.append(row);
    }
    const breakdown = Object.assign(node("div"),{className:"overview-breakdown"});
    breakdown.append(categories,serviceStats);
    view.append(net,due,chart,stats,breakdown,recent);
    return view;
  }
  function render(data) {
    const period = document.getElementById("finance-toolbar");
    if(document.body.dataset.staffAdmin!=="1"||data.amounts_hidden){
      period.hidden=true;
      results.replaceChildren(currentDogs(data.current),upcomingDogs(data.upcoming));
      onRendered?.();
      return;
    }
    const summary = finance(data);
    results.replaceChildren();
    const forecast=Object.assign(node('div'),{className:'overview-forecast'}),f=data.forecast||{};
    const totals=Object.assign(node('section'),{className:'card overview-forecast-summary'});
    forecast.append(totals);
    totals.append(node('h2','แนวโน้มจากการจอง'),node('p','การจองที่รอเช็กอินทั้งหมด · '+(f.booking_count||0)+' '+translateLabel('รายการ')),
      node('p','ประมาณการตามการจอง ยังไม่ใช่รายรับจริง และอาจเปลี่ยนเมื่อเลื่อนหรือยกเลิก'));
    function amounts(record,count,monthly=false){
      const list=node('dl');
      list.className='overview-amounts';
      for(const [field,label] of [['total_cents','ยอดจองรวม'],['deposit_cents','รับมัดจำแล้ว'],['balance_cents','ยอดรอรับชำระ']]){
        if(record[field]==null)continue;
        const unpriced=count>0 && count===record.unpriced_count && field!=='deposit_cents';
        const caption=monthly && record.unpriced_count && field==='deposit_cents'?'มัดจำที่รับแล้วเฉพาะการจองที่ตั้งราคา':label;
        const group=node('div');
        group.append(node('dt',translateLabel(caption)),node('dd',unpriced?translateLabel('ยังไม่ตั้งราคา'):monthly && count===record.unpriced_count && field==='deposit_cents'?'—':baht.format(record[field]/100)));
        list.append(group);
      }
      return list;
    }
    function showUnpriced(section,record){
      if(record.unpriced_count)section.append(node('p',translateLabel('ยังไม่ตั้งราคา')+' · '+record.unpriced_count+' '+translateLabel('รายการ')));
    }
    totals.append(amounts(f,f.booking_count));
    showUnpriced(totals,f);
    for(const month of data.forecast_months||[]){
      const section=Object.assign(node('section'),{className:'card overview-month'});
      const count=month.bookings+(month.unpriced_count||0);
      section.append(node('h3',monthLabel(month.month)+' · '+count+' '+translateLabel('รายการ')),amounts(month,count,true));
      showUnpriced(section,month);
      forecast.append(section);
    }
    if(!f.booking_count)totals.append(node('p','ไม่มีการจองที่รอเช็กอิน'));
    mountSectionTabs(results,[{id:'boarding',label:translateLabel('การเข้าพัก'),nodes:[currentDogs(data.current),upcomingDogs(data.upcoming)]},{id:'finance',label:translateLabel('รายได้และรายการล่าสุด'),nodes:[summary]},{id:'forecast',label:translateLabel('แนวโน้มจากการจอง'),nodes:[forecast]}],{label:'Dashboard'});
    summary.prepend(period);
    period.hidden = false;
    onRendered?.();
  }
  return {render};
}
