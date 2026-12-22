(()=>{
const en=document.documentElement.lang==='en',buttons=[...document.querySelectorAll('[data-collection]')],panels=buttons.map(b=>document.getElementById(b.dataset.collection));
function select(id){buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.collection===id)));panels.forEach(p=>{if(p){p.hidden=p.id!==id;if(!p.hidden)p.querySelectorAll('[data-lp-reveal=waiting]').forEach(el=>{el.style.removeProperty('opacity');el.dataset.lpReveal='shown';});}});}
buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.collection)));if(buttons.length)select(location.hash==='#stay-pass'?'stay-pass':'the-club');
function followHash(){if(location.hash==='#stay-pass'||location.hash==='#stay-pass-collections')select('stay-pass');else if(location.hash==='#the-club'||location.hash==='#membership-benefits')select('the-club');}
addEventListener('hashchange',followHash);followHash();if(location.hash==='#stay-pass')requestAnimationFrame(()=>document.getElementById('stay-pass').scrollIntoView());document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){if(a.hash==='#stay-pass')select('stay-pass');if(a.hash==='#the-club'||a.hash==='#membership-benefits')select('the-club');}});
const table=document.querySelector('.price-details table');if(table){const group=document.createElement('div');group.className='size-picker';group.setAttribute('role','group');group.setAttribute('aria-label',en?'Choose pet size':'เลือกขนาดน้อง');['S','M','L','XL',en?'All sizes':'ทุกขนาด'].forEach((label,index)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed',String(index===4));b.addEventListener('click',()=>{group.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));table.querySelectorAll('tr').forEach(row=>[...row.children].forEach((cell,i)=>cell.hidden=index!==4&&i!==0&&i!==index+1));});group.append(b);});table.closest('.table-scroll').before(group);}
})();

// Keep the first photograph available even without scripts. Never auto-advance.
(()=>{
 const frame=document.querySelector('.welcome-photos');
 if(!frame)return;
 const photos=[...frame.querySelectorAll('img')], controls=frame.parentElement.querySelector('figcaption');
 if(photos.length<2||!controls)return;
 const [prev,next]=controls.querySelectorAll('button'),counter=controls.querySelector('span');
 let index=0,start;
 function move(delta){
  index=(index+delta+photos.length)%photos.length;
  photos.forEach((photo,i)=>{photo.hidden=i!==index;});
  counter.textContent=String(index+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0');
 }
 prev.addEventListener('click',()=>move(-1));
 next.addEventListener('click',()=>move(1));
 frame.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
 frame.addEventListener('touchcancel',()=>{start=null;});
 frame.addEventListener('touchend',e=>{
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  start=null;
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1);
 },{passive:true});
 move(0);
 controls.hidden=false;
})();
