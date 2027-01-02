// Presentation tokens only. Membership rights and exported card snapshots are unchanged.
export const themePalettes=Object.freeze({
 classic:{accent:'#785a3d',page:'#fbf8f1',soft:'#f5ead8',border:'#dfcfb5',surface:'#fffdf8',ink:'#493a2e'},
 christmas:{accent:'#145e48',page:'#f4f8f5',soft:'#f1faf7',border:'#b4d2c8',surface:'#fcfffd',ink:'#293e34'},
 valentine:{accent:'#922f5f',page:'#fff5f8',soft:'#fff4f8',border:'#ecc0cf',surface:'#fffafd',ink:'#4c3040'},
 halloween:{accent:'#573568',page:'#fbf5fa',soft:'#fff4e6',border:'#e0bbab',surface:'#fffaf5',ink:'#423249'},
 songkran:{accent:'#125c89',page:'#f2fbfb',soft:'#edfbff',border:'#a4d8df',surface:'#fcffff',ink:'#28434b'},
 buddhist:{accent:'#885320',page:'#fffaf1',soft:'#fff9eb',border:'#e5c994',surface:'#fffdf7',ink:'#4b3b27'},
 japan:{accent:'#8d3448',page:'#fcf6fa',soft:'#fff3f6',border:'#e1bac7',surface:'#fffafd',ink:'#4c3340'},
});
export const themeTokensCss=Object.entries(themePalettes).map(([name,p])=>`body[data-theme="${name}"]{--lp-accent:${p.accent};--lp-page:${p.page};--lp-soft:${p.soft};--lp-border:${p.border};--lp-surface:${p.surface};--lp-ink:${p.ink}}`).join('\n');
export const presentationThemeCss=themeTokensCss+`
body.staff-app{--brand-teal:var(--lp-accent,#785a3d);--accent:var(--lp-accent,#785a3d);--season-card:var(--lp-soft,#f5ead8);--season-border:var(--lp-border,#dfcfb5);--brand-soft:var(--lp-soft,#f5ead8);--line:var(--lp-border,#dfcfb5);--ink:var(--lp-ink,#493a2e);--wash:var(--lp-soft,#f5ead8);color:var(--lp-ink,#493a2e)}
.staff-app[data-theme=classic] .primary-nav a[aria-current=page]{background:var(--lp-soft);color:var(--lp-accent)}
.staff-app[data-theme=classic] #staff-banner{background:linear-gradient(110deg,#f5ead8,#fffaf0,#eddfc9);border-color:var(--lp-border)}
.staff-app .rewards :is(article,section,form),.staff-app .sp-panel{border-color:var(--lp-border);background:var(--lp-surface)}
.staff-app .rewards .rewards-overview article{background:var(--lp-soft)!important;border-color:var(--lp-border)!important}
.staff-app .rewards .rewards-overview article:nth-child(2){background:#193f33!important;color:#e6cc91!important;border-color:#cfb57c!important}
.staff-app .rewards .lp-rewards-view{border:0;background:none;padding:0}
.staff-app .lp-rewards-view{--lp-ink:var(--ink,#493a2e);--lp-card-bg:var(--lp-soft,#f5ead8);--lp-card-border:var(--lp-border,#dfcfb5);--lp-progress:var(--lp-accent,#bea06b);--lp-wallet-start:var(--lp-surface,#fbf2e3);--lp-wallet-end:var(--lp-soft,#e9d6b8)}
.staff-app .lp-rewards-view .lp-card:not(.vip),.staff-app .lp-rewards-view .lp-pass{background:var(--lp-card-bg)!important;border-color:var(--lp-card-border)!important;color:var(--lp-ink)!important}
.staff-app .lp-rewards-view .lp-wallet:not(.vip){background:radial-gradient(ellipse at 100% 0,#ffffff55,transparent 65%),linear-gradient(125deg,var(--lp-wallet-start),var(--lp-wallet-end))!important}
.staff-app .lp-rewards-view .lp-card:not(.vip) .lp-eyebrow{color:var(--lp-accent)}
.staff-app .sp-read-metrics>div,.staff-app .sp-booking-summary>div{background:var(--lp-soft);color:var(--lp-ink)}
.staff-app .sp-notice{background:var(--lp-soft);color:var(--lp-ink);border-color:var(--lp-border)}
.staff-app .sp-workspace-tabs button[aria-pressed=false],.staff-app .sp-pet-choices button[aria-pressed=false]{background:var(--lp-soft);color:var(--lp-accent);border:1px solid var(--lp-border)}
.staff-app .sp-wrap #stay-pass-status{background:var(--lp-soft);color:var(--lp-ink)}
.staff-app .sp-form :is(input,select,textarea){border-color:var(--lp-border);color:var(--lp-ink)}
.staff-app .customer-directory-card p,.staff-app .record-dog-photos figcaption{color:var(--lp-ink)}
/* Keep compact money values inside their cards, including Safari at phone widths. */
.staff-app .stats.lp-finance-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:14px;min-width:0;align-items:stretch}
.staff-app .lp-finance-stats>.stat{min-width:0;max-width:100%;padding:20px;margin:0}
.staff-app .lp-finance-stats>.stat strong{display:block;max-width:100%;font-size:clamp(22px,2.6vw,30px);line-height:1.35;white-space:normal;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.staff-app .lp-finance-stats>.stat small{display:block;font-size:14px;line-height:1.5;margin-bottom:10px}
.staff-app .lp-finance-stats>.finance-gross{grid-column:1/-1;background:linear-gradient(110deg,#fffaf2,#f8e9d3);border:1px solid #d8b58c}
.staff-app .lp-finance-stats>.finance-gross strong{color:#754421;margin-bottom:8px}
.staff-app .lp-finance-stats>.finance-gross small:last-child{margin:0;font-size:13px}
.staff-app .dashboard-finance{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
.staff-app .dashboard-finance>.card,.staff-app .dashboard-finance #finance-toolbar{min-width:0;margin:0}
.staff-app .stay-due-group{margin-top:10px;border-top:1px solid #dcc5a5;padding-top:8px;font-size:16px;overflow-wrap:anywhere}
.staff-app .stay-due-group summary{padding:12px 0;cursor:pointer;color:#805130;font-weight:600}
.staff-app .stay-due-item{display:grid;gap:6px;padding:14px;background:#fff9ef;color:#513528;border-radius:16px;margin:8px 0;font-size:15px}
.staff-app .stay-due-item button{justify-self:start}
.staff-app .stay-due-item .due-payment{min-width:0;border-top:1px solid #dcc5a5;padding-top:10px}
.staff-app .due-payment .record-payment-form{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.staff-app .due-payment :is(input,label){min-width:0;max-width:100%;width:100%;box-sizing:border-box}
.staff-app .overview-net strong{display:block;font-size:clamp(28px,4vw,40px);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.staff-app .overview-amounts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:12px 0}
.staff-app .overview-amounts dt{font-size:14px}.staff-app .overview-amounts dd{margin:3px 0 0;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.staff-app .overview-breakdown,.staff-app .overview-forecast{display:grid;gap:12px;min-width:0}
.staff-app .overview-breakdown{align-items:start}
.staff-app .overview-breakdown>.card,.staff-app .overview-forecast>.card{margin:0;min-width:0;padding:16px;color:#493a2e;background:#fffdf9;border:1px solid #dfd2c2;border-radius:16px}
.staff-app .overview-expenses h2,.staff-app .overview-month h3{margin:0 0 6px}
.staff-app .overview-expenses p{margin:4px 0}
.staff-app .overview-expense-row{padding:5px 0}
.staff-app .overview-expense-row>div:first-child{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:12px;overflow-wrap:anywhere}
.staff-app .overview-expense-share{height:3px;background:#f2e9dd;margin-top:3px;border-radius:3px;overflow:hidden}
.staff-app .overview-expense-share>div{height:100%}
.staff-app .overview-service-counts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-variant-numeric:tabular-nums}
.staff-app .overview-service-counts>div{display:flex;flex-direction:column;gap:5px}
.staff-app .overview-service-counts>div+div{border-inline-start:1px solid #dfd2c2;padding-inline-start:10px}
.staff-app .overview-service-counts dt{font-size:14px;line-height:1.4;overflow-wrap:anywhere}
.staff-app .overview-service-counts dd{margin:auto 0 0;font-size:22px;font-weight:700;overflow-wrap:anywhere}
.staff-app .overview-forecast>.overview-forecast-summary{padding:clamp(16px,2.5vw,28px);background:#fbefdc;border-color:#c9a77c;border-top:4px solid #79553a}
.staff-app .overview-forecast-summary h2{margin:0}
.staff-app .overview-forecast-summary p{margin:6px 0}
.staff-app .overview-forecast-summary .overview-amounts{border-top:1px solid #d7bea0;padding-top:12px;margin-bottom:0}
.staff-app .overview-forecast-summary dd{font-size:clamp(22px,2.8vw,34px);font-weight:750}
.staff-app .overview-month .overview-amounts{margin-bottom:0}
@media(min-width:800px){.staff-app .overview-breakdown{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}}
@media(max-width:600px){.staff-app .overview-amounts{grid-template-columns:minmax(0,1fr);gap:6px}.staff-app .overview-amounts>div{display:flex;justify-content:space-between;gap:12px;align-items:baseline}.staff-app .overview-amounts dd{text-align:end}}
.staff-app .lp-forecast-month{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 14px;min-width:0;align-items:baseline}
.staff-app .lp-forecast-month>*{min-width:0;overflow-wrap:anywhere}.staff-app .lp-forecast-month>:nth-child(n+3){grid-column:1/-1}
.staff-app #stays[data-screen=dashboard]>.lp-section-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));overflow:visible}
.staff-app #stays[data-screen=dashboard]>.lp-section-tabs [role=tab]{white-space:normal;min-width:0;max-width:100%;height:100%;line-height:1.45;padding:10px 6px;font-size:14px;text-align:center;justify-content:center}
.staff-app #stays[data-screen=customers]>.lp-directory-stats,.staff-app #stays[data-screen=customers]>.lp-pagination,.staff-app #stays[data-screen=customers]>small{grid-column:1/-1}
@media(min-width:700px){.staff-app .lp-forecast-month{grid-template-columns:repeat(4,minmax(0,1fr))}.staff-app .lp-forecast-month>:nth-child(n+3){grid-column:auto}}
@media(max-width:560px){.staff-app .stats.lp-finance-stats{grid-template-columns:minmax(0,1fr)}.staff-app .lp-finance-stats>.stat{padding:18px 20px}.staff-app #stays[data-screen=dashboard]>.lp-section-tabs [role=tab]{font-size:13px}}
/* The selected seasonal palette also applies to the authenticated family portal. */
body.family-private:not([data-theme=classic]){--club-paper:var(--lp-page);--club-surface:var(--lp-surface);--club-ink:var(--lp-ink);--club-deep:var(--lp-accent);--club-deep2:var(--lp-accent);--club-line:var(--lp-border);--club-tint:var(--lp-soft);--club-gold:#fff3df;--family-action-bg:var(--lp-accent)}
body.family-private.family-vip:not([data-theme=classic]){--club-deep:#133d30;--club-deep2:#20513e;--club-gold:#e6cd94}
body.family-private:not([data-theme=classic]) #family-wallet .lp-wallet:not(.vip){background:radial-gradient(ellipse at 100% 0,#ffffff66,transparent 65%),linear-gradient(125deg,var(--lp-surface),var(--lp-soft));color:var(--lp-ink);border-color:var(--lp-border)}
body.family-private:not([data-theme=classic]) #family-wallet .lp-wallet:not(.vip) .lp-value,body.family-private:not([data-theme=classic]) #family-wallet .lp-wallet:not(.vip) .lp-points-heading{color:var(--lp-accent)}
body.family-private:not([data-theme=classic]) .lp-digital-grid .lp-card:not(.vip){background:var(--lp-soft);color:var(--lp-ink);border-color:var(--lp-border)}
body[data-theme]:not([data-theme=classic]) .timeline-header:not(.is-vip){--header-ink:var(--lp-ink);--header-gold:var(--lp-accent);--header-line:var(--lp-border);--header-fill:var(--lp-accent);background:linear-gradient(125deg,var(--lp-surface),var(--lp-soft));border-color:var(--lp-border)}
body[data-theme]:not([data-theme=classic]) .timeline-header:not(.is-vip) .timeline-tier{background:var(--lp-soft);color:var(--lp-accent)}
body[data-theme]:not([data-theme=classic]) .rewards-identity:not(.vip){background:var(--lp-soft);border-color:var(--lp-border);color:var(--lp-ink)}
`;
