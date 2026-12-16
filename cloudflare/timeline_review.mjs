import {googleReviewUrl} from './rewards/family_concierge.mjs';
// Original Google Maps mark (Google Inc.), preserved colours/proportions.
// Source: https://commons.wikimedia.org/wiki/File:Google_Maps_icon_(2020).svg
export const googleMapsMark=`<svg class="google-maps-mark" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 92.3 132.3"><path fill="#1a73e8" d="M60.2 2.2C55.8.8 51 0 46.1 0 32 0 19.3 6.4 10.8 16.5l21.8 18.3L60.2 2.2z"/><path fill="#ea4335" d="M10.8 16.5C4.1 24.5 0 34.9 0 46.1c0 8.7 1.7 15.7 4.6 22l28-33.3-21.8-18.3z"/><path fill="#4285f4" d="M46.2 28.5c9.8 0 17.7 7.9 17.7 17.7 0 4.3-1.6 8.3-4.2 11.4 0 0 13.9-16.6 27.5-32.7-5.6-10.8-15.3-19-27-22.7L32.6 34.8c3.3-3.8 8.1-6.3 13.6-6.3"/><path fill="#fbbc04" d="M46.2 63.8c-9.8 0-17.7-7.9-17.7-17.7 0-4.3 1.5-8.3 4.1-11.3l-28 33.3c4.8 10.6 12.8 19.2 21 29.9l34.1-40.5c-3.3 3.9-8.1 6.3-13.5 6.3"/><path fill="#34a853" d="M59.1 109.2c15.4-24.1 33.3-35 33.3-63 0-7.7-1.9-14.9-5.2-21.3L25.6 98c2.6 3.4 5.3 7.3 7.9 11.3 9.4 14.5 6.8 23.1 12.8 23.1s3.4-8.7 12.8-23.2"/></svg>`;
export function timelineReviewInvite(lang='th'){
 const en=lang==='en',t=(a,b)=>en?b:a;
 return `<section class="timeline-review-bar" id="timeline-review-top" aria-label="${t('รีวิว Little Paws','Review Little Paws')}"><span class="review-map-icon">${googleMapsMark}</span><p>${t('ประทับใจบ้านเรา?','Enjoying your little stay?')}<small>${t('ฝากรีวิวบน Google Maps ได้ที่นี่','Share your experience on Google Maps')}</small></p><a href="${googleReviewUrl}" target="_blank" rel="noopener noreferrer"><span class="review-stars" aria-hidden="true">★★★★★</span><span class="review-label">${t('เขียนรีวิว','Write a review')} ↗</span></a></section><a class="timeline-review-float" href="${googleReviewUrl}" target="_blank" rel="noopener noreferrer" aria-label="${t('เขียนรีวิว Little Paws บน Google Maps (เปิดแท็บใหม่)','Review Little Paws on Google Maps (opens a new tab)')}" hidden><span aria-hidden="true">☆</span>${t('รีวิวเรา','Review us')}</a>`;
}
export const timelineReviewCss=`
.google-maps-mark{display:block;width:22px;height:32px;flex:none}
body[data-journal] .timeline-review-bar{display:flex;align-items:center;gap:12px;padding:14px 18px;margin:0 0 20px;border:1px solid #ddc5a5;border-radius:18px;background:#fff9ed;color:#553820;box-shadow:0 4px 18px #4a291508}
.timeline-review-bar .review-map-icon{display:grid;place-items:center;flex:none;width:38px;height:44px;background:#fff;border-radius:11px}
body[data-journal] .timeline-review-bar p{flex:1;min-width:0;margin:0;font-size:14px;font-weight:600;line-height:1.6}
body[data-journal] .timeline-review-bar small{display:block;font-size:12px;font-weight:400;color:#745b46}
body[data-journal][data-customer-brand][data-theme] .timeline-review-bar>a{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:44px;flex:none;padding:10px 14px;border:1px solid #85582f;border-radius:12px;background:#fff3dc;color:#553820;font-size:13px;text-decoration:none;white-space:nowrap}
body[data-journal][data-customer-brand] .timeline-review-float{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));z-index:40;display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:10px 17px;border:1px solid #b9905c;border-radius:999px;background:#fff3dc;color:#553820;font-size:14px;font-weight:600;text-decoration:none;box-shadow:0 6px 24px #29180d30}
body[data-journal][data-customer-brand] .timeline-review-float[hidden]{display:none!important}
body[data-journal][data-customer-brand][data-theme] .timeline-review-bar>a .review-stars{color:#986119;font-size:17px;letter-spacing:2px;line-height:1.2}
body[data-journal][data-customer-brand][data-theme] .timeline-review-bar>a .review-label{color:#553820;font-size:12px;line-height:1.5}
.timeline-review-float>span{font-size:23px;line-height:1;color:#8a5e29}
body[data-journal] .timeline-review-float:focus-visible,body[data-journal] .timeline-review-bar>a:focus-visible{outline:3px solid #b58545;outline-offset:3px}
body[data-journal]:has(.timeline-review-float) main>footer{padding-bottom:100px}
.journal-review-link .google-maps-mark{width:17px;height:24px}
@media(max-width:420px){body[data-journal] .timeline-review-bar{padding:12px;gap:9px}body[data-journal] .timeline-review-bar p{font-size:13px}body[data-journal] .timeline-review-bar small{font-size:11px}body[data-journal][data-customer-brand][data-theme] .timeline-review-bar>a{padding:9px 11px;font-size:12px}}
@media(prefers-reduced-motion:no-preference){.timeline-review-float:not([hidden]){animation:review-float-in .2s ease-out}@keyframes review-float-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}}
@media print{.timeline-review-bar,.timeline-review-float{display:none!important}}
`;
