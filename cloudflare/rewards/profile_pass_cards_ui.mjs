// Serialized into the authenticated family page. Always uses the actual card HTML.
export async function mountFamilyPassCards(parent,{api,path,language,renderPassImage,passes=null}){
 const en=language==='en',pick=(th,eng)=>en?eng:th,n=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const data=passes?{passes}:await api('/data?section=passes');
 // Serialize expensive canvas work on mobile; only visible cards are prepared.
 let queue=Promise.resolve();const urls=[];addEventListener('pagehide',()=>urls.forEach(u=>URL.revokeObjectURL(u)),{once:true});
 for(const pass of data.passes||[]){
  const area=n('article');area.className='family-card family-pass-card';area.append(n('h3','Stay Pass · '+pass.number));parent.append(area);
  const initial=n('p',pick('บัตรพร้อมแสดงเมื่อเลื่อนมาถึง','Your card appears as you scroll'));area.append(initial);let started=false;
  async function load(){initial.textContent=pick('กำลังเตรียมบัตร…','Preparing your card…');
  const suffix='/pass-card/'+pass.resource+'?lang='+language,manifest=await api(suffix);
  initial.remove();
  for(const page of manifest.pages||[]){
   const container=n('div'),status=n('p',pick('กำลังเตรียมบัตร…','Preparing your card…'));container.append(status);area.append(container);
   const actions=n('div');actions.className='virtual-actions';container.append(actions);let pending,ready=false;
   async function prepare(){if(pending)return pending;pending=(async()=>{status.textContent=pick('กำลังเตรียมบัตร…','Preparing your card…');const blob=await renderPassImage(path+suffix+'&page='+page.index+'&capture=1'),url=URL.createObjectURL(blob);urls.push(url);const image=n('img');image.src=url;image.alt=manifest.number+' · '+(page.index+1);image.className='virtual-card-image';await image.decode();status.before(image);status.textContent='';const file=new File([blob],manifest.number+'-'+(page.index+1)+'.png',{type:'image/png'}),save=n('a',pick('บันทึกภาพบัตร','Save card image'));save.href=url;save.download=file.name;save.className='family-action';actions.replaceChildren(save);if(navigator.canShare?.({files:[file]})){const share=n('button',pick('แชร์บัตร','Share card'));share.type='button';share.onclick=()=>navigator.share({files:[file]}).catch(e=>{if(e.name!=='AbortError')status.textContent=pick('แชร์ไม่สำเร็จ ลองบันทึกภาพแทนครับ','Unable to share. Please save the image.');});actions.append(share);}ready=true;})().catch(()=>{pending=null;status.textContent=pick('ยังเตรียมภาพไม่ได้ กรุณาลองอีกครั้ง','Unable to prepare image. Please try again.');const retry=n('button',pick('ลองอีกครั้ง','Try again'));retry.type='button';retry.onclick=()=>{actions.replaceChildren();schedule();};actions.replaceChildren(retry);});return pending;}
   function schedule(){if(ready||pending)return;queue=queue.then(prepare);}
   if(page.index===0){if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();schedule();}},{rootMargin:'250px'});observer.observe(container);}else schedule();}
   else{const details=n('details');details.append(n('summary',pick('รายละเอียดบัตร · หน้า ','Card details · page ')+(page.index+1)));container.replaceWith(details);details.append(container);status.textContent=pick('เปิดเพื่อดูรายละเอียดบัตร','Open to view card details');details.addEventListener('toggle',()=>{if(details.open)schedule();});}
  }
  }
  function begin(){if(started)return;started=true;load().catch(()=>{started=false;initial.textContent=pick('ยังแสดงบัตรไม่ได้ กรุณาลองอีกครั้ง','Card unavailable. Please try again.');if(!initial.isConnected)area.append(initial);const retry=n('button',pick('ลองอีกครั้ง','Try again'));retry.type='button';retry.onclick=()=>{retry.remove();begin();};area.append(retry);});}
  if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();begin();}},{rootMargin:'250px'});observer.observe(area);}else begin();
 }
}
