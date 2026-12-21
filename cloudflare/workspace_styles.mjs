// Shared finish for directory, administration, finance and reporting workspaces.
export const workspaceCss = `
.staff-app .record-dog-photos{display:flex;flex-wrap:wrap;gap:14px;margin:16px 0;max-width:100%}
.staff-app .record-dog-photos:empty{display:none}
.staff-app .record-dog-photos figure{margin:0;width:84px;min-width:0;text-align:center}
.staff-app .record-dog-photos img{display:block;width:76px;height:76px;margin:0 auto 6px;border-radius:18px;object-fit:cover;border:1px solid var(--season-border,#c8ded4);background:var(--season-card,#f4faf6)}
.staff-app .record-dog-photos figcaption{font-size:13px;line-height:1.4;overflow-wrap:anywhere;color:var(--ink)}
.staff-app .customer-directory-card>.record-dog-photos{flex-basis:100%;flex-grow:0;margin:0}

.staff-app #stays[data-screen=customers]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.staff-app #stays>.customer-directory-card{display:flex;align-items:center;flex-wrap:wrap;gap:16px;margin:0;padding:24px;min-width:0}
.staff-app .customer-directory-card>div{flex:1;min-width:0}
.staff-app .customer-directory-card .directory-phone{display:inline-flex;align-items:center;gap:8px;max-width:100%;min-height:40px;overflow-wrap:anywhere;color:var(--brand-teal);font-weight:600;font-variant-numeric:tabular-nums;text-decoration:none}
.staff-app .customer-directory-card a.directory-phone:hover{text-decoration:underline}
.staff-app .customer-family-link{margin:12px 0;padding:0 16px;border:1px solid var(--season-border,#dec5a6);border-radius:16px;min-width:0;overflow-wrap:anywhere}
.staff-app .customer-family-link summary{cursor:pointer;padding:14px 0;font-weight:600}
.staff-app .customer-family-link>div{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);padding-bottom:16px}
.staff-app .customer-family-link label:has(input[type=checkbox]){display:flex;align-items:center;gap:10px;min-height:42px}
.staff-app .customer-family-link input[type=checkbox]{width:20px;height:20px;flex:none}
.staff-app .customer-family-link :is(input,button){max-width:100%;box-sizing:border-box;white-space:normal}
.staff-app .customer-family-link p:empty{display:none}
.staff-app .customer-directory-card h2{font-size:20px;overflow-wrap:anywhere;margin:0}
.staff-app .customer-directory-card p{margin:5px 0 0;color:#687c71}
.staff-app .customer-directory-card>.customer-booking-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,135px),1fr));gap:9px;flex:0 0 100%}
.staff-app .customer-booking-actions button{margin:0!important;min-height:44px;padding:9px 6px;white-space:normal}

.staff-app .customer-initial{width:56px;height:56px;display:grid;place-items:center;flex:none;font-size:25px;font-weight:700;color:var(--brand-teal);background:var(--season-card,#edf7f0);border:1px solid var(--season-border,#c8ded4);border-radius:18px}
.staff-app #customer-detail>h2,.staff-app #ledger-editor>h2{margin:0 65px 22px 0;font-size:20px}
.staff-app #customer-detail>#close-customer,.staff-app #ledger-editor>#ledger-close{position:absolute;top:18px;right:18px;margin:0;background:var(--season-card,#edf7f0);color:var(--brand-teal)}
.staff-app .customer-profile-heading h3{font-size:25px;margin:0}
.staff-app .customer-section-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:24px 0 12px}
.staff-app .customer-section-heading h3{margin:0}
.staff-app .customer-dog-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.staff-app .customer-dog-grid>.customer-dog-card{margin:0;padding:18px;min-width:0}
.staff-app .customer-dog-card>.customer-dog-photo{width:92px;height:92px;object-fit:cover;border-radius:20px;margin-bottom:12px}
.staff-app .customer-dog-card h4{font-size:20px;margin:0 0 8px}
.staff-app .customer-dog-card p{font-size:14px;line-height:1.7;overflow-wrap:anywhere}
.staff-app .customer-dog-card .photo-actions{gap:8px;margin:14px 0 0}
.staff-app .customer-dog-card .photo-actions button{font-size:13px;padding:8px 12px;min-height:42px;background:var(--season-card,#edf7f0);color:var(--brand-teal)}
.staff-app .customer-dog-card .record-actions{padding-top:12px;border-top:1px solid var(--season-border,#c8ded4)}
.staff-app .customer-dog-card .record-actions button{font-size:13px;padding:8px 12px}
.staff-app .customer-history{margin-top:28px;padding-top:20px;border-top:1px solid var(--season-border,#c8ded4)}
.staff-app .customer-history>article{padding:16px;margin:12px 0;box-shadow:none}
.staff-app .customer-history h4{margin:0 0 8px}
.staff-app #customer-content>form>label:has(textarea){grid-column:1/-1}
.staff-app #customer-content>form>button[type=submit]{grid-column:1/-1}
.staff-app .settings-workspace{padding:24px!important}
.staff-app .settings-workspace>.settings-menu{display:flex;flex-wrap:wrap;gap:6px;padding:6px;border:1px solid var(--season-border,#c8ded4);background:var(--season-card,#edf7f0);border-radius:16px;margin-bottom:24px}
.staff-app .settings-workspace>.settings-menu button{flex:1;min-width:115px;margin:0;border-radius:12px;box-shadow:none}
.staff-app .settings-workspace>.settings-menu button[aria-pressed=false]{background:transparent}
.staff-app .settings-panel{padding:4px 0 24px;margin-bottom:18px;border-bottom:1px solid var(--season-border,#c8ded4)}
.staff-app .settings-panel>h2{font-size:23px;margin:0 0 14px}
.staff-app .settings-panel>p{color:#687c71;line-height:1.7;margin-bottom:18px}
.staff-app .settings-panel form{gap:16px;align-items:end}
.staff-app .settings-panel form>label{flex:1 1 220px;min-width:0}
.staff-app .settings-panel :is(input,select){width:100%;box-sizing:border-box;min-width:0}
.staff-app .settings-panel form>p{flex-basis:100%;margin:0;color:#687c71;font-size:14px}
.staff-app .settings-panel form>button[type=submit]{margin:0}
.staff-app .settings-rate-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-bottom:4px}
.staff-app .settings-rate{padding:20px;gap:12px;background:white;border-radius:16px;box-shadow:0 4px 14px #163d2608}
.staff-app .settings-rate h3{font-size:18px}
.staff-app .settings-rate>p{font-size:13px;color:#687c71}
.staff-app .settings-rate label{font-size:14px;gap:6px}
.staff-app .settings-tools{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:18px 0 4px}
.staff-app .settings-tool{display:flex;align-items:center;gap:14px;min-height:86px;margin:0;padding:20px;text-align:start;text-decoration:none;border:1px solid var(--season-border,#c8ded4);border-radius:16px;background:var(--season-card,#f7fcf8);color:var(--brand-teal);box-shadow:0 3px 10px #163d2608;font-weight:700}
.staff-app .settings-tool svg{width:26px;height:26px;flex:none}
.staff-app .settings-tool:hover{box-shadow:0 7px 20px #163d2615;transform:translateY(-1px)}
.staff-app .settings-list-row{gap:14px;padding:16px 0;margin-top:8px}
.staff-app .settings-list-row .settings-menu{gap:8px;margin:0}
.staff-app .settings-list-row button{margin:0}
.staff-app .settings-workspace>button{margin:0 0 24px;background:var(--season-card,#edf7f0);color:var(--brand-teal)}
.staff-app .theme-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;width:100%}
.staff-app .theme-options button{border:2px solid transparent!important;display:grid;justify-items:start;gap:12px;background:white!important;color:var(--ink)!important;padding:12px;margin:0;box-shadow:0 3px 12px #163d260a}
.staff-app .theme-options button[aria-pressed=true]{border-color:var(--brand-teal)!important}
.staff-app .theme-options span{display:block;width:100%;height:60px;border-radius:10px;background:linear-gradient(135deg,#e5f4e9,#fff7e7)}
.staff-app .theme-options [data-theme=christmas] span{background:linear-gradient(135deg,#174f3c 50%,#c84a4a 50%)}
.staff-app .theme-options [data-theme=valentine] span{background:linear-gradient(135deg,#f7c5d7,#9a3a65)}
.staff-app .theme-options [data-theme=halloween] span{background:linear-gradient(135deg,#42254d,#e8a257)}
.staff-app .theme-options [data-theme=songkran] span{background:linear-gradient(135deg,#b3e3ed,#20a7bb)}
.staff-app .theme-options [data-theme=buddhist] span{background:linear-gradient(135deg,#fff2cf,#c5a359)}
.staff-app .theme-options [data-theme=japan] span{background:linear-gradient(135deg,#f6c8da,#a3c7e6)}
.staff-app #ledger-toolbar{border:1px solid var(--season-border,#c8ded4);border-radius:18px;padding:22px;background:white;margin:0 0 20px;box-shadow:0 4px 18px #163d260a}
.staff-app #ledger-toolbar h2{margin:0 0 16px;font-size:23px}
.staff-app #ledger-toolbar .workspace-menu{gap:10px;margin-bottom:20px}
.staff-app #ledger-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto auto;gap:12px;align-items:end}
.staff-app #ledger-filters label{min-width:0}
.staff-app #ledger-filters :is(input,select){min-width:0;box-sizing:border-box;width:100%}
.staff-app .ledger-sheet{border-radius:16px;box-shadow:0 4px 18px #163d260a}
.staff-app .ledger-sheet :is(th,td){padding:16px!important}
.staff-app :not(.report-workspace-output)>.ledger-sheet td:nth-child(4){white-space:nowrap;font-weight:700;font-variant-numeric:tabular-nums;text-align:end}
.staff-app .ledger-sheet tr[data-kind=income] td:nth-child(2)>strong{color:#17624b;background:#e7f5eb;padding:4px 9px;border-radius:999px;font-size:12px}
.staff-app .ledger-sheet tr[data-kind=expense] td:nth-child(2)>strong{color:#8b5430;background:#fff1df;padding:4px 9px;border-radius:999px;font-size:12px}
.staff-app .ledger-sheet tr[data-kind=refund] td:nth-child(2)>strong{color:#8a425b;background:#faeaf0;padding:4px 9px;border-radius:999px;font-size:12px}
.staff-app #ledger-editor{box-sizing:border-box;width:min(960px,calc(100vw - 24px));max-width:none;max-height:92vh;padding:24px}
.staff-app .ledger-fields{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.staff-app #ledger-content>form>button[type=submit]{width:100%;margin:4px 0}
.staff-app #ledger-content>form{gap:18px}
.staff-app :is(#coupon-dialog,#account-dialog){box-sizing:border-box;width:min(760px,calc(100vw - 24px));max-width:none;max-height:92vh;padding:24px}
.staff-app :is(#coupon-dialog,#account-dialog)>h2{font-size:20px;margin:0 65px 22px 0}
.staff-app :is(#coupon-close,#account-dialog>button:first-of-type){position:absolute;top:18px;right:18px;margin:0;background:var(--season-card,#edf7f0);color:var(--brand-teal)}
.staff-app #coupon-toolbar{display:flex;justify-content:space-between;gap:12px;align-items:center;margin:0 0 20px}
.staff-app .coupon-status-tabs{display:flex;flex-wrap:wrap;gap:5px;border:1px solid var(--season-border,#c8ded4);padding:5px;background:var(--season-card,#edf7f0);border-radius:14px}
.staff-app .coupon-status-tabs button{margin:0;box-shadow:none}
.staff-app #stays[data-screen=coupons]{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.staff-app .coupon-list-card{margin:0;padding:22px;border-style:dashed;min-width:0}
.staff-app .coupon-list-card h2{font-size:24px;margin-bottom:14px;color:var(--brand-teal)}
.staff-app .coupon-list-card p{font-size:14px;line-height:1.7}
.staff-app .coupon-list-code{font-size:19px!important;letter-spacing:.14em;font-weight:700;background:var(--season-card,#edf7f0);padding:10px 12px;border-radius:10px}
.staff-app .coupon-list-card>button{margin-top:14px!important;width:100%}
.staff-app .coupon-form,.staff-app .account-workspace form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:end;margin:16px 0}
.staff-app .coupon-form label,.staff-app .account-workspace label{min-width:0}
.staff-app .coupon-form :is(input,select),.staff-app .account-workspace input:not([type=checkbox]){width:100%;box-sizing:border-box;min-width:0}
.staff-app .coupon-form>button,.staff-app .account-workspace form>button{grid-column:1/-1;margin:0}
.staff-app .account-workspace label:has(input[type=checkbox]){display:flex;align-items:center;justify-content:space-between;padding:12px;border:1px solid var(--season-border,#c8ded4);border-radius:12px;background:var(--season-card,#edf7f0)}
.staff-app .account-user-card{padding:20px;margin:14px 0}
.staff-app .account-user-card>button{margin:8px 10px 0 0}
.staff-app .account-workspace form+div.photo-actions{padding:16px;border:1px solid var(--season-border,#c8ded4);border-radius:14px;margin:20px 0}
.staff-app .backup-workspace{padding:28px!important;max-width:760px;margin:0 auto!important}
.staff-app .backup-workspace h2{font-size:25px;margin:0 0 16px}
.staff-app .backup-workspace>p{line-height:1.9;color:#687c71}
.staff-app .backup-workspace>button{display:block;margin:18px 0}
.staff-app .backup-workspace>a{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid var(--season-border,#c8ded4);text-decoration:none}
.staff-app .report-workspace-toolbar{padding:24px}
.staff-app .report-workspace-toolbar>button{margin:0 0 20px}
.staff-app .report-filters{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:16px}
.staff-app .report-filters>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:end;min-width:0}
.staff-app .report-filters>.report-selection{grid-column:1/-1;grid-template-columns:minmax(0,2fr) minmax(0,1fr)}
.staff-app .report-filters>.report-options{grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr))}
.staff-app .report-filters label{display:grid;gap:6px;min-width:0;margin:0}
.staff-app .report-filters :is(input,select,button){width:100%;box-sizing:border-box;min-width:0;min-height:46px;margin:0}
.staff-app .report-filters .report-shortcuts button{background:transparent!important;color:var(--staff-ink,#56351f)!important;border:1px solid var(--season-border,#c8ded4)!important;box-shadow:none!important}
.staff-app .report-filters .report-shortcuts button:hover{background:#86502712!important}
.staff-app #history-toolbar:not([hidden]){display:grid;grid-template-columns:1fr 1fr 2fr auto;align-items:end;gap:12px}
.staff-app #history-toolbar .history-status{grid-column:1/-1}
.staff-app #history-toolbar label{min-width:0}
.staff-app #history-toolbar input{min-width:0;width:100%}
@media(max-width:900px){
.staff-app .report-filters{grid-template-columns:minmax(0,1fr)}
.staff-app #ledger-filters>label:first-child{grid-column:1/-1}
.staff-app #history-toolbar:not([hidden]){grid-template-columns:repeat(2,minmax(0,1fr))}
.staff-app #history-toolbar>:is(label:last-of-type,button){grid-column:1/-1}
}
.staff-app .report-workspace-output{padding:24px}
.staff-app .report-workspace-output>h2{font-size:24px}
.staff-app .report-stat{min-width:0;box-shadow:0 4px 14px #163d2608}
.staff-app .report-stat strong{font-variant-numeric:tabular-nums}
.staff-app .report-workspace-output>.actions{display:flex;gap:10px;flex-wrap:wrap;padding:16px 0;border-top:1px solid var(--season-border,#c8ded4)}
@media(max-width:900px){.staff-app .settings-rate-grid{grid-template-columns:minmax(0,1fr)}.staff-app #ledger-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.staff-app #stays[data-screen=coupons]{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){
.staff-app #stays[data-screen=customers],.staff-app .customer-dog-grid,.staff-app #stays[data-screen=coupons]{grid-template-columns:minmax(0,1fr)}
.staff-app .settings-tools,.staff-app .theme-options{grid-template-columns:repeat(2,minmax(0,1fr))}
.staff-app .settings-tool{min-height:78px;padding:14px;gap:10px;font-size:14px}
.staff-app .settings-workspace{padding:16px!important}
.staff-app .settings-workspace>.settings-menu{gap:4px;padding:4px}.staff-app .settings-workspace>.settings-menu button{font-size:13px;min-width:90px;padding:10px 8px}
.staff-app .settings-rate{padding:16px}.staff-app .settings-panel form>button[type=submit]{width:100%}
.staff-app #ledger-toolbar{padding:16px}.staff-app #ledger-filters>label:first-child{grid-column:1/-1}
.staff-app .ledger-fields,.staff-app .coupon-form,.staff-app .account-workspace form{grid-template-columns:minmax(0,1fr)}
.staff-app :is(#ledger-editor,#coupon-dialog,#account-dialog){padding:18px;width:calc(100vw - 16px)}
.staff-app .report-filters>.report-selection{grid-template-columns:minmax(0,1fr)}
.staff-app .report-filters>div{gap:8px}
.staff-app .report-filters :is(input,button),.staff-app :is(#ledger-filters,#history-toolbar) input[type=date]{padding-inline:6px}
.staff-app .report-filters>.report-options{grid-template-columns:repeat(2,minmax(0,1fr))}
.staff-app .report-options>label:first-child:nth-last-child(odd){grid-column:1/-1}
.staff-app .report-workspace-toolbar,.staff-app .report-workspace-output{padding:18px}
.staff-app .customer-profile-heading h3{font-size:23px}
.staff-app .backup-workspace{padding:20px!important}
}
`;

