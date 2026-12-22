// Decorative drawings belong to the public homepage only. No external icon or font dependency.
const drawing=(name,viewBox,paths)=>`<svg class="${name}" viewBox="${viewBox}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const arrow=drawing('welcome-arrow','0 0 24 24','<path d="M4 12h16m-7-7 7 7-7 7"/>');
const underline=drawing('honey-stroke','0 0 116 14','<path d="M3 10Q49 1 112 5Q72 5 46 12"/>');
const rays=drawing('sun-marks','0 0 72 66','<path stroke-width="4" d="M15 29Q18 16 23 6M32 39Q45 24 58 21M41 54Q55 50 67 53"/>');

export const gardenSprig=drawing('garden-sprig','0 0 94 96',`
 <path d="M11 87Q47 72 60 26M46 56Q49 42 41 30M32 73Q48 65 65 68M52 46Q58 40 74 40"/>
 <g fill="#b6cea7"><path d="M59 30Q54 12 72 4Q77 21 59 30ZM43 35Q26 30 29 13Q46 17 43 35ZM66 41Q75 26 91 32Q86 47 66 41ZM57 68Q72 59 84 75Q67 82 57 68ZM26 76Q13 64 18 50Q32 56 26 76Z"/></g>
 <g stroke="#bc8042" fill="#efc782"><circle cx="9" cy="40" r="3"/><circle cx="18" cy="34" r="3"/></g>`);

const footprint=`<g fill="currentColor" stroke="none"><ellipse cx="-7" cy="-3" rx="2.15" ry="3.1" transform="rotate(-18 -7 -3)"/><ellipse cx="-2.5" cy="-7" rx="2.2" ry="3.3"/><ellipse cx="3" cy="-7" rx="2.2" ry="3.3"/><ellipse cx="7.5" cy="-3" rx="2.1" ry="3.1" transform="rotate(18 7 -3)"/><path d="M0 0C-4 0-10 8-5 9Q0 8 5 9C10 8 5 0 0 0"/></g>`;
export const pawTrail=drawing('paw-trail','0 0 160 64',`
 <path stroke-dasharray="2 6" stroke-width="1.6" d="M4 49C56 78 74 5 147 23"/>
 <g class="step-one">${footprint}</g>
 <g class="step-two">${footprint}</g>
 <g class="step-three">${footprint}</g>`);

// Two different ear shapes and markings for our little hosts.
const hosts=drawing('little-hosts','0 0 238 99',`
 <g class="host-fluffy">
  <path fill="#e5a563" d="M14 84Q5 72 14 55L10 58L17 42Q7 24 13 6Q21 2 43 25Q58 20 70 25Q89 3 96 7Q101 19 93 44Q99 51 99 59L95 57Q104 71 93 84Z"/>
  <path fill="#f8ceae" stroke="none" d="M23 38Q17 27 18 14Q25 17 35 31ZM78 30Q85 19 91 15Q92 27 87 38Z"/>
  <path fill="#fff9ed" stroke="none" d="M15 67Q32 69 43 56Q52 49 56 26Q61 48 70 55Q78 66 97 66Q97 83 82 85H30Q19 83 15 67"/>
  <path d="M32 51q5-8 11-1m25 0q5-8 11 1M44 66Q49 74 56 66Q62 73 68 65M56 62v4"/>
  <path fill="currentColor" d="M51 59Q55 57 61 59Q59 64 56 64Q53 64 51 59Z"/>
  <path fill="#ef9987" d="M48 69Q56 90 64 69Q60 71 56 66Q51 71 48 69"/>
  <path stroke="#d97b63" stroke-width="5" d="M26 60h6m47 0h6"/>
 </g>
 <g class="host-tricolour">
  <path fill="#704831" d="M13 75Q6 59 18 39Q8 16 14 5Q22 0 43 21Q57 16 70 21Q89-1 97 4Q101 23 91 39Q106 63 96 75Z"/>
  <path fill="#ffc99e" stroke="none" d="M23 34Q17 22 19 12Q25 14 35 26ZM79 26Q87 15 92 12Q92 23 86 34Z"/>
  <path fill="#efb577" stroke="none" d="M14 60Q24 38 42 39L54 52L68 38Q86 37 98 60L94 74H15Z"/>
  <path fill="#fff9ed" stroke="none" d="M15 62Q38 64 49 43L55 20L62 44Q77 63 98 61Q96 78 83 79H27Q15 77 15 62"/>
  <path stroke="#f1b573" stroke-width="4" d="M33 34l6-2m33 0 6 2"/>
  <g fill="#392415"><ellipse cx="37" cy="45" rx="3.3" ry="4.2"/><ellipse cx="75" cy="45" rx="3.3" ry="4.2"/><path d="M50 53Q56 50 62 53Q56 63 50 53Z"/></g>
  <path d="M44 60Q50 68 56 60Q62 68 68 60M56 58v2"/>
  <path stroke="#d97b63" stroke-width="5" d="M26 54h5m49 0h5"/>
 </g>
 <path d="M2 85Q104 83 236 85" fill="#fffbf5"/>
 <path fill="#df896d" stroke="#ac5943" stroke-width="1.7" d="M118 37C94 24 111 13 118 25C128 10 142 25 118 37Z"/>
 ${[26,80,145,198].map(x=>`<svg x="${x-2}" y="74" width="28" height="23" viewBox="-2 -9 28 23" fill="#fff9ed"><path d="M0 3C0-10 24-10 24 3C24 14 0 14 0 3Z"/><path d="M8 5v5m8-5v5"/></svg>`).join('')}
