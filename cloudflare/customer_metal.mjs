export const customerMetalCss=`
/* Customer-only metallic details. Animation runs once on entry or on interaction. */
body[data-public-club]{background:radial-gradient(ellipse at 70% 0,var(--customer-surface) 0,transparent 55%),var(--customer-ivory)}
body[data-public-club] .site-header{background:color-mix(in srgb,var(--customer-ivory) 92.94%,transparent);backdrop-filter:blur(12px);border-bottom-color:color-mix(in srgb,var(--customer-rose) 50.2%,transparent)}
body[data-public-club] .dark{background:radial-gradient(ellipse at 90% 0,color-mix(in srgb,var(--brand-walnut) 25%,transparent),transparent 60%),linear-gradient(130deg,var(--customer-charcoal),var(--customer-deep));color:var(--customer-ivory)}
body[data-public-club] .dark:not(footer){border-top:1px solid var(--customer-rose);border-bottom:1px solid var(--customer-rose)}
body[data-public-club] .membership-card.vip,body[data-public-club] .profile-preview{border:1px solid transparent;background:linear-gradient(125deg,var(--customer-charcoal),var(--customer-deep)) padding-box,linear-gradient(115deg,var(--customer-rose-dark),var(--customer-rose-light) 30%,var(--customer-rose) 60%,var(--customer-rose-light) 80%,var(--customer-rose-dark)) border-box}
body[data-public-club] .membership-card.member{border:1px solid transparent;background:linear-gradient(var(--customer-surface),var(--customer-ivory)) padding-box,linear-gradient(115deg,var(--customer-rose-dark),var(--customer-rose-light),var(--customer-rose)) border-box}
body[data-public-club] .button{border:1px solid transparent;background:linear-gradient(var(--customer-deep),var(--customer-deep)) padding-box,linear-gradient(115deg,var(--customer-rose-dark),var(--customer-rose-light),var(--customer-rose)) border-box}
body[data-public-club] .button.outline{background:transparent;color:var(--customer-charcoal);border:1px solid var(--customer-rose-dark)}
body[data-public-club] .dark .button{background:var(--customer-rose-light);color:var(--customer-charcoal);border-color:var(--customer-rose)}
body[data-public-club] .dark .button.outline{background:transparent;color:var(--customer-ivory);border-color:var(--customer-rose)}
body[data-public-club] .pass-visual{border-color:var(--customer-rose);box-shadow:0 15px 35px color-mix(in srgb,var(--customer-charcoal) 7.06%,transparent)}
body[data-public-club] .site-header.has-depth{box-shadow:0 5px 20px color-mix(in srgb,var(--customer-charcoal) 3.92%,transparent)}
body[data-public-club] .hero-image{border-bottom:1px solid var(--customer-rose)}
body[data-public-club] .hero-copy:after{content:'';display:block;height:1px;margin-top:28px;background:linear-gradient(90deg,var(--customer-rose-dark),var(--customer-rose-light),color-mix(in srgb,var(--customer-rose) 0.0%,transparent));transform-origin:left}
body[data-public-club] .journal-grid>a,body[data-public-club] .portrait-grid figure,body[data-public-club] .service{transition:transform 220ms ease,box-shadow 220ms ease}
body[data-public-club] .journal-grid img,body[data-public-club] .portrait-grid img{transition:transform 450ms ease}
body[data-public-club] :is(.journal-grid>a,.portrait-grid figure):focus-within img{transform:scale(1.015)}
body[data-public-club] .club-moment-enter{animation:club-moment-enter 500ms ease both}
body[data-customer-brand] .family-hero,body[data-customer-brand] .family-contact{background-size:100% 100%,200% 100%}
@media(hover:hover) and (prefers-reduced-motion:no-preference){
 body[data-public-club] :is(.journal-grid>a,.portrait-grid figure):hover{transform:translateY(-4px)}
 body[data-public-club] :is(.journal-grid>a,.portrait-grid figure):hover img{transform:scale(1.025)}
 body[data-public-club] .button:hover{box-shadow:0 4px 18px color-mix(in srgb,var(--customer-charcoal) 8.24%,transparent);transform:translateY(-1px)}
}
@media(prefers-reduced-motion:no-preference){
 body[data-public-club] .button:active{transform:scale(.985)}
 body[data-public-club] .journal-grid>a:active{transform:scale(.992)}
 body[data-public-club] .hero h1{animation:club-moment-enter 500ms both}
 body[data-public-club] .hero .tagline{animation:club-moment-enter 550ms 90ms both}
 body[data-public-club] .hero-image img{animation:club-photo-open 800ms both}
 body[data-public-club] .hero-copy:after{animation:club-gold-draw 800ms 180ms both}
 body[data-public-club] .membership-card.club-moment-enter{animation:club-moment-enter 500ms both,club-metal-glint 1200ms 200ms both;background-size:100% 100%,220% 100%}
 body[data-customer-brand] .family-hero{animation:club-metal-glint 1200ms both}
 @keyframes club-moment-enter{from{opacity:.45;transform:translateY(12px)}to{opacity:1;transform:none}}
 @keyframes club-photo-open{from{opacity:.65;transform:scale(1.025)}to{opacity:1;transform:scale(1)}}
 @keyframes club-gold-draw{from{transform:scaleX(.05);opacity:.3}to{transform:scaleX(1);opacity:1}}
 @keyframes club-metal-glint{from{background-position:0 0,100% 0}to{background-position:0 0,0 0}}
}
@media(prefers-reduced-motion:reduce){body[data-public-club] *,body[data-public-club] *:before,body[data-public-club] *:after{animation:none!important;transition:none!important;transform:none!important;scroll-behavior:auto!important}}
body[data-public-club] .membership-card.vip{background:linear-gradient(125deg,var(--vip-espresso),var(--vip-walnut));color:var(--vip-linen);border-color:var(--vip-honey)}
body[data-public-club] .membership-card.vip :is(h3,p,li,small){color:var(--vip-linen)}
body[data-public-club] .membership-card.vip :is(.eyebrow,em){color:var(--vip-honey)}
`;
