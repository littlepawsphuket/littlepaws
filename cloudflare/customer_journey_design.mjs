// Shared customer journey styling; no booking or membership calculations.
export const customerJourneyCss=`
body.customer-booking-entry main,body.booking-customer main{max-width:980px;padding:32px clamp(18px,4vw,48px) 64px}
body.customer-booking-entry,body.booking-customer{background:radial-gradient(ellipse at 90% 0%,#f0dfc8 0,transparent 48%),#faf7f0;color:#49301e}
body.customer-booking-entry header,body.booking-customer header{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:0 0 24px;border-bottom:1px solid #dfcbb3}
body.customer-booking-entry header img,body.booking-customer header img{width:160px;height:auto;object-fit:contain}
body.customer-booking-entry header strong,body.booking-customer header strong{font-size:0;flex-basis:auto;margin-right:auto}
body.customer-booking-entry h1,body.booking-customer h1{font-size:clamp(28px,4vw,42px);line-height:1.4;letter-spacing:-.025em;margin:32px 0 12px}
body.customer-booking-entry nav{display:grid;grid-template-columns:1fr 1fr;gap:20px}
body.customer-booking-entry nav>a{position:relative;padding:32px 28px;border:1px solid #e1cfb8;border-radius:24px;background:#fffcf7;box-shadow:0 12px 32px #67472b0a;line-height:1.85}
body.customer-booking-entry nav>a:before{content:'↗';display:grid;place-items:center;width:44px;height:44px;border:1px solid #dcc5a9;border-radius:50%;color:#80512e;margin-bottom:24px}
body.customer-booking-entry nav>a strong{font-size:23px;margin-bottom:10px}
body.booking-customer .booking-form,body.booking-customer .registration-step{background:#fffcf7;border:1px solid #e4d4c0;border-radius:24px;box-shadow:0 16px 42px #67472b08}
body.booking-customer .registration-step{padding:24px}
body.booking-customer .registration-step .booking-form{padding:0;border:0;box-shadow:none}
body.booking-customer .registration-steps{gap:8px;padding:10px;background:#f5ecdf;border-radius:18px;top:8px;box-shadow:0 6px 22px #67472b0a;margin:24px 0}
body.booking-customer .registration-steps button{background:transparent;border:0;color:#755b47;font-weight:600}
body.booking-customer .registration-steps [aria-current=step]{background:#80512e;color:#fffaf3;box-shadow:0 5px 14px #67472b20}
body.booking-customer .booking-date-group{background:#f8f2e9;border-color:#e5d6c4}
body.booking-customer .booking-date-group h2:before{content:'◷';margin-right:10px;color:#80512e}
body.booking-customer .booking-form .quote{background:#f4eadb;border:1px solid #d9bc96;padding:24px}
body.booking-customer .booking-form .quote strong{font-size:30px;color:#5c381e}
body.booking-customer .booking-summary{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0}
body.booking-customer .booking-summary div{padding:12px;border-radius:12px;background:#fffaf2;overflow-wrap:anywhere}
body.booking-customer .booking-summary dt{font-size:12px;color:#775f4c}
body.booking-customer .booking-summary dd{margin:5px 0 0;font-weight:600}
body.booking-customer .booking-form>.booking-submit{position:sticky;bottom:12px;z-index:1;background:#80512e;color:#fffaf3;border-color:#80512e;box-shadow:0 8px 22px #67472b22}
body.booking-customer .booking-form>.booking-submit:disabled{position:static;background:#e8dfd3;color:#6d5a49;border-color:#d9c9b7;box-shadow:none}
body.booking-customer .step-actions{position:sticky;bottom:8px;padding:10px;background:#fffcf7;border-radius:16px;z-index:1}
body.booking-customer .step-actions:empty{display:none}
body.booking-customer .secondary{background:#f5ecdf;color:#604329}
body.booking-customer :is(input,select,textarea):focus-visible{outline:2px solid #94653d;outline-offset:3px}
body.family-private main{max-width:1120px;padding:28px clamp(16px,3vw,36px) 48px}
body.family-private .family-topbar{padding:16px 0 24px;border-bottom:1px solid #dfcbb3;gap:16px;flex-wrap:wrap}
body.family-private .family-brand img{width:150px;height:auto;object-fit:contain}
body.family-private .family-brand>div{display:none}
body.family-private .family-hero{padding:28px;display:grid;grid-template-columns:1.2fr 1fr;gap:20px;text-align:left;border-radius:24px}
body.family-private .family-welcome h1{font-size:clamp(26px,3vw,38px);line-height:1.4;margin:12px 0}
body.family-private .family-hero-caption{font-size:15px}
body.family-private .family-hero>.family-action{justify-self:start;grid-column:1/-1;margin:0}
body.family-private .family-club-membership{margin:0;width:100%;align-self:center}
body.family-private .family-quick{position:sticky;top:0;z-index:3;padding:12px 4px;background:#faf7f0;gap:8px;border-bottom:1px solid #e5d5bf}
body.family-private .family-quick a{white-space:nowrap;border:1px solid #dfcbb3;border-radius:999px;padding:10px 16px;text-decoration:none;background:#fffaf3;color:#604329;min-height:44px}
body.family-private .family-section,body.family-private .family-live-timelines{padding:26px;border-radius:22px;margin:20px 0;box-shadow:0 10px 30px #60432906;scroll-margin-top:85px}
body.family-private .family-section h2,body.family-private .family-section>summary{font-size:clamp(20px,2.5vw,27px);line-height:1.5}
body.family-private details.family-section>summary{cursor:pointer;min-height:44px}
body.family-private .family-section{border:1px solid #e1cfb8;background:#fffcf7;color:#49301e}
body.family-private .family-live-timelines .family-action{width:auto;max-width:100%;padding-inline:22px}
body.family-private .family-section-label{display:none}
body.family-private .family-section>summary:before{content:none}
body.family-private details.family-section[open]>summary:before{content:none}
body.family-private .family-membership-overview{align-self:center;border:1px solid #dfcbb3;padding:16px;border-radius:16px}
body.family-private .family-membership-overview>summary{cursor:pointer;min-height:32px;font-size:15px}
body.family-private .family-membership-overview[open] .family-club-membership{margin-top:16px}
body.family-private .family-contact{padding:28px;border-radius:24px}
body.family-private.family-vip .family-quick{background:#2e2119;border-color:#77552e}
body.family-private.family-vip .family-quick a{background:#49301f;color:#fff1d5;border-color:#997143}
@media(min-width:800px){body.family-private #family-root{display:grid;grid-template-columns:1fr 1fr;gap:0 20px}body.family-private #family-root>*{grid-column:1/-1}body.family-private #family-wallet,body.family-private #family-passes{grid-column:auto;min-width:0}}
@media(max-width:600px){body.customer-booking-entry nav{grid-template-columns:1fr}body.customer-booking-entry main,body.booking-customer main{padding:20px 16px 40px}body.booking-customer .registration-step{padding:18px 14px}body.booking-customer header img,body.customer-booking-entry header img{width:140px}body.family-private .family-hero{grid-template-columns:1fr;padding:22px}body.family-private .family-section,body.family-private .family-live-timelines{padding:20px}body.family-private .family-toolbar{flex-wrap:wrap}body.booking-customer .booking-summary{grid-template-columns:1fr}}
@media(prefers-reduced-motion:no-preference){body.customer-booking-entry nav>a,body.booking-customer button,body.family-private .family-action{transition:background .2s ease,box-shadow .2s ease,transform .2s ease}body.customer-booking-entry nav>a:hover{transform:translateY(-3px);box-shadow:0 16px 36px #67472b14}}
`;
export const modernJournalCss=`
@media screen{
body[data-journal][data-customer-brand] main{max-width:1040px}
body[data-journal][data-customer-brand] main>header.timeline-header{padding:24px;border-radius:24px}
body[data-journal][data-customer-brand] .journal-cover{display:grid;grid-template-columns:180px minmax(0,1fr);align-items:stretch;border-radius:22px}
body[data-journal][data-customer-brand] .journal-cover:not(:has(>a)){display:block}
body[data-journal][data-customer-brand] .journal-cover:not(:has(>a)) .journal-cover-meta{padding-left:0;min-height:0}
body[data-journal][data-customer-brand] .journal-cover>a{display:block;min-height:100%;overflow:hidden}
body[data-journal][data-customer-brand] .journal-cover-photo{height:100%;min-height:220px;max-height:320px;width:100%;object-fit:cover}
body[data-journal][data-customer-brand][data-theme] .journal-cover-text{padding:24px}
body[data-journal][data-customer-brand] .journal-cover h2{font-size:clamp(22px,3vw,32px);line-height:1.45;margin:10px 0}
body[data-journal][data-customer-brand] .journal-cover-line{display:none}
body[data-journal][data-customer-brand] .journal-cover-meta{margin-bottom:10px}
body[data-journal][data-customer-brand] .journal-cover-actions{margin-top:18px;gap:10px;flex-wrap:wrap}
body[data-journal][data-customer-brand] .journal-cover-actions :is(a,button){min-height:44px;padding:10px 16px;font-size:14px}
body[data-journal] .journal-event,body[data-journal] .journal-day-note{animation:none;opacity:1;transform:none}
body[data-journal][data-customer-brand] .journal-actions>a{display:inline-flex;align-items:center;padding:10px 16px;min-height:44px;border:1px solid #b79870;border-radius:12px;background:#f6ead6;color:#5c381e;text-decoration:none;font-size:14px}
body[data-journal][data-customer-brand] .journal-days{padding:12px;border-radius:16px;gap:8px}
body[data-journal][data-customer-brand] .journal-stories{margin:20px 0}
body[data-journal][data-customer-brand] .journal-heading h2{font-size:24px}
body[data-journal][data-customer-brand] .journal-story-strip img{height:90px}
body[data-journal][data-customer-brand] .journal-story-strip>a{width:90px}
body[data-journal][data-customer-brand] .journal-postcard{margin:20px 0}
@media(max-width:600px){body[data-journal][data-customer-brand] .journal-cover{display:block;position:relative}body[data-journal][data-customer-brand] .journal-cover>a{position:absolute;left:18px;top:18px;width:64px;height:64px;min-height:0;border-radius:16px}body[data-journal][data-customer-brand] .journal-cover-photo{height:64px;min-height:0;max-height:64px}body[data-journal][data-customer-brand] .journal-cover-meta{padding-left:80px;min-height:64px;align-items:center}body[data-journal][data-customer-brand][data-theme] .journal-cover-text{padding:18px 16px}body[data-journal][data-customer-brand] .journal-cover-meta>small{display:none}body[data-journal][data-customer-brand] .journal-cover h2{font-size:21px}body[data-journal][data-customer-brand] .journal-cover-text>p{font-size:14px}body[data-journal][data-customer-brand] .journal-cover-text>span{font-size:12px}body[data-journal][data-customer-brand] .journal-cover-actions{display:grid;grid-template-columns:1fr}body[data-journal][data-customer-brand] .journal-cover-actions :is(a,button){text-align:center}body[data-journal][data-customer-brand] .timeline-header-actions{gap:8px}}
}
`;
