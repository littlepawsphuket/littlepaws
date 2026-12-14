// Staff workspace surfaces share the Google sign-in page's warm, quiet depth.
export const staffDepthCss=`
body.staff-app[data-theme]{--staff-surface:linear-gradient(155deg,#FFFCF7 0%,#FFF8EF 70%,#FBF1E4 100%);--staff-line:#D9B98E;--staff-shadow:0 14px 38px #4A291510,0 3px 10px #4A291507;--staff-inset:inset 0 1px 0 #FFFFFFE0,inset 0 0 0 5px #FFF8EF70;background:radial-gradient(ellipse at 50% 0%,#FFFAF2 0%,#F7ECDD 44%,#F1DFC7 100%)!important;background-attachment:fixed;color:#4A2915}
body.staff-app[data-theme] header.app-header{box-sizing:border-box;max-width:1220px;margin:18px auto 20px;padding:20px 24px;background:var(--staff-surface)!important;border:1px solid var(--staff-line)!important;border-radius:26px;box-shadow:var(--staff-shadow),var(--staff-inset);gap:18px}
body.staff-app[data-theme] .primary-nav{gap:6px}
body.staff-app[data-theme] .primary-nav a{border:1px solid transparent;background:transparent;color:#4A2915;border-radius:14px;padding:10px 14px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;transition:background .18s,box-shadow .18s}
body.staff-app[data-theme] .primary-nav a[aria-current=page]{background:linear-gradient(135deg,#92613C,#80502D)!important;color:#FFF8EF!important;border-color:#A77B51;box-shadow:0 5px 12px #4A29151A,inset 0 1px 0 #FFFFFF26}
body.staff-app[data-theme] #staff-banner{box-sizing:border-box;max-width:1220px;margin:0 auto 24px;min-height:140px;border:1px solid #DFC5A5!important;border-radius:24px;background:linear-gradient(115deg,#FFF8EF,#F4E5D1)!important;box-shadow:0 9px 24px #4A291508,inset 0 1px 0 #FFFFFFE6;overflow:hidden}
body.staff-app[data-theme] :is(main>.card,main>section.card,.dashboard>.card,#dashboard>.card,#stays>article,.boarding-list>article,.customer-result,.staff-care-home){background:var(--staff-surface)!important;border:1px solid var(--staff-line)!important;border-radius:24px;box-shadow:var(--staff-shadow),inset 0 1px 0 #FFFFFFE6}
body.staff-app[data-theme] .staff-care-home{padding:28px;margin-bottom:22px}.staff-care-home h1{margin-top:0;line-height:1.4}.staff-care-home p{color:#785C47}
body.staff-app[data-theme] :is(.sp-wrap,.rewards)>:is(section,article,.card){box-shadow:var(--staff-shadow),inset 0 1px 0 #FFFFFFE6;border-color:var(--staff-line);border-radius:24px}
body.staff-app[data-theme] :is(.calendar-toolbar,#customer-filters,.report-filters){background:var(--staff-surface)!important;border:1px solid #DFC5A5!important;border-radius:22px;box-shadow:0 8px 24px #4A291508,inset 0 1px 0 #FFFFFFE6}
body.staff-app[data-theme] dialog{background:var(--staff-surface)!important;border:1px solid var(--staff-line)!important;border-radius:26px;box-shadow:0 26px 80px #29180F33,inset 0 0 0 6px #FFF8EF80;color:#4A2915}
body.staff-app[data-theme] dialog::backdrop{background:#29180F55;backdrop-filter:blur(4px)}
body.staff-app[data-theme] :is(input,select,textarea){box-shadow:inset 0 2px 4px #4A291506,0 1px 0 #FFFFFFB3;border-radius:12px}
body.staff-app[data-theme] :is(input,select,textarea):focus-visible{outline:2px solid #A57843;outline-offset:3px}
body.staff-app[data-theme] button:not(.text-button):not(.care-heart):not(.care-comment-like):not(.calendar-booking):not(.calendar-event){border-radius:14px;box-shadow:0 4px 10px #4A291512,inset 0 1px 0 #FFFFFF26;transition:box-shadow .18s,transform .18s}
body.staff-app[data-theme] button:disabled{box-shadow:none;transform:none}
body.staff-app[data-theme] .site-footer{background:transparent!important;border-top:1px solid #D9B98E80;color:#785C47}
@media(hover:hover) and (pointer:fine){body.staff-app[data-theme] .primary-nav a:hover{background:#E6C6A033}body.staff-app[data-theme] button:not(:disabled):not(.text-button):not(.care-heart):not(.calendar-booking):not(.calendar-event):hover{box-shadow:0 7px 16px #4A29151B;transform:translateY(-1px)}}
@media(max-width:1260px){body.staff-app[data-theme] header.app-header,body.staff-app[data-theme] #staff-banner{margin-inline:18px}}
@media(max-width:600px){body.staff-app[data-theme] header.app-header{margin:12px 12px 16px;padding:18px 16px;border-radius:23px;gap:14px}body.staff-app[data-theme] #staff-banner{margin:0 12px 18px;border-radius:21px;min-height:124px}body.staff-app[data-theme] .primary-nav{gap:4px;justify-content:center}body.staff-app[data-theme] .primary-nav a{padding:9px 10px;font-size:13px}body.staff-app[data-theme] main{padding-inline:12px}body.staff-app[data-theme] .staff-care-home{padding:24px 20px}body.staff-app[data-theme] dialog{border-radius:23px}body.staff-app[data-theme]{background-attachment:scroll}}
@media(prefers-reduced-motion:reduce){body.staff-app[data-theme] :is(button,.primary-nav a){transition:none!important;transform:none!important}}

/* Two clear desktop rows; one scrollable mobile navigation rail. */
body.staff-app[data-theme] header.app-header{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;padding:20px 24px 14px;gap:16px 24px}
body.staff-app[data-theme] header.app-header .brand{grid-column:1;grid-row:1;justify-content:flex-start;min-width:0;width:auto;margin:0}
body.staff-app[data-theme] header.app-header .brand>img{width:184px;height:auto;max-width:100%;object-fit:contain}
body.staff-app[data-theme] header.app-header .header-controls{grid-column:2;grid-row:1;display:flex;flex-wrap:nowrap;align-items:center;justify-content:flex-end;gap:8px;width:auto;min-width:0;margin:0;order:0}
body.staff-app[data-theme] .header-controls :is(.header-icon-button,.care-notification-bell,.account-avatar){box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border-radius:14px;flex:none}
body.staff-app[data-theme] .header-controls .header-icon-button{border:1px solid #D9B98E;background:linear-gradient(140deg,#92613C,#80502D);color:#FFF8EF}
body.staff-app[data-theme] .header-controls .header-icon-button svg{width:22px;height:22px;flex:none}
body.staff-app[data-theme] .header-controls .account-menu{flex:none;margin:0}
body.staff-app[data-theme] header.app-header .primary-nav{box-sizing:border-box;grid-column:1/-1;grid-row:2;order:0;display:flex;flex-wrap:nowrap;align-items:stretch;justify-content:stretch;gap:6px;width:100%;min-width:0;margin:0;padding:14px 0 0;border-top:1px solid #D9B98E66}
body.staff-app[data-theme] header.app-header .primary-nav>a{flex:1 1 0;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:9px;box-sizing:border-box;min-width:0;min-height:48px;padding:10px 12px;border-radius:13px;line-height:1.4;font-size:14px;white-space:nowrap;overflow-wrap:normal;text-align:center}
body.staff-app[data-theme] header.app-header .primary-nav>a>svg{width:19px;height:19px;flex:none;opacity:.8}
body.staff-app[data-theme] header.app-header .primary-nav>a[aria-current=page]>svg{opacity:1}
/* Banner spacing must use its own container, never viewport-wide gutters. */
body.staff-app[data-theme] #staff-banner{display:grid;grid-template-columns:minmax(0,1fr) 180px;align-items:center;gap:28px;padding:24px 32px!important;min-height:130px;width:auto}
body.staff-app[data-theme] #staff-banner .screen-heading{position:relative;width:auto;min-width:0;max-width:none;margin:0;padding:0;flex:none;text-shadow:none}
body.staff-app[data-theme] #staff-banner .screen-heading h1{margin:0 0 8px;font-size:clamp(23px,2.2vw,30px);line-height:1.35;white-space:normal;word-break:normal;overflow-wrap:normal}
body.staff-app[data-theme] #staff-banner .screen-heading p{margin:0;max-width:760px;font-size:15px;font-weight:500;line-height:1.65;white-space:normal;word-break:normal;overflow-wrap:normal}
body.staff-app[data-theme] #staff-banner .season-mascot{position:relative;width:180px;max-width:100%;height:auto;align-self:center;justify-self:end;grid-column:2;grid-row:1}
@media(max-width:1024px){body.staff-app[data-theme] header.app-header .primary-nav{justify-content:flex-start;overflow-x:auto;overscroll-behavior-inline:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#D9B98E transparent;scroll-padding-inline:4px}body.staff-app[data-theme] header.app-header .primary-nav>a{flex:0 0 auto;flex-direction:column;min-width:80px;min-height:64px;font-size:13px;gap:6px;padding:8px 12px}body.staff-app[data-theme] header.app-header .primary-nav>a>svg{width:20px;height:20px}}
@media(max-width:760px){
 body.staff-app[data-theme] header.app-header{grid-template-columns:minmax(0,1fr) auto;padding:16px 14px 10px;gap:12px;margin-inline:12px;border-radius:22px}
 body.staff-app[data-theme] header.app-header .brand>img{width:124px;height:auto}
 body.staff-app[data-theme] header.app-header .header-controls{gap:4px}
 body.staff-app[data-theme] header.app-header .primary-nav{display:flex;justify-content:flex-start;gap:5px;overflow-x:auto;overscroll-behavior-inline:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#D9B98E transparent;padding:10px 0 5px;scroll-padding-inline:4px}
 body.staff-app[data-theme] header.app-header .primary-nav>a{flex:0 0 auto;flex-direction:column;gap:6px;min-width:80px;min-height:64px;padding:8px 12px;font-size:12px;white-space:nowrap}
 body.staff-app[data-theme] header.app-header .primary-nav>a>svg{width:20px;height:20px}
 body.staff-app[data-theme] #staff-banner{grid-template-columns:minmax(0,1fr) 96px;gap:14px;min-height:116px;padding:22px 20px!important;margin-inline:12px}
 body.staff-app[data-theme] #staff-banner .screen-heading h1{font-size:22px;margin-bottom:6px}
 body.staff-app[data-theme] #staff-banner .screen-heading p{font-size:13px;line-height:1.6}
 body.staff-app[data-theme] #staff-banner .season-mascot{width:96px}
}
@media(max-width:380px){
 body.staff-app[data-theme] header.app-header{grid-template-columns:minmax(0,1fr);justify-items:center;gap:10px}
 body.staff-app[data-theme] header.app-header .brand{grid-column:1;grid-row:1;justify-self:center}
 body.staff-app[data-theme] header.app-header .brand>img{width:142px}
 body.staff-app[data-theme] header.app-header .header-controls{grid-column:1;grid-row:2;justify-self:center}
 body.staff-app[data-theme] header.app-header .primary-nav{grid-row:3}
 body.staff-app[data-theme] #staff-banner{grid-template-columns:minmax(0,1fr) 68px;padding:18px 16px!important;gap:10px}
 body.staff-app[data-theme] #staff-banner .season-mascot{width:68px}
 body.staff-app[data-theme] #staff-banner .screen-heading h1{font-size:20px}
}
body.staff-app[data-theme][data-staff-care-only="1"] header.app-header .primary-nav{display:none}
`;
