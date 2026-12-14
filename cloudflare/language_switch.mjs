// One compact target-language control, matching the public homepage.
const attr=v=>String(v??'').replaceAll('&amp;','&').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function languageSwitch(language,href,{className='',staff=false}={}){
 const target=language==='en'?'th':'en';
 return `<a class="lp-language ${attr(className)}" href="${attr(href)}" lang="${target}" hreflang="${target}" aria-label="${target==='en'?'Switch to English':'เปลี่ยนเป็นภาษาไทย'}"${staff?` data-ui-language="${target}"`:''}>${target.toUpperCase()}</a>`;
}
export const languageSwitchCss=`
html body a.lp-language{box-sizing:border-box;display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 auto;width:auto!important;min-width:44px!important;max-width:none!important;min-height:44px!important;margin:0!important;padding:0 10px!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;text-decoration:none!important;font-family:inherit;font-size:13px!important;font-weight:500;line-height:1.2;letter-spacing:.02em;color:var(--lp-language-ink,inherit)!important;white-space:nowrap;touch-action:manipulation}
html body a.lp-language:hover{text-decoration:underline!important;text-underline-offset:5px}
html body a.lp-language:focus-visible{outline:2px solid currentColor;outline-offset:2px;border-radius:6px!important}
.timeline-brand-row{--lp-language-ink:var(--header-ink,#FFF8EF)}.family-toolbar{--lp-language-ink:var(--club-ink,#4A2915)}body.family-vip .family-toolbar{--lp-language-ink:var(--vip-linen,#EFE9DF)}
html body.staff-app .header-controls nav.language-switch{display:flex;align-items:center;justify-content:center;order:0;flex:0 0 44px!important;width:44px!important;min-width:44px!important;max-width:44px!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;color:var(--brand-espresso,#4A2915)}
@media(max-width:640px){html body a.lp-language{font-size:12px!important}}
`;