`);

export function welcomeHero(t,book){
 const images=[
  ['tour-friends.webp',t('บาเลนกับกุชชี่ในห้องพักผ่อน','Balen and Gucci in the lounge')],
  ['hero-1280.webp',t('สองเจ้าบ้านที่ระเบียงริมสวน','Our two little hosts on the veranda')],
  ['tour-lawn.webp',t('สนามหญ้าข้างบ้าน','The garden lawn')],
  ['tour-beds.webp',t('มุมงีบพร้อมเบาะนุ่มในบ้าน','Soft beds in the nap corner')]
 ];
 const chevron=drawing('welcome-arrow','0 0 24 24','<path d="m9 5 7 7-7 7"/>');
 return `<section class="hero" id="home">
  <div class="hero-copy">
   <p class="eyebrow">THALANG, PHUKET</p>
   <h1>${t('บ้านพักเล็ก ๆ','Little paws.')}<br><em>${t('ความสุขครั้งใหญ่','A lovely stay.')}${underline}</em></h1>
   <p class="hero-description">${t('โฮมสเตย์สำหรับน้องหมาในถลาง ภูเก็ต มีสวนให้วิ่งเล่น มุมให้พัก และไทม์ไลน์ส่วนตัวให้คุณดูรูปน้องได้ทุกวัน','A private dog homestay in Phuket with a garden to explore, cosy corners for naps and daily photos on your own private timeline.')}</p>
   <div class="actions"><a class="button" href="${book}">${t('สอบถามวันว่าง','Plan your stay')}${arrow}</a><a href="#our-home" class="welcome-link">${t('ชมบ้านของเรา','Explore our home')}</a></div>
  </div>
  <figure class="hero-image" aria-label="${t('ภาพบรรยากาศจริงของ Little Paws','Our home at Little Paws')}">
   <div class="welcome-photos">${images.map(([src,alt],i)=>`<img src="/site/private-club/${src}" alt="${alt}" ${i?'hidden loading="lazy"':'fetchpriority="high" loading="eager"'} decoding="async">`).join('')}</div>
   ${rays}
   <figcaption hidden>
    <button type="button" aria-label="${t('ภาพก่อนหน้า','Previous photo')}">${chevron}</button>
    <button type="button" aria-label="${t('ภาพถัดไป','Next photo')}">${chevron}</button>
    <span aria-live="polite" aria-atomic="true"></span>
   </figcaption>
  </figure>
 </section><div class="welcome-divider" aria-hidden="true">${hosts}</div>`;
}

// A little Phuket postcard: the shaded veranda, upper balcony and palm beside the lawn.
export const homeSketch=drawing('home-sketch','0 0 344 144',`
 <g stroke-width="1.8">
  <circle fill="#f6d398" stroke="#dca65f" cx="218" cy="57" r="30"/>
  <path d="M61 54q7-1 11 5 2-8 10-9m-53-9q5-2 9 3 1-6 7-7"/>
  <path d="M261 124q-10-52 10-92l4 2q-16 43-5 90" fill="#deb480"/>
  <g fill="#83a388">
   <path d="M272 35q-30-36-59-1 36-9 59 1Z"/>
   <path d="M272 35q-40-11-43 31 23-25 43-31Z"/>
   <path d="M272 35q-17-24-4-32 9 14 4 32Z"/>
   <path d="M272 35q12-34 40-22-23 6-40 22Z"/>
   <path d="M272 35q28-25 53 9-28-12-53-9Z"/>
   <path d="M272 35q31-7 28 31-12-24-28-31Z"/>
  </g>
  <path fill="#aec49d" d="M161 121q-4-17 20-17 12-25 33-10 7-11 18-2 16-24 39-5 25-12 31 12 20-2 20 22Z"/>
  <path fill="#fffbf5" d="M84 120V46l56-26 59 27v73Z"/>
  <path fill="#c6905f" d="M74 46l66-33 68 33-4 6-64-30-63 31Z"/>
  <path d="M102 74V49h23v25m-11-25v25m39 0V49h27v25m-14-25v25M77 73V58h132v15m-120-15v15m12-15v15m12-15v15m12-15v15m12-15v15m12-15v15m12-15v15m12-15v15m12-15v15m12-15v15"/>
  <path fill="#edc695" d="M74 73h138v7H74z"/>
  <path fill="#f6e2c8" d="M91 80h38v41H91zm45 0h56v41h-56z"/>
  <path d="M104 120V90h18v30m-8-30v30m39-3v-11h27v11m-30-8v-9h32v9m-38-28v9"/>
  <path fill="#e28c74" stroke="#ab5e47" d="M141 49c-19-11-4-17 0-10 7-8 17 1 0 10Z"/>
  <path fill="#93b197" d="M38 121q-3-17 14-16-6-17 9-19 15-4 18 15 20-10 20 20Zm166 0q-1-15 12-12 2-16 16-9 11 3 7 14 11-3 13 7Z"/>
  <path d="M9 121h325m-308 8h42m224 1h12m-164 5h79m-17-7h47m-165 4h12"/>
 </g>`);
