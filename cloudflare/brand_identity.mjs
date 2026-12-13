import {vipSignatureCss} from './vip_signature.mjs';
// Approved brand colours. All production UI and generated customer cards derive
// their presentation here; membership eligibility and financial rules stay separate.
export const warmNatural=Object.freeze({ink:'#4a2915',action:'#80502d',gold:'#c58b48',border:'#e6c6a0',page:'#f4e5d1',surface:'#fff8ef',muted:'#71523d',goldLight:'#f0d9b8',goldDark:'#80502d'});
export const pawsVip=Object.freeze({ink:'#29180f',action:'#563626',gold:'#d4af37',border:'#b8860b',page:'#fff4d9',surface:'#fff8ef',muted:'#79614b',goldLight:'#f9e28a',goldDark:'#b8860b',highlight:'#ffe69a'});
export const brandVersion='royal-chocolate-20261210';
const vars=p=>`--brand-espresso:${p.ink};--brand-walnut:${p.action};--brand-honey:${p.gold};--brand-caramel:${p.border};--brand-linen:${p.page};--brand-vanilla:${p.surface};--brand-muted:${p.muted};--brand-gold-light:${p.goldLight};--brand-gold-dark:${p.goldDark};--brand-highlight:${p.highlight||p.goldLight};`;
export const brandVariablesCss=`:root{${vars(warmNatural)}${vars(pawsVip).replaceAll("--brand-","--vip-")}}body.family-vip,body.rewards-vip-timeline,[data-membership-theme=vip]{${vars(pawsVip)}}`;
export const brandLogoCss=`
/* The image is the supplied wordmark, including its original paw and slogan. */
body .brand>img[src*="little-paws-logo"],body .brand>img[src*="brand/logo"],body.family-private .family-brand>img,body .timeline-brand>img,body .wordmark>img{width:178px;height:92px;object-fit:contain;flex:none;border-radius:0;background:transparent;padding:0}
body .brand-title,body[data-public-club] .brand>span,.masthead .wordmark>span,.family-brand>div,.timeline-brand>div{display:none}
body .timeline-brand{min-width:0}.timeline-brand img{background:transparent;padding:0;box-sizing:border-box}
body .family-brand{padding-bottom:0;border-bottom:0}
body[data-public-club] .site-header .brand>img{width:164px;height:84px}
body[data-public-club] .site-footer .brand>img{width:225px;height:116px;background:transparent;padding:0}
body .family-topbar{align-items:center}
/* Transparent original artwork; adapt ink only on dark surfaces. */
body img:is([src*="little-paws-logo"],[src*="brand/logo"]){background:transparent}
body[data-customer-brand] .timeline-header .timeline-brand>img,body[data-public-club] .site-footer .brand>img,body[data-public-club] .profile-preview .preview-top>img,body .hero .brand>img[src*="brand/logo"]{background:transparent;padding:0;filter:brightness(0) invert(1)}

@media(max-width:560px){body.family-private .family-brand>img,body .timeline-brand>img,body .wordmark>img{width:152px;height:78px}.staff-app header.app-header .brand>img{width:168px;height:86px}body[data-public-club] .site-header .brand>img{width:146px;height:75px}}
`;
export const staffBrandCss=brandVariablesCss+`
body.staff-app[data-theme],body[data-theme].staff-app{--lp-accent:var(--brand-walnut);--lp-page:var(--brand-linen);--lp-soft:var(--brand-caramel);--lp-border:var(--brand-caramel);--lp-surface:var(--brand-vanilla);--lp-ink:var(--brand-espresso);--brand-teal:var(--brand-walnut);--brand-brown:var(--brand-espresso);--accent:var(--brand-walnut);--season-card:var(--brand-vanilla);--season-border:var(--brand-caramel);--brand-soft:var(--brand-linen);--line:var(--brand-caramel);--ink:var(--brand-espresso);--page:var(--brand-linen);--wash:var(--brand-linen);background:var(--brand-linen);color:var(--brand-espresso)}
body.staff-app[data-theme] :is(h1,h2,h3,h4){color:var(--brand-espresso)}
body.staff-app[data-theme] header.app-header{background:var(--brand-vanilla);border-bottom:1px solid var(--brand-caramel);box-shadow:none}
body.staff-app[data-theme] :is(.card,.intake-details,.customer-directory-card,.reservation-card,.stat,dialog,.account-menu-panel){background:var(--brand-vanilla);border-color:var(--brand-caramel);box-shadow:0 5px 18px #4a291508}
body.staff-app[data-theme] #staff-banner{background:linear-gradient(115deg,var(--brand-vanilla),var(--brand-linen));border-color:var(--brand-caramel)}
body.staff-app[data-theme] #staff-landscape,body.staff-app[data-theme] #staff-banner .season-motion{display:none}
body.staff-app[data-theme] #staff-banner .screen-heading{color:var(--brand-espresso);text-shadow:none}
body.staff-app[data-theme] #staff-banner .screen-heading p{color:var(--brand-muted)}
body.staff-app[data-theme] :is(input,select,textarea){background:var(--brand-vanilla);color:var(--brand-espresso);border-color:color-mix(in srgb,var(--brand-walnut) 60%,var(--brand-caramel));accent-color:var(--brand-walnut)}
body.staff-app[data-theme] button:not([aria-pressed=false]):not(.secondary):not(.text-button):not(.danger):not(.calendar-booking):not(.calendar-event):not(.care-heart):not([role=tab]):not(.care-comment-like):not(.care-notification-item){background-color:var(--brand-walnut);border-color:var(--brand-walnut);color:var(--brand-vanilla)}
/* Composite primary buttons keep their labels and supporting text on the same readable surface. */
body.staff-app[data-theme] button:not([aria-pressed=false]):not(.secondary):not(.text-button):not(.danger):not(.calendar-booking):not(.calendar-event):not(.care-heart):not([role=tab]):not(.care-comment-like):not(.care-notification-item) :is(p,small,strong,h2,h3){color:inherit;opacity:1}
body.staff-app[data-theme] .staff-subnav button[aria-pressed=false]{background:var(--brand-vanilla);color:var(--brand-espresso);border:1px solid var(--brand-caramel);box-shadow:none}
body.staff-app[data-theme] button.text-button{background:transparent;color:var(--brand-espresso);border:0;border-radius:0;box-shadow:none;text-align:start}
body.staff-app[data-theme] :is(button.secondary,.primary-nav a,.language-switch a){background:var(--brand-vanilla);color:var(--brand-espresso);border-color:var(--brand-caramel)}
body.staff-app[data-theme] :is(.primary-nav a[aria-current=page],.language-switch a[aria-current=true],button[aria-selected=true],button[aria-pressed=true]:not(.care-heart)){background:var(--brand-walnut);color:var(--brand-vanilla);border-color:var(--brand-walnut)}
body.staff-app[data-theme] .rewards .rewards-overview article:nth-child(2),body.staff-app[data-theme] .lp-rewards-view .lp-card.vip{background:linear-gradient(130deg,${pawsVip.ink},${pawsVip.action})!important;color:${pawsVip.page}!important;border-color:${pawsVip.gold}!important}
body.staff-app[data-theme] .lp-card.vip :is(h1,h2,h3,.lp-tier,.lp-value,.lp-eyebrow){color:${pawsVip.gold}!important}
body.staff-app[data-theme] .dashboard-pet-portrait{display:inline-flex;flex:none;flex-direction:column;align-items:center;gap:5px;width:64px;align-self:flex-start;padding-top:6px}
body.staff-app[data-theme] .dashboard-vip-photo{position:relative;display:block;width:64px;height:64px;flex:none}
body.staff-app[data-theme] .dashboard-vip-photo .dog-avatar{width:64px;height:64px;margin:0;border:2px solid var(--vip-honey);box-shadow:0 0 0 1px var(--vip-gold-dark)}
body.staff-app[data-theme] .dashboard-vip-crown{position:absolute;right:-6px;top:-9px;display:grid;place-items:center;width:25px;height:25px;border-radius:50%;border:1px solid var(--vip-honey);background:var(--vip-matte);color:var(--vip-gold-light);pointer-events:none}
body.staff-app[data-theme] .dashboard-vip-crown svg{width:18px;height:18px}
body.staff-app[data-theme] .dashboard-vip-label{display:block;width:64px;padding:3px 2px;text-align:center;white-space:nowrap;font-size:10px;font-weight:650;line-height:1.4;letter-spacing:.02em;border-radius:6px;border:1px solid var(--vip-honey);background:var(--vip-matte);color:var(--vip-gold-light)}
body.staff-app[data-theme] .site-footer{background:var(--brand-vanilla);color:var(--brand-espresso);border-top:1px solid var(--brand-caramel)}
body.staff-app[data-theme] :is(button,a,input,select,textarea):focus-visible{outline:2px solid var(--brand-walnut);outline-offset:3px}
`+brandLogoCss+vipSignatureCss;
