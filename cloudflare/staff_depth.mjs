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

/* Compact, consistently sized header tools and aligned mobile navigation. */
body.staff-app[data-theme] header.app-header .header-controls{display:flex;flex-wrap:nowrap;align-items:center;gap:8px;width:auto;min-width:0;flex:0 0 auto}
body.staff-app[data-theme] .header-controls :is(.header-icon-button,.care-notification-bell,.account-avatar){box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border-radius:14px;flex:none}
body.staff-app[data-theme] .header-controls .header-icon-button{border:1px solid #D9B98E;background:linear-gradient(140deg,#92613C,#80502D);color:#FFF8EF}
body.staff-app[data-theme] .header-controls .header-icon-button svg{width:22px;height:22px;flex:none}
body.staff-app[data-theme] .header-controls .account-menu{flex:none;margin:0}
@media(max-width:600px){
 body.staff-app[data-theme] header.app-header{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;padding:20px 16px 16px;gap:16px}
 body.staff-app[data-theme] header.app-header .brand{justify-self:center;justify-content:center;width:auto;margin:0;min-width:0;max-width:100%}
 body.staff-app[data-theme] header.app-header .brand>img{width:188px;max-width:65vw;height:auto;object-fit:contain}
 body.staff-app[data-theme] header.app-header .header-controls{margin:0;justify-content:center;justify-self:center;order:1}
 body.staff-app[data-theme] header.app-header .primary-nav{box-sizing:border-box;order:2;width:100%;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;margin:0;padding:14px 0 0;border-top:1px solid #D9B98E66}
 body.staff-app[data-theme] header.app-header .primary-nav>a{grid-column:span 3;align-self:stretch;box-sizing:border-box;min-width:0;min-height:44px;text-align:center;justify-content:center;padding:8px 4px;font-size:12px;line-height:1.45;white-space:normal;overflow-wrap:anywhere;border-radius:12px}
 body.staff-app[data-theme] header.app-header .primary-nav:has(>a:nth-child(7))>a:nth-child(n+5){grid-column:span 4}
 body.staff-app[data-theme] header.app-header .primary-nav:not(:has(>a:nth-child(6)))>a{grid-column:span 4}
 body.staff-app[data-theme] header.app-header .primary-nav:not(:has(>a:nth-child(6)))>a:nth-child(n+4){grid-column:span 6}
 body.staff-app[data-theme][data-staff-care-only="1"] header.app-header .primary-nav{display:none}
}

`;