export const businessReportsCss=`
.staff-app .report-filters .report-horizons{grid-template-columns:repeat(3,minmax(0,1fr))}
.staff-app .report-filters .report-wide{grid-column:1/-1}
.staff-app .report-workspace-output,.staff-app .report-workspace-toolbar{min-width:0;max-width:100%;box-sizing:border-box}
.staff-app .report-heading{position:relative;overflow:hidden;isolation:isolate;padding:28px;border-radius:20px;background:linear-gradient(115deg,#70442a,#412316);color:#fff3df}
.staff-app .report-heading:after{content:"";position:absolute;z-index:-1;right:-66px;top:-88px;width:230px;aspect-ratio:1;border:1px solid #ffe2a74a;border-radius:50%;box-shadow:0 0 0 14px #ffe2a711,0 0 0 32px #ffe2a70b,0 0 0 54px #ffe2a711}
.staff-app .report-heading small{letter-spacing:.13em;color:#f8d19d!important;font-weight:600;font-size:12px}
.staff-app .report-heading h2{margin:12px 0 4px;font-size:clamp(23px,3vw,34px);color:white!important;line-height:1.35}
.staff-app .report-heading p{margin:0;color:#fff0df!important}
.staff-app .report-workspace-output .report-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.staff-app .report-workspace-output .report-stat{min-width:0;text-align:start;display:flex;flex-direction:column;align-items:start;gap:4px;border-radius:16px!important;background:linear-gradient(130deg,#fffaf2,#f9ead5)!important;border:1px solid #dec4a4!important;box-shadow:none!important;color:#562d16!important;white-space:normal;padding:16px}
.staff-app .report-workspace-output .report-stat :is(strong,small){overflow-wrap:anywhere;text-align:start;color:#59351c!important;max-width:100%}
.staff-app .report-workspace-output .report-stat strong{font-size:clamp(17px,1.7vw,24px);margin:0;letter-spacing:-.02em}
.staff-app .report-workspace-output .report-stat small{font-size:14px}
.staff-app .report-workspace-output button.report-stat small:last-child{margin-top:auto;padding-top:7px;text-decoration:underline;text-underline-offset:4px}
.staff-app .report-workspace-output .report-stat.report-projected-net{background:#f6e3c7!important;border:1px solid #c69764!important}
.staff-app .report-workspace-output .report-projected-net strong{font-size:clamp(17px,1.8vw,25px)}
.staff-app .report-workspace-output button.report-stat:hover{border-color:#995524!important}
.staff-app .report-workspace-output>p{line-height:1.7;font-size:15px}
.staff-app .report-sections{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start;margin:20px 0}
.staff-app .report-sections>details:only-child{grid-column:1/-1}
.staff-app .report-sections details,.staff-app .report-files{border:1px solid #dac2a5;border-radius:16px;padding:0 16px;margin:0;overflow-wrap:anywhere;min-width:0}
.staff-app .report-workspace-output summary{padding:14px 0;font-weight:600;cursor:pointer}
.staff-app .report-files .actions{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.staff-app .report-sections .dashboard-recent{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:12px 0;border-top:1px solid #e9d7bf}
.staff-app .report-sections .dashboard-recent strong{font-variant-numeric:tabular-nums;flex-shrink:0}
.staff-app .report-legend{display:flex;flex-wrap:wrap;gap:18px;font-size:14px;margin-top:16px}
.staff-app .report-legend span{color:#583721!important;border-left:9px solid;padding-left:7px}
.staff-app .report-workspace-output .dashboard-month{min-width:96px;cursor:pointer}
.staff-app .report-workspace-output .dashboard-month:hover{background:#bb915a13}
.staff-app .report-workspace-output .dashboard-month button{background:transparent!important;color:#61432c!important;box-shadow:none!important;font-size:13px;padding:5px 2px;border:none!important}
.staff-app .report-workspace-output .ledger-sheet{overflow-x:auto;max-width:100%}
.staff-app .report-workspace-output .ledger-sheet td{font-variant-numeric:tabular-nums}
.staff-app .report-workspace-output td[data-type=money]{font-weight:600}
.staff-app .receipt-calendar{margin:20px auto;max-width:860px}
.staff-app .receipt-nav{display:flex;justify-content:space-between;align-items:center;margin:12px 0}
.staff-app .receipt-nav button{font-size:24px;min-width:44px;padding:3px}
.staff-app .receipt-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;align-items:stretch;text-align:center}
.staff-app .receipt-days>span,.staff-app .receipt-days>small{display:grid;place-items:center;min-height:40px;color:#76543b!important}
.staff-app .receipt-days button{padding:7px 2px;min-width:0;font-weight:600}
.staff-app .receipt-days button small{display:block;font-size:12px;color:white!important;overflow-wrap:anywhere}
@media(max-width:700px){
 .staff-app .receipt-days{gap:2px}
 .staff-app .receipt-days button small{display:none}
}
@media(max-width:960px){
 .staff-app .report-workspace-output .report-summary{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:700px){
 .staff-app .report-sections{grid-template-columns:minmax(0,1fr)}
 .staff-app .report-heading{padding:20px}
 .staff-app .report-workspace-output .report-summary{gap:8px;margin:14px 0}
 .staff-app .report-workspace-output .report-stat{padding:12px 9px}
 .staff-app .report-workspace-output .report-stat small{font-size:13px}
 .staff-app .report-workspace-output .ledger-sheet :is(table,tbody,tr){display:block;width:100%;min-width:0}
 .staff-app .report-workspace-output .ledger-sheet thead{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
 .staff-app .report-workspace-output .ledger-sheet tr{padding:12px;margin:12px 0;border:1px solid #dfc4a5;border-radius:16px}
 .staff-app .report-workspace-output .ledger-sheet td{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:end;white-space:normal;padding:6px 0!important;overflow-wrap:anywhere;border:0}
 .staff-app .report-workspace-output .ledger-sheet td:before{content:attr(data-label);color:#72543d;text-align:start;font-size:14px;flex:0 0 37%}
 .staff-app .report-workspace-output .ledger-sheet td button{min-width:0;white-space:normal;overflow-wrap:anywhere}
}

.staff-app .report-quick{display:flex;gap:6px;padding:5px;background:#f2e3cf;border-radius:18px;margin:14px 0}
.staff-app .report-quick button{flex:1;min-width:0;min-height:44px;padding:6px 3px;font-size:14px;line-height:1.35;background:transparent!important;border:0!important;color:#57371f!important;box-shadow:none!important;overflow-wrap:anywhere}
.staff-app .report-quick button:is(:hover,[aria-pressed=true]){background:#593822!important;color:#fff8e9!important;border-radius:13px}
.staff-app .report-dates label:only-child{grid-column:1/-1}
.staff-app .report-dates input[type=month]{display:block;width:100%;max-width:100%;min-width:0;box-sizing:border-box;min-height:46px}
.staff-app .report-sections details[data-page] summary:before{content:attr(data-page);display:inline-block;color:#8b581e;font:italic 21px Georgia;margin-right:10px}
.staff-app .report-sections details[data-page]:last-child{grid-column:1/-1}
.staff-app .report-sections .dashboard-recent strong{white-space:normal!important;overflow-wrap:anywhere;text-align:end}
.staff-app .receipt-calendar [data-load=na]{--load:#ebdfcf}
.staff-app .receipt-calendar [data-load=low]{--load:#d8e9db}
.staff-app .receipt-calendar [data-load=mid]{--load:#f7e4af}
.staff-app .receipt-calendar [data-load=busy]{--load:#f4c294}
.staff-app .receipt-calendar [data-load=full]{--load:#79382b}
.staff-app .report-workspace-output .receipt-calendar [data-load]{color:#362413!important;background:var(--load)!important;border:0!important;box-shadow:none!important;border-radius:11px!important;font-variant-numeric:tabular-nums}
.staff-app .report-workspace-output .receipt-calendar [data-load=full]{color:white!important}
.staff-app .receipt-days button[data-load] small{display:block;color:inherit!important;font-size:13px}
.staff-app .receipt-days button[data-load][aria-current=date]{outline:2px solid #3c281d;outline-offset:-3px}
.staff-app .receipt-days button[data-load]:is(:hover,:focus-visible){outline:2px solid #633f26;outline-offset:1px}
.staff-app .occupancy-key{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 8px}
.staff-app .occupancy-key span{font-size:13px;padding:5px 9px}
@media(prefers-reduced-motion:no-preference){
 .staff-app .report-quick button,.staff-app .receipt-days button[data-load]{transition:background-color .2s ease,transform .2s ease}
 .staff-app .receipt-days button[data-load]:hover{transform:translateY(-2px)}
}
`;
