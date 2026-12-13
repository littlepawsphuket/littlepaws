const menu=document.getElementById('mobile-menu'),toggle=document.querySelector('.menu-toggle');
function closeMenu(){menu.hidden=true;toggle.setAttribute('aria-expanded','false');}
toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));menu.hidden=!open;});
menu?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();toggle.focus();}});
document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))closeMenu();});
document.querySelectorAll('a[href="#membership-benefits"]').forEach(a=>a.addEventListener('click',()=>{document.getElementById('membership-benefits').open=true;}));
if(!document.body.dataset.scrollRevealReady&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('reveal');observer.unobserve(entry.target);}},{threshold:.12});document.querySelectorAll('.section-heading,.story-copy,.hosts-intro').forEach(e=>observer.observe(e));}
