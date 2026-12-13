import {vipSignatureCss} from './vip_signature.mjs';
import {warmNatural,pawsVip,brandVariablesCss,brandLogoCss} from './brand_identity.mjs';
import {customerMetalCss} from './customer_metal.mjs';
// Compatibility names remain for existing components; approved colours live centrally.
const colours=p=>({ivory:p.page,surface:p.surface,charcoal:p.ink,deep:p.action,rose:p.gold,roseLight:p.goldLight,roseDark:p.goldDark,line:p.border,muted:p.muted,soft:p.border});
export const customerColors=Object.freeze(colours(warmNatural));
export const vipCustomerColors=Object.freeze(colours(pawsVip));
const c=customerColors;
export const customerPaletteCss=brandVariablesCss+`
:root,body{--customer-ivory:var(--brand-linen);--customer-surface:var(--brand-vanilla);--customer-charcoal:var(--brand-espresso);--customer-deep:var(--brand-walnut);--customer-rose:var(--brand-honey);--customer-rose-light:var(--brand-gold-light);--customer-rose-dark:var(--brand-gold-dark);--customer-line:var(--brand-caramel);--customer-muted:var(--brand-muted);--customer-soft:var(--brand-caramel);--forest:var(--brand-espresso);--deep:var(--brand-walnut);--ivory:var(--brand-linen);--gold:var(--brand-gold-light);--brown:var(--brand-walnut);--white:var(--brand-vanilla);--line:var(--brand-caramel);--muted:var(--brand-muted);--paper:var(--brand-linen);--ink:var(--brand-espresso);--green:var(--brand-walnut)}
body[data-public-club]{background:var(--customer-ivory);color:var(--customer-charcoal)}
body[data-public-club] .button{border-color:var(--customer-rose)}
body[data-public-club] .button.outline{border-color:var(--customer-rose-dark)}
body[data-public-club] .membership-card{border-color:var(--customer-rose)}
body[data-public-club] .membership-card:after{border-color:color-mix(in srgb,var(--customer-rose-light) 18.82%,transparent)}
body[data-public-club] .profile-preview{background:var(--customer-deep);border-color:var(--customer-rose)}
body[data-public-club] .dark .eyebrow,body[data-public-club] .dark .membership-card.vip em{color:var(--customer-rose-light)}
body[data-public-club] .dark .membership-card.member .eyebrow{color:var(--customer-rose-dark)}
body[data-public-club] .dark .section-intro,body[data-public-club] .dark .section-heading>p:last-child{color:var(--customer-ivory)}
body[data-public-club] .mobile-actions{border-top-color:var(--customer-rose)}
body[data-public-club] .mobile-actions a{border-right-color:color-mix(in srgb,var(--customer-rose) 34.9%,transparent)}
body[data-public-club] .profile-preview :is(h3,p,small,span){color:var(--customer-ivory)}
.auth-panel{background:var(--customer-surface);border-color:var(--customer-line);box-shadow:0 5px 22px color-mix(in srgb,var(--customer-charcoal) 2.35%,transparent)}
.auth-panel input{background:var(--customer-surface);color:var(--customer-charcoal)}
.action.primary:hover{background:var(--customer-deep)}
body[data-customer-brand][data-theme]{--lp-forest:var(--customer-charcoal);--lp-gold:var(--customer-rose-light);--lp-cream:var(--customer-soft);--lp-ink:var(--customer-charcoal)}
body[data-customer-brand].family-private :is(.family-hero,.family-contact){border:1px solid transparent;background:linear-gradient(125deg,var(--customer-charcoal),var(--customer-deep)) padding-box,linear-gradient(135deg,var(--customer-rose-dark),var(--customer-rose-light),var(--customer-rose)) border-box;color:var(--customer-ivory)}
body[data-customer-brand].family-private .family-hero:after{border-color:color-mix(in srgb,var(--customer-rose-light) 18.82%,transparent)}
body[data-customer-brand].family-private .family-club-membership{border-color:color-mix(in srgb,var(--customer-rose) 50.2%,transparent)}
body[data-customer-brand].family-private .family-brand,body[data-customer-brand].family-private .family-login{border-color:var(--customer-line)}
body[data-customer-brand].family-private :is(.family-row,.family-quick a){border-color:var(--customer-line)}
body[data-customer-brand].family-private :is(input,select,textarea){border-color:var(--customer-line);background:var(--customer-surface);color:var(--customer-charcoal)}
body[data-customer-brand].family-private .family-photo-empty{background:var(--customer-soft);color:var(--customer-rose-dark)}
body[data-customer-brand].family-private .lp-rewards-view{--lp-forest:var(--customer-charcoal);--lp-gold:var(--customer-rose-light);--lp-cream:var(--customer-soft);--lp-ink:var(--customer-charcoal)}
body[data-customer-brand].family-private .lp-rewards-view .lp-wallet{background:var(--customer-surface);border-color:var(--customer-line);box-shadow:none}
body[data-customer-brand].family-private .lp-rewards-view .lp-card.vip{background:var(--customer-charcoal);color:var(--customer-ivory);border-color:var(--customer-rose)}
body[data-customer-brand].family-private .lp-rewards-view .vip :is(.lp-eyebrow,.lp-tier,.lp-value){color:var(--customer-rose-light)}
body[data-customer-brand].family-private #family-wallet .lp-card.lp-wallet{background:var(--customer-surface);color:var(--customer-charcoal)}
body[data-customer-brand].family-private #family-wallet .lp-wallet .lp-value{color:var(--customer-charcoal)}
body[data-customer-brand].family-private .lp-rewards-view progress::-webkit-progress-value{background:var(--customer-rose-dark)}
body[data-customer-brand].family-private .lp-rewards-view progress::-moz-progress-bar{background:var(--customer-rose-dark)}
body[data-customer-brand].family-private :is(.family-experience,.experience-care-group,.experience-notice){background:var(--customer-surface);border-color:var(--customer-line)}
body[data-customer-brand].family-private .experience-tabs button[aria-selected=false]{background:var(--customer-soft);color:var(--customer-charcoal);border-color:var(--customer-line)}
body[data-customer-brand].family-private .experience-notice[data-unread=true]{border-inline-start-color:var(--customer-rose-dark)}
body[data-customer-brand].family-private :is(.experience-empty,.experience-notice small){color:var(--customer-muted)}
body[data-customer-brand].family-private .experience-bell small{background:var(--customer-rose-dark);color:var(--customer-surface)}
body[data-customer-brand].family-private .experience-tabs button[aria-selected=true]{background:var(--customer-charcoal);color:var(--customer-ivory);border-color:var(--customer-rose)}
body[data-customer-brand].family-private :is(.experience-tabs button,.experience-card,.experience-empty,.experience-report){border-color:var(--customer-line)}
body[data-customer-brand].family-private :is(button,.family-action){border-color:var(--customer-rose);color:var(--customer-ivory)}
body[data-customer-brand].family-private .family-toolbar :is(a,button){color:var(--customer-charcoal);border-color:var(--customer-line)}
body[data-customer-brand].family-private .experience-tabs button[aria-selected=false]{color:var(--customer-charcoal);border-color:var(--customer-line)}
body[data-customer-brand].family-private #family-wallet .lp-card.lp-wallet{border-color:var(--customer-line)}
body[data-customer-brand].family-private #care-photo-viewer{background:var(--customer-charcoal);border-color:var(--customer-rose);color:var(--customer-ivory)}
body[data-customer-brand].family-private .family-hero :is(h1,h2){color:var(--customer-ivory)}
body[data-customer-brand].family-private .family-contact h2{color:var(--customer-rose-light)}
body[data-customer-brand].family-private .family-contact a{color:var(--customer-rose-light);border-color:var(--customer-rose)}

body[data-public-club] .membership-card.vip{background:linear-gradient(125deg,var(--vip-espresso),var(--vip-walnut));color:var(--vip-linen);border-color:var(--vip-honey)}
body[data-public-club] .membership-card.vip :is(h3,p,li,small){color:var(--vip-linen)}
body[data-public-club] .membership-card.vip :is(.eyebrow,em){color:var(--vip-honey)}
body[data-customer-brand] :is(.action.primary,.family-action){background-color:var(--brand-walnut)}

body[data-customer-brand].family-private #family-wallet .lp-card.lp-wallet.vip{background:linear-gradient(125deg,var(--customer-charcoal),var(--customer-deep));color:var(--customer-ivory);border-color:var(--customer-rose)}
body[data-customer-brand].family-private #family-wallet .lp-wallet.vip :is(.lp-value,.lp-eyebrow,.lp-points-heading){color:var(--customer-rose-light)}
body[data-customer-brand].family-private #family-wallet .lp-wallet.vip .lp-points-footer{color:var(--customer-ivory)}
`+customerMetalCss+brandLogoCss+vipSignatureCss;
