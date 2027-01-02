const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function journalDelightParts({model:m,link,route,photoRoute=()=>route,current,date,t}){
 const day=current||null,photos=day?m.photos.filter(p=>p.date===day.date):[],hero=photos.find(p=>p.favorite)||photos[0];
 const postcard=day?`<details class="journal-postcard"><summary><span><small>A LITTLE LETTER HOME</small><strong>${t('จดหมายประจำวันของ','A daily letter from')} ${esc(link.name)}</strong><span>${esc(date(day.date))}</span></span><span class="journal-postcard-seal" aria-hidden="true">♡</span></summary><div class="journal-postcard-paper">${hero?`<img src="${esc(photoRoute(hero)+'/photos/'+hero.id)}" alt="${esc(link.name)}" loading="lazy">`:''}<div><p class="journal-letter-greeting">${t('เรื่องราววันนี้พร้อมแล้วครับ เก็บช่วงเวลาเล็ก ๆ มาฝากครอบครัว','Today’s little letter is ready. A few moments to share with your family.')}</p><p>${day.count} ${t('กิจกรรมที่แบ่งปัน','shared updates')} · ${day.photos} ${t('ภาพความทรงจำ','photos')}</p>${day.note?`<blockquote>${esc(day.note.note)}</blockquote><small>${esc(day.note.recorded_at.slice(11,16))} · ${t('ข้อความจริงจากทีมดูแล','The team’s recorded note')}</small>`:''}<button type="button" data-journal-story-play>${t('ดูเรื่องราวประจำวัน','Watch the day’s stories')}</button></div></div></details>`:'';
 const favorites=`<details class="journal-favorites" id="journal-favorites"><summary><span>♡ ${t('กล่องความทรงจำ · รูปโปรด','Memory box · Favourites')}</span><span data-journal-favorite-count>${m.photos.filter(p=>p.favorite).length}</span></summary><div class="journal-polaroids care-media-gallery" data-journal-favorite-grid></div><p data-journal-favorite-empty>${t('แตะดาวเมื่อเปิดรูป เพื่อเก็บช่วงเวลาที่คุณรักไว้ที่นี่','Tap the star when viewing a photo to collect your favourite moments here.')}</p></details>`;
 const book=link.status==='completed'&&m.days.length?`<section class="journal-memorybook" id="journal-memorybook"><small>YOUR LITTLE MEMORY BOOK</small><h2>${t('เรื่องราวที่เก็บกลับบ้าน','A little story to take home.')}</h2><p>${t('ขอบคุณที่มาเป็นส่วนหนึ่งของบ้านเรา','Thank you for being part of our little home.')}</p><p>${esc(link.name)} · ${esc(date(link.checkin))} — ${esc(date(link.checkout))}</p><div class="journal-book-pages">${[...m.days].reverse().map(d=>{const images=m.photos.filter(p=>p.date===d.date),photo=images.find(p=>p.favorite)||images[0];return `<article class="journal-book-page" data-journal-book-page data-book-date="${esc(d.date)}"><h3>${esc(date(d.date))}</h3>${photo?`<img loading="lazy" src="${esc(photoRoute(photo)+'/photos/'+photo.id)}" alt="${esc(link.name)}">`:''}<p>${d.count} ${t('กิจกรรมที่แบ่งปัน','shared updates')} · ${d.photos} ${t('ภาพความทรงจำ','photos')}</p>${d.note?`<blockquote>${esc(d.note.note)}</blockquote>`:''}</article>`;}).join('')}</div><div class="journal-book-controls" hidden><button type="button" data-book-previous>${t('← วันก่อนหน้า','← Previous day')}</button><span role="status" data-book-count></span><button type="button" data-book-next>${t('วันถัดไป →','Next day →')}</button></div><button type="button" data-book-print>${t('บันทึก Memory Book / PDF','Save Memory Book / PDF')}</button><p role="status" data-book-status></p></section>`:'';
 const storyButton=photos.length?`<button type="button" data-journal-story-play>${t('▶ ดูเรื่องราวประจำวัน','▶ Watch daily stories')}</button>`:'';
 return {postcard,favorites,book,storyButton};
}
export const journalDelightCss=`
.journal-letter-greeting{color:var(--customer-charcoal)!important;font-size:14px!important;line-height:1.8}.journal-postcard summary{position:relative}.journal-postcard-seal{border-radius:50%;background:var(--customer-ivory)}
@media(prefers-reduced-motion:no-preference){.journal-postcard[open] .journal-postcard-seal{animation:letter-seal .5s both}.journal-postcard[open] .journal-postcard-paper{animation:journal-unfold .55s ease both}@keyframes letter-seal{0%{transform:rotate(7deg) scale(1)}45%{transform:rotate(-8deg) scale(1.1)}100%{transform:rotate(0) scale(1)}}}

body[data-journal] .demo-notice{background:var(--customer-soft);border-color:var(--customer-line)}
body[data-journal] .journal-heading{flex-wrap:wrap}
body[data-journal] :is(.journal-heading,.journal-postcard-paper,.journal-memorybook) button{font:inherit;font-size:13px;min-height:44px;padding:10px 15px;border:1px solid var(--customer-rose);border-radius:12px;background:var(--customer-charcoal);color:var(--customer-ivory);cursor:pointer}
.journal-postcard{margin:0 0 28px;border:1px solid var(--customer-line);border-radius:20px;background:var(--customer-surface);overflow:hidden}
.journal-postcard>summary{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:23px;min-height:100px;cursor:pointer;list-style:none}
.journal-postcard>summary::-webkit-details-marker{display:none}
.journal-postcard summary small{font:10px/1.5 sans-serif;letter-spacing:.14em;color:var(--customer-rose-dark);display:block}
.journal-postcard summary strong{font-size:18px;display:block;margin:8px 0;overflow-wrap:anywhere}
.journal-postcard summary span span{font-size:12px;color:var(--customer-muted)}
.journal-postcard-seal{display:grid;place-items:center;width:48px;height:54px;flex:none;border:1px dashed var(--customer-rose);color:var(--customer-rose-dark);font:30px Georgia;transform:rotate(7deg)}
.journal-postcard-paper{padding:0 23px 23px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;transform-origin:top}
.journal-postcard-paper>img{width:100%;height:220px;object-fit:cover;border:7px solid var(--customer-ivory);box-shadow:0 3px 12px color-mix(in srgb,var(--customer-charcoal) 7.06%,transparent);transform:rotate(-2deg)}
.journal-postcard-paper p,.journal-postcard-paper small{font-size:12px;color:var(--customer-muted)}
.journal-postcard-paper blockquote{font-size:15px;line-height:1.8;margin:14px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.journal-postcard-paper button{margin-top:18px}
.journal-favorites{border:1px solid var(--customer-line);border-radius:20px;padding:0 22px;margin:28px 0;background:var(--customer-surface)}
.journal-favorites>summary{min-height:64px;display:flex;align-items:center;justify-content:space-between;gap:12px;list-style:none;cursor:pointer;font-size:15px}
.journal-favorites>summary::-webkit-details-marker{display:none}
[data-journal-favorite-count]{border:1px solid var(--customer-line);border-radius:30px;padding:4px 12px;font-size:12px}
.journal-favorites>p{font-size:13px;color:var(--customer-muted);margin:4px 0 22px}
.journal-polaroids.care-media-gallery{max-width:none;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:8px 0 24px}
.journal-polaroids>a{padding:8px;background:var(--customer-ivory);border:1px solid var(--customer-line);border-radius:3px!important;box-shadow:0 4px 12px color-mix(in srgb,var(--customer-charcoal) 3.53%,transparent);transform:rotate(-1deg);text-decoration:none}
.journal-polaroids>a:nth-child(even){transform:rotate(1deg)}
.journal-polaroids img{aspect-ratio:1;object-fit:cover;border-radius:0!important}
.journal-polaroids span{display:block;color:var(--customer-charcoal);font-size:12px;padding:10px 2px 4px;overflow-wrap:anywhere}
body[data-journal]{--journal-gutter:22px}
body[data-journal] .journal-event{position:relative;margin-inline-start:var(--journal-gutter)}
body[data-journal] .journal-offer{position:relative;margin:22px 0 22px var(--journal-gutter)}
body[data-journal] .journal-offer .lp-offer{box-sizing:border-box;margin:0 auto}
body[data-journal] .journal-offer:before{content:'';position:absolute;left:-17px;top:0;bottom:-47px;width:1px;background:var(--customer-line);pointer-events:none}
body[data-journal] .journal-ad{position:absolute;left:-17px;transform:translateX(-50%);top:24px;padding:3px 4px;border-radius:6px;background:#795335;color:#fffaf1;font:700 11px/1.1 system-ui,sans-serif}
@media print{body[data-journal] .journal-offer{display:none}}
body[data-journal] .journal-event:before{content:'🐾' / '';filter:grayscale(1);position:absolute;left:-28px;top:24px;font-size:15px;opacity:.55}
body[data-journal] .journal-event:after{content:'';position:absolute;left:-18px;top:50px;bottom:-25px;width:1px;background:var(--customer-line);transform-origin:top;pointer-events:none}
body[data-journal] .journal-event.journal-reveal:after{background:linear-gradient(var(--customer-rose),var(--customer-line))}
body[data-journal] nav.journal-days{overflow-x:auto;max-width:100%;min-width:0}
body[data-journal] nav.journal-days a{transition:background-color 180ms,color 180ms,border-color 180ms}
body[data-journal] .journal-keepsake .journal-memorybook{border-top:1px solid var(--customer-line);margin:28px 0;padding-top:28px;color:var(--customer-charcoal)}
.journal-memorybook>small{font-size:10px;letter-spacing:.13em;color:var(--customer-rose-dark)}
.journal-book-page{padding:20px;background:var(--customer-ivory);border:1px solid var(--customer-line);border-radius:5px;box-shadow:5px 5px 0 var(--customer-soft);margin:22px 4px 22px 0}
.journal-book-page h3{font-size:18px;margin:0 0 15px}
.journal-book-page img{width:100%;max-height:400px;object-fit:cover;border-radius:3px}
.journal-book-page p{font-size:12px}
.journal-book-page blockquote{font-size:15px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere;margin:14px 0 0}
.journal-book-controls{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:22px 0}
.journal-book-controls[hidden],.journal-book-page[hidden]{display:none}
.journal-book-controls span{font-size:12px}
body[data-journal] .journal-memorybook button:disabled{opacity:.4;cursor:default}
.journal-loading{display:flex;align-items:center;justify-content:center;gap:8px;min-height:42px;font-size:12px;color:var(--customer-muted);padding:8px}
.journal-loading[hidden]{display:none}
.journal-loading span{filter:grayscale(1);font-size:15px}
.journal-gallery-wash{position:absolute;inset:-25px;z-index:-2;background-position:center;background-size:cover;filter:blur(24px) brightness(.24);opacity:0;transition:opacity 360ms;pointer-events:none}
body[data-journal] #care-photo-viewer .care-photo-panel{position:relative;isolation:isolate;overflow:hidden;background:color-mix(in srgb,var(--customer-charcoal) 40.0%,transparent)}
body[data-journal] #care-photo-viewer .care-photo-full{will-change:auto}
.journal-effect-float{position:fixed;pointer-events:none;z-index:2147483647;font-size:18px;color:#dc3045}
.journal-effect-star{color:var(--customer-rose-light)}
.journal-flying-photo{position:fixed;pointer-events:none;z-index:2147483647;width:60px;height:72px;padding:5px 5px 14px;background:var(--customer-ivory);border:1px solid var(--customer-rose);object-fit:cover;box-shadow:0 4px 15px #0003}
#journal-story-viewer{box-sizing:border-box;width:min(500px,calc(100vw - 20px));max-width:500px;max-height:calc(100dvh - 20px);padding:0;border:1px solid var(--customer-rose);border-radius:20px;background:var(--customer-charcoal);color:var(--customer-ivory);overflow:auto}
#journal-story-viewer::backdrop{background:#291217df;backdrop-filter:blur(8px)}
#journal-story-viewer:not([open]){display:none}
#journal-story-viewer *{box-sizing:border-box}
.journal-story-panel{padding:16px}
.journal-story-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}
#journal-story-viewer button{font:inherit;min-height:44px;padding:8px 12px;border:1px solid color-mix(in srgb,var(--customer-rose) 50.2%,transparent);border-radius:12px;background:#ffffff0a;color:var(--customer-ivory);cursor:pointer}
#journal-story-viewer button:disabled{opacity:.4;cursor:default}
.journal-story-toolbar strong{min-width:0;overflow-wrap:anywhere;flex:1 1 100px}
.journal-story-progress{height:3px;background:#ffffff25;border-radius:4px;overflow:hidden;margin-bottom:14px}
.journal-story-progress>span{display:block;height:100%;background:var(--customer-rose-light);transform-origin:left;transform:scaleX(0)}
.journal-story-image{display:block;width:100%;height:clamp(220px,54dvh,620px);object-fit:contain;border-radius:12px;background:#32151b;touch-action:pan-y pinch-zoom}
.journal-story-meta{font-size:12px;color:var(--customer-rose-light);margin:14px 0 8px}
.journal-story-note{font-size:15px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere;margin:0;max-height:8em;overflow:auto}
.journal-story-nav{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px}
.journal-story-count{font-size:12px;color:var(--customer-rose-light)}
.journal-story-error{font-size:13px;color:var(--customer-ivory)}
@media(max-width:540px){.journal-postcard-paper{grid-template-columns:1fr}.journal-postcard-paper>img{height:220px;max-width:290px}.journal-polaroids.care-media-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.journal-favorites{padding:0 16px}.journal-book-page{padding:15px}.journal-book-controls button{font-size:12px!important}.journal-story-panel{padding:12px}}
@media(prefers-reduced-motion:no-preference){
 body[data-journal] main>.timeline-header{animation:journal-enter 400ms both,club-metal-glint 1200ms both;background-size:100% 100%,220% 100%}
 body[data-journal] .journal-cover{animation:journal-enter 450ms 80ms both}
 body[data-journal] .journal-cover-text>*{animation:journal-enter 420ms 150ms both}
 body[data-journal] .timeline-avatar-crown{animation:journal-crown 600ms 200ms both;transform-origin:bottom center}
 .journal-postcard[open] .journal-postcard-paper{animation:journal-unfold 380ms ease both}
 .journal-book-page:not([hidden]){animation:journal-page 300ms ease both}
 .journal-loading span{animation:journal-paws 900ms ease-in-out infinite}
 .journal-loading span:nth-child(2){animation-delay:150ms}.journal-loading span:nth-child(3){animation-delay:300ms}
 @keyframes journal-enter{from{opacity:.4;transform:translateY(7px)}to{opacity:1;transform:none}}
 @keyframes journal-crown{0%,100%{transform:rotate(0)}30%{transform:rotate(-12deg)}65%{transform:rotate(7deg)}}
 @keyframes journal-unfold{from{opacity:.3;transform:perspective(600px) rotateX(-5deg)}to{opacity:1;transform:none}}
 @keyframes journal-page{from{opacity:.5;transform:translateX(8px)}to{opacity:1;transform:none}}
 @keyframes journal-paws{0%,100%{opacity:.35;transform:translateY(0)}45%{opacity:1;transform:translateY(-3px)}}
}
@media(prefers-reduced-motion:reduce){body[data-journal] *,body[data-journal] *:before,body[data-journal] *:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media print{
 @page{size:A4 portrait;margin:0}
 body.journal-print-book main{max-width:none!important;padding:12mm!important}

 #journal-story-viewer,.journal-favorites,.journal-postcard,.journal-loading{display:none!important}
 body.journal-print-book main>:not(#journal-keepsake){display:none!important}
 body.journal-print-book #journal-keepsake>:not(.journal-memorybook){display:none!important}
 body.journal-print-book #journal-keepsake,body.journal-print-book .journal-memorybook{display:block!important;border:0!important;padding:0!important;margin:0!important;background:#fff!important;color:var(--customer-charcoal)!important}
 body.journal-print-book .journal-book-page{display:block!important;break-inside:avoid;break-after:page;box-shadow:none;animation:none}
 body.journal-print-book .journal-book-page:last-child{break-after:auto}
 body.journal-print-book .journal-book-page img{max-height:130mm;object-fit:contain}
 body.journal-print-book .journal-memorybook button,body.journal-print-book .journal-book-controls,body.journal-print-book [data-book-status]{display:none!important}
}
`;
