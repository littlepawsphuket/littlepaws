// Serialized with the form; photos are resized locally before private upload.
export function bookingPetFields({petForm,input,t,n,base}){
 const fields={};for(const [key,label] of [['vaccinated',t('วัคซีนพื้นฐาน','Core vaccines')],['rabies',t('วัคซีนพิษสุนัขบ้า','Rabies vaccine')],['flea_tick',t('ยาป้องกันเห็บหมัด','Flea & tick prevention')]]){
  const box=n('label',label),select=n('select');select.required=true;select.setAttribute('aria-label',label);for(const [value,text] of [['',t('เลือกสถานะ','Choose status')],['yes',t('ได้รับแล้ว','Received')],['no',t('ยังไม่ได้รับ','Not received')],['unknown',t('ไม่แน่ใจ / ไม่มีข้อมูล','Not sure / unknown')]])select.append(new Option(text,value));box.append(select);petForm.append(box);fields[key]=select;
 }
 const note=n('small',t('เป็นข้อมูลที่ผู้ปกครองแจ้ง ทีมงานจะตรวจสอบก่อนรับเข้าพัก','Reported by the guardian. Our team will review before accepting the stay.'));note.className='full-width';petForm.append(note);
 const file=input(petForm,t('รูปน้องหมา · เลือกรูปหรือถ่ายภาพ','Pet photo · choose or take a photo'),'file',false);file.accept='image/*';const preview=n('img');preview.hidden=true;preview.alt=t('ตัวอย่างรูปน้องหมา','Pet photo preview');preview.className='pet-photo-preview';petForm.append(preview);let previewUrl=null,cachedFile=null,cachedBlob=null;
 file.addEventListener('change',()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);cachedFile=cachedBlob=null;preview.hidden=!file.files?.[0];if(file.files?.[0]){previewUrl=URL.createObjectURL(file.files[0]);preview.src=previewUrl;}});
 async function prepare(){const chosen=file.files?.[0];if(!chosen)return null;if(chosen===cachedFile&&cachedBlob)return cachedBlob;if(chosen.size>7*1024*1024)throw Error(t('กรุณาเลือกรูปไม่เกิน 7 MB','Please choose a photo under 7 MB'));const url=URL.createObjectURL(chosen);
  try{const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error(t('เปิดรูปไม่ได้ กรุณาใช้ JPEG หรือ PNG','Unable to open this photo. Please use JPEG or PNG.')));img.src=url;}),scale=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight)),canvas=n('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
   for(const quality of [.84,.7,.5]){const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));if(blob?.type==='image/jpeg'&&blob.size<=512*1024){cachedFile=chosen;cachedBlob=blob;return blob;}}throw Error(t('ย่อรูปไม่ได้ กรุณาเลือกรูปอื่น','Unable to resize this photo. Please choose another.'));
  }finally{URL.revokeObjectURL(url);}
 }
 return {values:()=>Object.fromEntries(Object.entries(fields).map(([k,e])=>[k,e.value])),prepare,async upload(pet,blob){if(!blob)return;const response=await fetch(base+'/booking/pets/'+pet.key+'/photo',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'image/jpeg'},body:blob});if(!response.ok)throw Error(t('ข้อมูลน้องบันทึกแล้ว แต่รูปยังไม่สำเร็จ กรุณากดบันทึกอีกครั้งเพื่อส่งรูปต่อ','Pet details were saved, but the photo did not finish. Save again to retry the photo.'));pet.has_photo=true;},reset(){if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;cachedFile=cachedBlob=null;preview.hidden=true;}};
}
export function bookingRegistrationSteps({root,contactForm,add,form,notice,choices,t,n}){
 const nav=n('nav');nav.className='registration-steps';nav.setAttribute('aria-label',t('ขั้นตอนการจอง','Booking steps'));
 const sections=[n('section'),n('section'),n('section')],names=[t('ผู้ปกครอง','Guardian'),t('น้องหมา','Pets'),t('การจอง','Booking')],tabs=[];let selected=0;
 const message=n('p');message.setAttribute('role','status');sections[1].append(n('h2',t('เพิ่มน้องหมาในครอบครัว','Add your family pets')),message,add);add.open=true;
 if(choices.length){sections[1].insertBefore(form.querySelector('fieldset'),add);add.open=false;}
 sections[0].append(n('h2',t('ข้อมูลผู้ปกครอง','Guardian details')),contactForm);sections[2].append(notice,form);
 function activate(i){selected=i;sections.forEach((panel,j)=>{panel.hidden=i!==j;tabs[j].setAttribute('aria-current',i===j?'step':'false');});nav.scrollIntoView({block:'start',behavior:'smooth'});}
 function go(i){if(i>selected){if(!contactForm.reportValidity())return;if(i===2&&!choices.length){message.textContent=t('กรุณาเพิ่มและบันทึกน้องหมาก่อน','Please add and save a pet first.');activate(1);return;}}activate(i);}
 names.forEach((name,i)=>{const b=n('button',(i+1)+' · '+name);b.type='button';b.onclick=()=>go(i);tabs.push(b);nav.append(b);});
 sections.forEach((panel,i)=>{panel.className='registration-step';const actions=n('div');actions.className='step-actions';if(i>0){const back=n('button',t('ย้อนกลับ','Back'));back.type='button';back.className='secondary';back.onclick=()=>activate(i-1);actions.append(back);}if(i<2){const next=n('button',t('ถัดไป','Next'));next.type='button';next.onclick=()=>go(i+1);actions.append(next);}panel.append(actions);});
 contactForm.addEventListener('invalid',()=>activate(0),true);root.replaceChildren(nav,...sections);sections.forEach((s,i)=>s.hidden=i!==0);tabs[0].setAttribute('aria-current','step');
 return {petAdded(pet){message.textContent=t('บันทึกแล้ว · ','Saved · ')+pet.name+t(' — เพิ่มน้องอีกตัว หรือกดถัดไปเพื่อเลือกวันพัก',' — add another pet or continue to your stay dates');add.open=false;}};
}
