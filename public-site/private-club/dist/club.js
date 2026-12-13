const menu=document.getElementById('mobile-menu'),toggle=document.querySelector('.menu-toggle');
function closeMenu(){menu.hidden=true;toggle.setAttribute('aria-expanded','false');}
toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));menu.hidden=!open;});
menu?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();toggle.focus();}});
document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))closeMenu();});
document.querySelectorAll('a[href="#membership-benefits"]').forEach(a=>a.addEventListener('click',()=>{document.getElementById('membership-benefits').open=true;}));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(!document.body.dataset.scrollRevealReady&&'IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('club-moment-enter');observer.unobserve(entry.target);}},{threshold:.08});document.querySelectorAll('.section-heading,.story-copy,.hosts-intro,.membership-card,.journal-grid>a,.portrait-grid figure,.pass-visual').forEach(e=>observer.observe(e));}
let scrollFrame=0;addEventListener('scroll',()=>{if(scrollFrame)return;scrollFrame=requestAnimationFrame(()=>{document.querySelector('.site-header')?.classList.toggle('has-depth',scrollY>24);scrollFrame=0;});},{passive:true});
if(!reduced.matches&&matchMedia('(hover:hover)').matches){for(const card of document.querySelectorAll('.membership-card')){card.addEventListener('pointermove',e=>{if(reduced.matches)return;const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform='perspective(1000px) rotateX('+(-y*2)+'deg) rotateY('+(x*2)+'deg)';});card.addEventListener('pointerleave',()=>card.style.transform='');}}
reduced.addEventListener('change',()=>{if(reduced.matches)document.querySelectorAll('.membership-card').forEach(e=>e.style.transform='');});
