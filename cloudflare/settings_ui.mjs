export const settingsRecordsCss=`
.staff-app .settings-workspace>.settings-menu[role=group]{display:grid!important;align-items:stretch!important}
.settings-workspace>.settings-menu{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));align-items:stretch;gap:6px;padding:6px}.settings-workspace>.settings-menu>button[data-section]{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;height:64px;min-height:64px;margin:0;padding:8px 10px;border-radius:12px;line-height:1.35;white-space:normal;overflow-wrap:anywhere}.settings-record-row>.settings-record-actions>button{box-sizing:border-box;min-width:88px;height:44px}.settings-record-form>.settings-record-actions>button{box-sizing:border-box;min-width:112px;height:48px}@media(max-width:1100px){.settings-workspace>.settings-menu{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-width:560px){.settings-workspace>.settings-menu{grid-template-columns:repeat(2,minmax(0,1fr))}.settings-workspace>.settings-menu>button[data-section]{height:56px;min-height:56px;padding:6px 10px}}
.settings-records{width:100%;min-width:0}.settings-record-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:18px 0 12px}.settings-record-count{flex:1;min-width:100px;color:var(--muted,inherit);font-size:14px}.settings-record-toolbar input[type=search]{flex:1 1 200px;min-width:0;max-width:300px}.settings-record-list{display:grid;gap:0;width:100%}.settings-record-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;padding:14px 0;border-bottom:1px solid var(--line,var(--lp-border,#ddceb7))}.settings-record-info{min-width:0}.settings-record-info strong{display:block;overflow-wrap:anywhere}.settings-record-info p{margin:4px 0 0;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.settings-record-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.settings-records button{min-height:44px;margin:0}.settings-record-editor{padding:18px;margin:16px 0;border:1px solid var(--line,var(--lp-border,#ddceb7));border-radius:16px;background:var(--page,var(--lp-soft,#faf5eb));min-width:0}.settings-record-editor[hidden]{display:none}.settings-record-editor h3{margin:0 0 14px}.settings-workspace .settings-record-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;width:100%;min-width:0}.settings-record-form label{display:grid;gap:6px;min-width:0}.settings-record-form input,.settings-record-form select,.settings-record-form textarea{box-sizing:border-box;min-width:0;width:100%;max-width:100%;min-height:44px;font:inherit}.settings-record-form label:has(textarea),.settings-record-form>.settings-record-actions,.settings-record-form>p{grid-column:1/-1}.settings-record-form label:has(input[type=checkbox]){display:flex;align-items:center;gap:10px}.settings-record-form input[type=checkbox]{width:24px;height:24px;min-height:24px;flex:0 0 auto}.settings-record-form>.settings-record-status:empty{display:none}.settings-record-pager{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:10px;margin-top:16px}.settings-record-pager:empty{display:none}@media(max-width:560px){.settings-record-row{grid-template-columns:minmax(0,1fr);gap:8px;padding:12px 0}.settings-record-row>.settings-record-actions{justify-content:flex-end}.settings-workspace .settings-record-form{grid-template-columns:minmax(0,1fr)}.settings-record-editor{padding:14px}.settings-record-toolbar input[type=search]{max-width:none;flex-basis:100%}}
`;
export function settingsScreen({node,results,message,themeLabels,thaiDate,reload,isActive,openLedger,applyTheme,openCoupons,openReports,openUsers,openBackup}) {
  const services = {
    overnight:["ฝากค้างคืน","บาท/คืน"],daycare:["ฝากระหว่างวัน","บาท/วัน"],monthly:["ฝากรายเดือน","บาท/เดือน"],
  };
  const sizes = {small:"S · เล็ก",medium:"M · กลาง",large:"L · ใหญ่",xl:"XL · ใหญ่พิเศษ (ตั้งแต่ 40 กก.)"};
  const sections = {extras:document.documentElement.lang==='en'?'Additional charges':'ค่าใช้จ่ายเพิ่มเติม',rates:"ราคา",breeds:"สายพันธุ์และขนาด",holidays:"วันหยุดร้าน",capacity:"ความจุและอายุลิงก์",care:"ประเภทกิจกรรม",templates:"ข้อความช่วยบันทึก",theme:"ธีม"};
  let section = "rates";
  let data,leaveSection=()=>true;
  const en=document.documentElement.lang==='en',t=(th,eng)=>en?eng:th;
  const recordStates=new Map(),templateSelection={category:'food',language:en?'en':'th'};
  const money=value=>new Intl.NumberFormat(en?'en-GB':'th-TH',{style:'currency',currency:'THB'}).format(value/100);


  const button = (text,icon) => Object.assign(node("button",text,icon),{type:"button"});
  const field = (label, input) => {
    const element = node("label",label);
    element.append(input);
    return element;
  };
  const submit = (label) => Object.assign(node("button",label),{type:"submit"});
  const number = (value, max, step = 1, required = true) =>
    Object.assign(node("input"),{type:"number",value:value ?? "",min:0,max,step,required});
  const grid = (className) => Object.assign(node("div"),{className});

  async function save(control,path,method,body) {
    control.disabled = true;
    message.textContent = "กำลังบันทึก…";
    try {
      const response = await fetch(path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      if (!isActive()) return;
      if (response.ok) {
        message.textContent = "บันทึกแล้ว";
        await reload();
        return true;
      } else {
        message.textContent = response.status === 409 ? "ข้อมูลเปลี่ยนแล้ว กรุณาโหลดการตั้งค่าล่าสุด"
          : response.status === 403 ? "บัญชีนี้ไม่มีสิทธิ์แก้ไขการตั้งค่า"
          : response.status === 400 ? "กรุณาตรวจข้อมูลที่กรอก" : "บันทึกไม่สำเร็จ กรุณาลองใหม่";
      }
    } catch {
      if (isActive()) message.textContent = "ยังยืนยันผลการบันทึกไม่ได้ กรุณาโหลดการตั้งค่าล่าสุด";
    } finally { control.disabled = false; }
    return false;
  }

  function saveForm(form,write) {
    form.addEventListener("submit",(event) => {
      event.preventDefault();
      if (!event.submitter?.disabled) write(event.submitter || form.querySelector('button[type="submit"]'));
    });
  }

  const writeSetting = (control,body) =>
    save(control,"/api/settings","PUT",{...body,section,revisions:data.revisions});

  // Reused by all record settings: summaries first, one lazily built editor.
  function records(panel,{items,title,summary,build,addLabel,remove,removeLabel,removePrompt,search=false,pageSize=15,max=Infinity,editable=true,stateKey=section}){
    const root=grid('settings-records'),toolbar=grid('settings-record-toolbar'),editor=grid('settings-record-editor'),list=grid('settings-record-list'),pager=grid('settings-record-pager');
    const count=node('span');count.className='settings-record-count';toolbar.append(count);
    if(!recordStates.has(stateKey))recordStates.set(stateKey,{query:'',page:1});const state=recordStates.get(stateKey);
    let query=state.query,page=state.page,dirty=false,busy=false,form=null;
    const canLeave=()=>!busy&&(!dirty||confirm(t('ละทิ้งการแก้ไขที่ยังไม่บันทึก?','Discard unsaved changes?')));
    function close(){if(!canLeave())return false;dirty=false;form=null;editor.replaceChildren();editor.hidden=true;return true;}
    function open(item=null){if(!canLeave())return;dirty=false;editor.replaceChildren();editor.hidden=false;
      const heading=node('h3',item?t('แก้ไขรายการ','Edit record'):addLabel),id='settings-editor-'+crypto.randomUUID();heading.id=id;form=node('form');form.setAttribute('aria-labelledby',id);form.className='settings-record-form';
      const write=build(form,item),actions=grid('settings-record-actions'),saveButton=submit(t('บันทึก','Save')),cancel=button(t('ยกเลิก','Cancel')),status=node('p');status.setAttribute('role','status');status.className='settings-record-status';
      cancel.onclick=()=>{if(close())add?.focus();};actions.append(saveButton,cancel);form.append(actions,status);form.addEventListener('input',()=>dirty=true);
      form.onsubmit=async event=>{event.preventDefault();if(busy||!form.reportValidity())return;busy=true;const current=form,controls=[...current.querySelectorAll('input,select,textarea,button')];controls.forEach(c=>c.disabled=true);
        try{const previous={...state};if(item===null){state.query='';state.page=Math.max(1,Math.ceil((items.length+1)/pageSize));}const ok=await write(saveButton);if(!ok){Object.assign(state,previous);status.textContent=message.textContent;}}catch{status.textContent=t('บันทึกไม่สำเร็จ กรุณาลองใหม่','Unable to save. Please retry.');}finally{busy=false;controls.forEach(c=>c.disabled=false);}};
      editor.append(heading,form);editor.querySelector('input,textarea,select')?.focus();
    }
    const add=addLabel?button(addLabel):null;if(add){add.disabled=items.length>=max;add.onclick=()=>open();toolbar.append(add);}
    if(search||items.length>8){const input=Object.assign(node('input'),{type:'search',value:query,placeholder:t('ค้นหารายการ…','Search records…')});input.setAttribute('aria-label',t('ค้นหารายการ','Search records'));input.oninput=()=>{query=input.value.trim().toLocaleLowerCase();state.query=query;page=1;draw();};toolbar.append(input);}
    function draw(){list.replaceChildren();pager.replaceChildren();const filtered=items.filter(item=>(title(item)+' '+summary(item)).toLocaleLowerCase().includes(query)),pages=Math.max(1,Math.ceil(filtered.length/pageSize));page=Math.min(page,pages);state.page=page;count.textContent=filtered.length+t(' รายการ',' records');
      for(const item of filtered.slice((page-1)*pageSize,page*pageSize)){const row=grid('settings-record-row'),info=grid('settings-record-info'),actions=grid('settings-record-actions');info.append(node('strong',title(item)),node('p',summary(item)));row.append(info,actions);
        if(build&&editable){const edit=button(t('แก้ไข','Edit'));edit.setAttribute('aria-label',t('แก้ไข ','Edit ')+title(item));edit.onclick=()=>open(item);actions.append(edit);}
        if(remove){const removeButton=button(typeof removeLabel==='function'?removeLabel(item):removeLabel||t('ลบ','Remove'));removeButton.className='settings-record-remove';removeButton.setAttribute('aria-label',removeButton.textContent+' · '+title(item));removeButton.onclick=async()=>{if(!canLeave()||!confirm(removePrompt||t('ลบรายการนี้ออกจากรายการให้เลือก? ข้อมูลที่บันทึกไปแล้วจะไม่เปลี่ยน','Remove this option? Existing records will stay unchanged.')))return;busy=true;removeButton.disabled=true;try{await remove(item,removeButton);}finally{busy=false;removeButton.disabled=false;}};actions.append(removeButton);}
        list.append(row);
      }
      if(!filtered.length)list.append(node('p',query?t('ไม่พบรายการที่ค้นหา','No matching records.'):t('ยังไม่มีรายการ กดเพิ่มเพื่อเริ่มต้น','No records yet. Add one to get started.')));
      if(pages>1){const previous=button(t('ก่อนหน้า','Previous')),next=button(t('ถัดไป','Next'));previous.disabled=page===1;next.disabled=page===pages;previous.onclick=()=>{page--;draw();};next.onclick=()=>{page++;draw();};pager.append(previous,node('span',t('หน้า ','Page ')+page+' / '+pages),next);pager.setAttribute('aria-label',t('แบ่งหน้ารายการ','Record pages'));}
    }
    editor.hidden=true;root.append(toolbar,editor,list,pager);panel.append(root);draw();leaveSection=canLeave;return {close,canLeave};
  }
  function extrasForm(panel){
    const rows=data.extra_charge_types||[];
    panel.append(node('p',t('ตั้งราคาเริ่มต้นสำหรับรายการใหม่ แก้ราคาเฉพาะการจองได้ รายการที่บันทึกแล้วคงชื่อและราคาเดิม','Set defaults for new charges. Each booking can override its price; saved charges keep their original names and prices.')));
    records(panel,{items:rows,title:r=>r.name,summary:r=>money(r.amount_cents)+' · '+(r.active?t('เปิดใช้งาน','Active'):t('ปิดใช้งาน','Inactive')),addLabel:t('เพิ่มรายการค่าใช้จ่าย','Add charge type'),max:60,
      build(form,item){const name=Object.assign(node('input'),{value:item?.name||'',required:true,maxLength:100}),amount=number((item?.amount_cents||0)/100,999999.99,.01),active=Object.assign(node('input'),{type:'checkbox',checked:item?.active??true});
        form.append(field(t('ชื่อรายการ','Charge name'),name),field(t('ราคาเริ่มต้น (บาท)','Default price (THB)'),amount),field(t('เปิดให้เลือกใช้งาน','Available for new bookings'),active));
        return control=>{const saved={id:item?.id||crypto.randomUUID().replaceAll('-',''),name:name.value,amount_cents:Math.round(Number(amount.value)*100),active:active.checked};return writeSetting(control,{extra_charge_types:item?rows.map(r=>r.id===item.id?saved:r):[...rows,saved]});};},
      remove:(item,control)=>writeSetting(control,{extra_charge_types:rows.filter(r=>r.id!==item.id)})});
  }
  function rateForm(panel){
    panel.append(node('p',t('ราคาตั้งต้นใช้กับรายการใหม่ รายการที่บันทึกแล้วไม่เปลี่ยนย้อนหลัง','Default rates apply to new records. Saved bookings keep their agreed prices.')));
    records(panel,{items:Object.keys(services),title:key=>services[key][0],summary:key=>Object.keys(sizes).map(size=>size[0].toUpperCase()+' '+(data.rates[key][size]===null?t('ระบุเป็นรายกรณี','By arrangement'):money(Math.round(data.rates[key][size]*100)))).join(' · '),
      build(form,key){const inputs={};for(const [size,label]of Object.entries(sizes)){inputs[size]=number(data.rates[key][size],999999.99,.01,key!=='monthly');form.append(field(label,inputs[size]));}if(key==='monthly')form.append(node('p',t('เว้นราคาไว้เมื่อต้องการระบุเป็นรายกรณี','Leave a rate blank to set it individually.')));
        return control=>writeSetting(control,{ratesCents:Object.fromEntries(Object.entries(data.rates).map(([service,row])=>[service,Object.fromEntries(Object.entries(row).map(([size,value])=>[size,service===key?(inputs[size].value===''?null:Math.round(Number(inputs[size].value)*100)):value===null?null:Math.round(value*100)]))]))});}});
  }
  function capacityForm(panel){
    records(panel,{items:[data],title:()=>t('ความจุและอายุลิงก์','Capacity & link lifetime'),summary:r=>t('จำนวนสูงสุด ','Daily capacity ')+r.capacity+t(' ตัว · ลิงก์หลังเช็กเอาต์ ',' dogs · After checkout ')+r.careLinkHours+t(' ชั่วโมง',' hours'),
      build(form,item){const capacity=number(item.capacity,10000),hours=number(item.careLinkHours,Number.MAX_SAFE_INTEGER);form.append(field('จำนวนสุนัขสูงสุดต่อวัน',capacity),field('อายุลิงก์หลังเช็กเอาต์ (ชั่วโมง)',hours),node('p',t('จำนวนสุนัข 0 = ปิดเตือนความจุ · อายุลิงก์ 0 = ไม่มีวันหมดอายุ','Capacity 0 disables the warning. Link lifetime 0 means no expiry.')));return control=>writeSetting(control,{capacity:Number(capacity.value),careLinkHours:Number(hours.value)});}});
  }

  function themeForm(panel) {
    const form = node("form");
    const select = node("select");
    for (const [value,label] of Object.entries(themeLabels)) {
      select.append(Object.assign(node("option",label),{value}));
    }
    select.value = data.theme;
    const original=field("ธีมของระบบ",select);original.hidden=true;
    const options=grid("theme-options");options.setAttribute("role","group");options.setAttribute("aria-label","ธีมของระบบ");
    for(const [value,label] of Object.entries(themeLabels)){
      const choice=button(label);choice.dataset.theme=value;choice.setAttribute("aria-pressed",String(value===select.value));
      const swatch=node("span");swatch.setAttribute("aria-hidden","true");choice.prepend(swatch);
      choice.onclick=()=>{select.value=value;for(const item of options.children)item.setAttribute("aria-pressed",String(item===choice));};options.append(choice);
    }
    form.append(original,options,submit("ใช้ธีมนี้"));
    saveForm(form,(control) => writeSetting(control,{theme:select.value}));
    panel.append(form);
  }

  function careForm(panel){
    const standard=node('details');standard.append(node('summary',t('กิจกรรมมาตรฐาน','Standard activities')),node('p',data.standardActivities.join(' · ')));panel.append(standard);
    records(panel,{items:data.activities,title:r=>r,summary:()=>t('กิจกรรมที่เพิ่มเอง','Custom activity'),addLabel:t('เพิ่มกิจกรรม','Add activity'),max:100,editable:false,
      build(form,item){const name=Object.assign(node('input'),{required:true,maxLength:60});form.append(field('ชื่อกิจกรรม',name));return control=>writeSetting(control,{action:'add',name:name.value});},
      remove:(item,control)=>writeSetting(control,{action:'remove',name:item})});
    // Preserve activity labels referenced by existing timelines; custom labels support add/remove.
  }
  function templateForm(panel){
    panel.append(node('p',t('เลือกหมวดและภาษา แล้วเพิ่มหรือแก้ไขข้อความทีละรายการ กรุณาตรวจให้ตรงกับการดูแลจริงก่อนใช้','Choose a category and language, then edit one suggestion at a time. Check that it matches the care provided before use.')));
    const category=node('select'),keys=['food','medicine','walk','play','rest','custom'],english=['Meals','Medication','Walk','Play','Rest','Other activity'],labels={...Object.fromEntries(keys.map((key,i)=>[key,en?english[i]:data.standardActivities[i]])),...Object.fromEntries(data.activities.map(label=>['activity:'+label,label]))};for(const[key,label]of Object.entries(labels))category.append(new Option(label,key));
    const languages=grid('settings-record-actions'),area=node('div');category.value=Object.hasOwn(labels,templateSelection.category)?templateSelection.category:'food';let language=templateSelection.language,previous=category.value,manager;const controls=[];
    for(const code of['th','en']){const b=button(code.toUpperCase());b.onclick=()=>{if(manager&&!manager.canLeave())return;language=code;templateSelection.language=code;draw();};controls.push([b,code]);languages.append(b);}
    category.onchange=()=>{if(manager&&!manager.canLeave()){category.value=previous;return;}previous=category.value;templateSelection.category=category.value;draw();};panel.append(field(t('หมวดกิจกรรม','Activity category'),category),languages,area);
    function draw(){area.replaceChildren();for(const[b,code]of controls)b.setAttribute('aria-pressed',String(code===language));const source=language==='en'?data.templates_en:data.templates,items=source[category.value]||[];const write=(control,values)=>writeSetting(control,{templates:{[language]:{[category.value]:values}}});
      manager=records(area,{stateKey:'templates:'+language+':'+category.value,items:items.map((text,index)=>({text,index})),title:item=>t('ข้อความ ','Suggestion ')+(item.index+1),summary:item=>item.text,addLabel:t('เพิ่มข้อความ','Add suggestion'),max:30,pageSize:10,
        build(form,item){const input=Object.assign(node('textarea'),{required:true,maxLength:500,rows:4,value:item?.text||''});form.append(field(t('ข้อความ','Suggestion'),input));return control=>write(control,item?items.map((v,i)=>i===item.index?input.value.trim():v):[...items,input.value.trim()]);},remove:(item,control)=>write(control,items.filter((v,i)=>i!==item.index))});
    }draw();
  }
  function holidayForm(panel){
    const date=value=>thaiDate.format(new Date(value+'T00:00:00Z')),base='/api/settings/holidays';
    records(panel,{items:data.holidays,title:r=>r.name,summary:r=>date(r.starts_on)+' – '+date(r.ends_on),addLabel:t('เพิ่มวันหยุด','Add holiday'),
      build(form,item){const name=Object.assign(node('input'),{required:true,maxLength:100,value:item?.name||''}),start=Object.assign(node('input'),{type:'date',required:true,value:item?.starts_on||''}),end=Object.assign(node('input'),{type:'date',required:true,value:item?.ends_on||''});end.min=start.value;start.onchange=()=>{end.min=start.value;if(!end.value||end.value<start.value)end.value=start.value;};form.append(field('ชื่อวันหยุด',name),field('ตั้งแต่',start),field('ถึง',end));return control=>save(control,item?base+'/'+item.id:base,item?'PUT':'POST',{name:name.value,starts_on:start.value,ends_on:end.value,previous:item});},
      removeLabel:t('ยกเลิกวันหยุด','Remove holiday'),remove:(item,control)=>save(control,base+'/'+item.id,'DELETE',{previous:item})});
  }
  async function breedForm(panel){
    panel.append(node('p',t('ขนาดใช้กับสุนัขใหม่ ข้อมูลและราคาเดิมไม่เปลี่ยนย้อนหลัง การนำออกคือปิดจากรายการเลือก','Sizes apply to new pets without changing existing records or prices. Removing a breed disables it for new selections.')));const status=node('p',t('กำลังโหลด…','Loading…'));panel.append(status);
    try{const response=await fetch('/api/settings/breeds?all=1');if(!response.ok)throw Error();const{breeds}=await response.json();if(!panel.isConnected)return;status.remove();
      records(panel,{items:breeds,title:b=>b.name_th+' / '+b.name_en,summary:b=>sizes[b.size]+' · '+(b.active?t('เปิดใช้งาน','Active'):t('ปิดใช้งาน','Inactive'))+(b.aliases?.length?' · '+b.aliases.join(', '):''),search:true,addLabel:t('เพิ่มสายพันธุ์','Add breed'),
        build(form,item){const breed=item||{},th=Object.assign(node('input'),{value:breed.name_th||'',required:true,maxLength:120}),eng=Object.assign(node('input'),{value:breed.name_en||'',required:true,maxLength:120}),size=node('select'),reason=Object.assign(node('input'),{required:true,maxLength:500}),active=Object.assign(node('input'),{type:'checkbox',checked:breed.active!==0});for(const[value,label]of Object.entries(sizes))size.append(new Option(label,value));size.value=breed.size||'small';form.append(field('ชื่อภาษาไทย',th),field('ชื่อภาษาอังกฤษ',eng),field('ขนาด',size),field('เปิดใช้งาน',active),field('เหตุผลการแก้ไข',reason));return control=>save(control,'/api/settings/breeds','POST',{id:breed.id||'breed-'+crypto.randomUUID(),name_th:th.value,name_en:eng.value,size:size.value,active:active.checked,revision:breed.revision||0,aliases:breed.aliases||[],reason:reason.value});},
        removeLabel:b=>b.active?t('ปิดใช้งาน','Deactivate'):t('เปิดใช้งาน','Activate'),removePrompt:t('เปลี่ยนสถานะสายพันธุ์นี้ในรายการเลือก? ข้อมูลสุนัขเดิมไม่เปลี่ยน','Change this breed’s availability? Existing pet records will not change.'),remove:(b,control)=>save(control,'/api/settings/breeds','POST',{id:b.id,name_th:b.name_th,name_en:b.name_en,size:b.size,active:!b.active,revision:b.revision,aliases:b.aliases||[],reason:t('ปรับสถานะจากรายการตั้งค่า','Availability updated from settings list')})});
    }catch{status.textContent=t('โหลดสายพันธุ์ไม่ได้ กรุณาลองใหม่','Unable to load breeds. Please retry.');}
  }
  function render(value) {
    data = value;leaveSection=()=>true;
    applyTheme(value.theme);
    const view = Object.assign(node("article"),{className:"card settings-workspace"});
    const menu = grid("settings-menu");
    menu.setAttribute("role","group");
    menu.setAttribute("aria-label","หมวดตั้งค่า");
    for (const [id,label] of Object.entries(sections)) {
      const tab = button(label);
      tab.setAttribute("aria-pressed",String(id === section));
      tab.dataset.section = id;
      tab.onclick = () => {
        if(!leaveSection())return;
        section = id;
        message.textContent = "";
        render(data);
        results.querySelector('[data-section="'+id+'"]')?.focus();
      };
      menu.append(tab);
    }
    const tools=grid("settings-tools");
    const ledger = button('รายรับ–รายจ่าย','pass');
    ledger.onclick = openLedger;
    tools.append(ledger);
    const coupons = button('คูปอง','ticket');
    coupons.onclick = openCoupons;
    const reports = button('รายงาน','list');
    reports.onclick = openReports;
    tools.append(reports);
    tools.append(coupons);
    const users=button('ผู้ใช้งาน','customers');users.onclick=openUsers;tools.append(users);
    const backup=button('สำรองข้อมูล','download');backup.onclick=openBackup;tools.append(backup);
    const guide=Object.assign(node('a','คู่มือการใช้งาน'),{href:'/api/manual/usage.html',target:'_blank',rel:'noopener'});tools.append(guide);
    const refresh = button("โหลดการตั้งค่าล่าสุด");
    refresh.onclick = () => { message.textContent = ""; reload(); };
    const panel = Object.assign(node("section"),{className:"settings-panel"});
    panel.dataset.section=section;
    panel.append(node("h2",sections[section]));
    const forms = {extras:extrasForm,rates:rateForm,breeds:breedForm,holidays:holidayForm,capacity:capacityForm,care:careForm,templates:templateForm,theme:themeForm};
    forms[section](panel);
    const paths=["M4 5h16v14H4zM4 10h16M8 14h3","M4 19V9m8 10V5m8 14V2","M4 4h16v6a2 2 0 0 0 0 4v6H4v-6a2 2 0 0 0 0-4zM12 7v2m0 6v2","M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87","M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-7h8v7","M3 4h7a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H3zM13 7a3 3 0 0 1 3-3h5v15h-5a4 4 0 0 0-3 2"];
    [...tools.children].forEach((tool,index)=>{
      const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
      for(const [key,value] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))icon.setAttribute(key,value);
      const path=document.createElementNS(icon.namespaceURI,"path");path.setAttribute("d",paths[index]);icon.append(path);
      tool.prepend(icon);tool.classList.add("settings-tool");
    });
    const offers=button('จัดการโปรโมชั่น','ticket');
    offers.classList.add('settings-tool');
    offers.onclick=()=>location.assign('/api/promotions?lang='+document.documentElement.lang);
    tools.append(offers);
    view.append(menu,panel,refresh,node("h2","เครื่องมือจัดการร้าน"),tools);
    results.replaceChildren(view);
  }
  return {render};
}
