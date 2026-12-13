// Browser checks for the shared Timeline photo viewer; run through dev/photo_gallery_preview.mjs.
export async function photoGalleryChecks() {
  const results=[];
  const check=(condition,message)=>{if(!condition)throw Error(message);results.push(message);};
  const viewer=document.getElementById('care-photo-viewer');
  const links=document.querySelectorAll('a[data-care-photo]');
  const photo=viewer.querySelector('img');
  const nav=viewer.querySelector('nav');
  const counter=viewer.querySelector('[role=status].care-photo-counter');
  const [previous,next]=viewer.querySelectorAll('.care-photo-step');
  const close=viewer.querySelector('.care-photo-close');
  const key=value=>document.dispatchEvent(new KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true}));
  function gesture(dx,dy=0,multi=false){photo.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,pointerType:'touch',isPrimary:true,clientX:200,clientY:100}));if(multi)photo.dispatchEvent(new PointerEvent('pointerdown',{pointerId:2,pointerType:'touch',isPrimary:false}));photo.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,pointerType:'touch',isPrimary:true,clientX:200+dx,clientY:100+dy}));}
  links[1].focus();links[1].click();
  check(viewer.open&&counter.textContent==='2 / 3','Opens the selected photo in its post');
  next.click();check(counter.textContent==='3 / 3'&&next.disabled,'Next reaches the last photo and stops');
  key('ArrowRight');check(counter.textContent==='3 / 3','Right arrow cannot cross into the next post');
  key('ArrowLeft');check(counter.textContent==='2 / 3','Left keyboard arrow selects previous photo');
  gesture(-100);check(counter.textContent==='3 / 3','Horizontal touch swipe selects next photo');
  gesture(100);check(counter.textContent==='2 / 3','Reverse touch swipe selects previous photo');
  gesture(-10,100);check(counter.textContent==='2 / 3','Vertical movement does not change photo');
  gesture(-100,0,true);check(counter.textContent==='2 / 3','Multiple touch points do not change photo');
  previous.click();check(counter.textContent==='1 / 3'&&previous.disabled,'Previous stops at first photo');
  key('ArrowLeft');check(counter.textContent==='1 / 3','Left arrow cannot cross into another post');
  const lastEnabled=next;lastEnabled.focus();const tab=new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true});document.dispatchEvent(tab);check(tab.defaultPrevented&&document.activeElement===close,'Tab stays inside the modal');
  key('Escape');check(!viewer.open&&document.activeElement===links[1],'Escape closes and restores thumbnail focus');
  check(document.body.style.overflow==='','Body scrolling is restored');
  links[3].click();check(counter.textContent==='1 / 2','A different post has its own photo group');
  close.click();links[5].click();check(nav.hidden,'Single-photo post hides gallery navigation');
  key('ArrowRight');check(photo.src===links[5].href,'Single-photo post remains on its own image');
  close.click();
  const other=document.getElementById('external-photo');other.addEventListener('click',e=>e.preventDefault(),{once:true});other.click();check(!viewer.open,'External image links cannot enter the private photo viewer');
  return results;
}
