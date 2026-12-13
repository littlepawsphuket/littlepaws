// Invoked from the loopback-only synthetic preview, never included in production.
export async function timelineDelightBrowserChecks(){
 const results=[],check=(ok,message)=>{if(!ok)throw Error(message);results.push(message);},tick=ms=>new Promise(r=>setTimeout(r,ms));
 const story=document.getElementById('journal-story-viewer'),source=document.getElementById('journal-sources');
 const storyButton=document.querySelector('.journal-stories [data-journal-story-play]');storyButton.click();await tick(120);
 const pause=story.querySelector('button[aria-pressed]');if(pause.getAttribute('aria-pressed')==='true')pause.click();
 check(story.open,'Stories open only on request');
 check(story.querySelector('.journal-story-meta').textContent.includes('08:00'),'Stories start at the earliest recorded time');
 check(pause.getAttribute('aria-pressed')==='false','Stories pause explicitly');
 const buttons=story.querySelectorAll('.journal-story-nav button');buttons[1].click();check(story.querySelector('.journal-story-count').textContent.startsWith('2 /'),'Stories Next advances');buttons[0].click();check(buttons[0].disabled,'Stories stop at first frame');
 story.querySelector('button[aria-label]').click();await tick(30);check(!story.open&&document.body.style.overflow!=='hidden','Story close restores page scrolling');
 const links=[...document.querySelectorAll('.journal-event .photos[data-count="4"] a[data-care-photo]')];check(links.length>=4,'Multi-photo activity available');links[1].click();await tick(30);
 const viewer=document.getElementById('care-photo-viewer'),photo=viewer.querySelector('.care-photo-full'),counter=viewer.querySelector('.care-photo-counter');check(counter.textContent==='2 / 4','Gallery preserves selected photo and post boundary');
 function swipe(dx,multi=false){photo.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,pointerType:'touch',isPrimary:true,clientX:200,clientY:100}));if(multi)photo.dispatchEvent(new PointerEvent('pointerdown',{pointerId:2,pointerType:'touch',isPrimary:false}));photo.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,pointerType:'touch',isPrimary:true,clientX:200+dx,clientY:100}));photo.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,pointerType:'touch',isPrimary:true,clientX:200+dx,clientY:100}));}
 swipe(-80);await tick(170);check(counter.textContent==='3 / 4','Animated swipe moves once to the next photo');swipe(80);await tick(170);check(counter.textContent==='2 / 4','Animated swipe moves back');swipe(-80,true);await tick(170);check(counter.textContent==='2 / 4','Pinch/multi-touch does not change photos');
 check(viewer.querySelectorAll('.journal-gallery-wash').length<=2,'Image backdrop layers stay bounded');
 const favorite=viewer.querySelector('[data-journal-favorite]');if(favorite.getAttribute('aria-pressed')==='true')favorite.click();await tick(30);favorite.click();await tick(80);
 check(source.querySelectorAll('[data-favorite=true]').length===1,'Favourites use the existing scoped manifest');
 check(document.querySelectorAll('[data-journal-favorite-grid] a').length===1,'Favourite becomes a polaroid in the memory box');
 viewer.querySelector('[data-journal-memory-box]').click();await tick(40);check(!viewer.open&&document.getElementById('journal-favorites').open,'Memory box opens and returns to the page');
 const book=document.getElementById('journal-memorybook');check(!!book,'Completed stay has an automatic Memory Book');book.querySelector('[data-book-next]').click();check(book.querySelector('[data-book-count]').textContent==='2 / 3','Memory Book pages turn');
 check(document.documentElement.scrollWidth<=innerWidth,'No horizontal page overflow');
 return results;
}
