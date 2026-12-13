// Presentation only. Scoped to existing VIP flags; never changes eligibility.
export const vipSignatureCss=`
:root{--vip-gold-foil:linear-gradient(115deg,var(--vip-gold-dark) 0%,var(--vip-honey) 18%,var(--vip-highlight) 35%,var(--vip-honey) 52%,var(--vip-gold-light) 70%,var(--vip-gold-dark) 100%);--vip-matte:linear-gradient(135deg,var(--vip-espresso),var(--vip-walnut) 62%,var(--vip-espresso));--vip-double-ring:inset 0 0 0 6px var(--vip-espresso),inset 0 0 0 7px color-mix(in srgb,var(--vip-honey) 55%,transparent)}
body.family-private.family-vip,body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline{background:var(--vip-espresso);color:var(--vip-linen)}
body[data-customer-brand].family-private.family-vip :is(.family-hero,.family-contact),body[data-customer-brand][data-journal][data-theme] .timeline-header.is-vip,body[data-public-club] .membership-card.vip{background:var(--vip-matte);color:var(--vip-linen);border:1px solid var(--vip-honey);box-shadow:var(--vip-double-ring),0 12px 30px #140b0620}
body[data-customer-brand].family-private.family-vip :is(.virtual-card,.virtual-points),body[data-customer-brand].family-private.family-vip #family-wallet .lp-card.lp-wallet.vip,body[data-customer-brand].family-private.family-vip #family-passes .lp-card.lp-pass{background:var(--vip-matte)!important;color:var(--vip-linen)!important;border:1px solid var(--vip-honey)!important;box-shadow:var(--vip-double-ring)}
body[data-customer-brand].family-private.family-vip :is(.virtual-card,.family-hero) h3,body[data-customer-brand].family-private.family-vip .family-welcome h1,body[data-customer-brand].family-private.family-vip #family-wallet .lp-wallet.vip .lp-value,body[data-customer-brand].family-private.family-vip #family-passes :is(h3,.lp-value),body[data-customer-brand][data-journal][data-theme] .timeline-header.is-vip h1,body[data-public-club] .membership-card.vip h3{background:var(--vip-gold-foil);background-clip:text;-webkit-background-clip:text;color:var(--vip-highlight);-webkit-text-fill-color:transparent}
body[data-customer-brand].family-private.family-vip :is(.virtual-card small,.virtual-tier,.virtual-edition,.family-club-tier,.family-club-valid),body[data-customer-brand].family-private.family-vip #family-wallet .lp-wallet.vip :is(.lp-eyebrow,.lp-points-heading),body[data-customer-brand].family-private.family-vip #family-passes :is(p,.lp-eyebrow,.lp-muted,small){color:var(--vip-gold-light)}
body[data-customer-brand].family-private.family-vip .virtual-card-bottom{border-color:color-mix(in srgb,var(--vip-honey) 45%,transparent)}
body[data-customer-brand].family-private.family-vip .virtual-card::after{content:'LP';font:180px/1 Georgia,serif;top:48px;right:10px;width:auto;height:auto;border:0;border-radius:0;box-shadow:none;color:var(--vip-honey);opacity:.055}
body[data-customer-brand].family-private.family-vip :is(.virtual-card::before,.family-club-membership){border-color:color-mix(in srgb,var(--vip-honey) 55%,transparent)}
body[data-customer-brand].family-private.family-vip .family-section>h2,body[data-customer-brand].family-private.family-vip .family-section>summary{color:var(--vip-gold-light)}
body[data-customer-brand].family-private.family-vip :is(.family-quick a,.family-row>a,.family-row h3,.family-row>.lp-muted,.family-booking-dates span){color:var(--vip-linen)}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline :is(.journal-heading h2,.journal-heading>span,.journal-stories>.journal-muted,main>footer){color:var(--vip-linen)}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline :is(.journal-event,.journal-postcard,.journal-favorites,.journal-day-note,.journal-loading){color:var(--vip-espresso)}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline .journal-day-note{background:var(--vip-vanilla)}
body[data-customer-brand].family-private.family-vip :is(.family-toolbar a,.family-toolbar button,.family-footer,.family-section-label,.family-empty,.family-status,.virtual-details,.virtual-status){color:var(--vip-linen)}
body[data-customer-brand].family-private.family-vip :is(.family-pet-card,.family-booking,.family-record,.family-experience,.family-pass,.experience-card){color:var(--vip-espresso)}
body[data-customer-brand].family-private.family-vip :is(.family-toolbar button,.family-toolbar a){background:transparent;border-color:var(--vip-honey)}
body[data-customer-brand].family-private.family-vip :is(.family-pet-card,.family-photo,.family-pet-photo),body[data-customer-brand][data-journal][data-theme] .timeline-header.is-vip :is(.timeline-avatar,.pet-avatar,.timeline-portrait){border-color:var(--vip-honey);box-shadow:0 0 0 2px var(--vip-espresso),0 0 0 3px var(--vip-gold-dark)}
body[data-customer-brand].family-private.family-vip progress::-webkit-progress-value,body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline progress::-webkit-progress-value{background:var(--vip-gold-foil)!important}
body[data-customer-brand].family-private.family-vip progress::-moz-progress-bar,body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline progress::-moz-progress-bar{background:var(--vip-gold-foil)!important}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline :is(.journal-stories-head h2,.journal-day-heading,.journal-day-summary,.journal-day-summary h3,.journal-stories-head p,.journal-stories-head small){color:var(--vip-linen)}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline nav.journal-days{background:color-mix(in srgb,var(--vip-espresso) 96%,transparent);border-color:var(--vip-honey)}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline nav.journal-days a{background:var(--vip-walnut);color:var(--vip-linen);border-color:var(--vip-gold-dark)}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline nav.journal-days a[aria-current]{background:var(--vip-gold-foil);color:var(--vip-espresso);border-color:var(--vip-honey)}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline .journal-event time{background:var(--vip-gold-light);color:var(--vip-espresso);font-weight:600;font-variant-numeric:tabular-nums;border:1px solid var(--vip-honey)}
/* Inline SVG keeps the gold marker clear without emoji or remote image assets. */
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline .journal-event:before{display:none}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline .journal-paw-marker{display:block;position:absolute;left:-29px;top:24px;width:22px;height:24px;color:var(--vip-gold-light);pointer-events:none}
body[data-customer-brand][data-journal][data-theme].rewards-vip-timeline .journal-paw-marker svg{display:block;width:100%;height:100%}
/* A foil fill uses only the alpha of the original supplied wordmark. */
body[data-customer-brand].family-private.family-vip :is(.family-brand,.virtual-brand),body[data-customer-brand][data-journal][data-theme] .timeline-header.is-vip .timeline-brand{position:relative}
body[data-customer-brand].family-private.family-vip :is(.family-brand,.virtual-brand)>img,body[data-customer-brand][data-journal][data-theme] .timeline-header.is-vip .timeline-brand>img{opacity:0}
body[data-customer-brand].family-private.family-vip :is(.family-brand,.virtual-brand)::before,body[data-customer-brand][data-journal][data-theme] .timeline-header.is-vip .timeline-brand::before{content:'';position:absolute;inset:0;max-width:178px;background:var(--vip-gold-foil);mask:url('/family/brand/logo.png?v=royal-chocolate-20261210') left center/contain no-repeat;-webkit-mask:url('/family/brand/logo.png?v=royal-chocolate-20261210') left center/contain no-repeat;pointer-events:none}
body[data-customer-brand].family-private.family-vip .virtual-brand::before{max-width:128px}
body[data-customer-brand].family-private.family-vip .family-brand::before{max-width:178px}
.virtual-edition{font:10px/1.5 system-ui,sans-serif;letter-spacing:.16em;margin-top:-10px}
body[data-membership-theme=vip][data-customer-brand]{background:var(--vip-espresso);color:var(--vip-linen)}
body[data-membership-theme=vip][data-customer-brand] :is(h1,header strong,header a){color:var(--vip-gold-light)}
body[data-membership-theme=vip][data-customer-brand] .booking-form{background:var(--vip-vanilla);color:var(--vip-espresso);border-color:var(--vip-honey)}
body.staff-app .lp-vip-badge{background:var(--vip-matte);color:var(--vip-gold-light);border:1px solid var(--vip-honey)}
body.staff-app[data-theme] .lp-rewards-view .lp-card.vip{background:var(--vip-matte)!important;color:var(--vip-linen)!important;border:1px solid var(--vip-honey)!important;box-shadow:var(--vip-double-ring)}
body.staff-app[data-theme] .lp-rewards-view .lp-card.vip :is(.lp-tier,.lp-value){background:var(--vip-gold-foil);background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent}
body.staff-app[data-theme] .lp-rewards-view .lp-card.vip progress::-webkit-progress-value{background:var(--vip-gold-foil)}
/* Supporting copy on dark VIP cards must not inherit the light-page muted ink. */
body.staff-app[data-theme] .lp-rewards-view .lp-card.vip :is(p,small,.lp-muted,.lp-caption,.lp-facts strong),body[data-customer-brand].family-private .lp-rewards-view .lp-card.vip :is(p,small,.lp-muted,.lp-caption,.lp-facts strong),body[data-customer-brand].family-private #family-wallet .lp-wallet.vip :is(p,small,.lp-muted,.lp-caption,.lp-facts strong){color:var(--vip-linen);opacity:1}
@media(forced-colors:active){body .virtual-brand>img,body .family-brand>img,body .timeline-brand>img{opacity:1!important}body .virtual-brand::before,body .family-brand::before,body .timeline-brand::before{display:none!important}body :is(.virtual-card h3,.family-welcome h1,.timeline-header h1){-webkit-text-fill-color:currentColor!important;background:none!important}}
`;
// Standalone image/PDF presentation: no remote fonts, scripts or assets added.
export const vipSignatureExportCss=`
.wallet-card.vip-signature{background:linear-gradient(135deg,var(--vip-espresso),var(--vip-walnut),var(--vip-espresso));color:var(--vip-linen);border:3px solid var(--vip-honey);box-shadow:inset 0 0 0 12px var(--vip-espresso),inset 0 0 0 14px var(--vip-gold-dark)}
.wallet-card.vip-signature :is(h1,h2,h3,.hero-number){background:linear-gradient(115deg,var(--vip-gold-dark),var(--vip-highlight),var(--vip-honey),var(--vip-gold-light));background-clip:text;-webkit-background-clip:text;color:var(--vip-gold-light);-webkit-text-fill-color:transparent}
.wallet-card.vip-signature :is(.eyebrow,.membership-mark,.size,.validity,.contact,.summary-row,.statement-footer,.statement-footer p,footer){color:var(--vip-linen);border-color:var(--vip-honey)}
.wallet-card.vip-signature :is(.balances>div,.summary-row,.details,.statement section){border-color:var(--vip-gold-dark)}
.wallet-card.vip-signature .brand-lockup img{background:transparent;filter:brightness(0) saturate(100%) invert(80%) sepia(64%) saturate(494%) hue-rotate(350deg) brightness(105%) contrast(94%)}
.wallet-card.vip-signature :is(.thanks,.balance-note){background:#ffffff08;color:var(--vip-linen)}
.wallet-card.vip-signature .spent,.wallet-card.vip-signature .available{background:linear-gradient(100deg,var(--vip-gold-dark),var(--vip-gold-light),var(--vip-honey))}
.wallet-card.vip-signature .balances>div{background:#ffffff06}
.wallet-card.vip-signature :is(.card-bottom,.card-bottom strong){color:var(--vip-linen)}
.wallet-card.vip-signature .reserved{background:var(--vip-gold-dark)}
.wallet-card.vip-signature .pet-photos img{border:3px solid var(--vip-honey);box-shadow:0 0 0 3px var(--vip-espresso),0 0 0 4px var(--vip-gold-dark)}
`;
