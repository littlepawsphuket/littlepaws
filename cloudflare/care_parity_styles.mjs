// Match the Mac care forms and timeline using the same theme variables and spacing.
export const careParityCss = `
.staff-app #booking-detail.care-workspace,.staff-app #booking-detail.checkin-workspace{box-sizing:border-box;width:min(1160px,calc(100vw - 32px));max-width:none;max-height:92vh;padding:24px;overflow:auto}
.staff-app #booking-detail.care-workspace>h2{display:none}
.staff-app #booking-detail.care-workspace>#close-booking{float:right;background:var(--season-card,#e1f0ed);color:var(--brand-teal);margin-left:12px}
.staff-app .care-timeline{clear:both;margin-top:18px}
.staff-app .care-timeline .heading{margin-bottom:14px}
.staff-app .care-timeline .care-event{position:relative;margin:0 0 12px 18px;padding:14px;background:var(--season-card,#f5faf7);border:1px solid var(--season-border,#bdd8cd);border-radius:12px;box-shadow:none}
.staff-app .care-timeline .care-event::before{content:"";position:absolute;left:-24px;top:22px;width:10px;height:10px;border-radius:50%;background:var(--brand-teal)}
.staff-app .care-timeline section:has(>.care-event){border-left:2px solid var(--season-border,#bdd8cd);margin-left:7px}
.staff-app .care-event-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.staff-app .care-event-copy{min-width:0;flex:1}
.staff-app .care-event-copy>small{display:block;margin-top:4px}
.staff-app .care-event-meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.staff-app .care-event-note{white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0}
.staff-app .care-event-actions{display:flex;gap:8px;flex:none}
.staff-app .care-event-actions button{width:44px;height:44px;min-width:44px;margin:0;padding:10px;display:grid;place-items:center}
.staff-app .care-event-clock{background:var(--season-card,#e1f0ed);color:var(--brand-teal);padding:5px 10px;border-radius:999px;font-weight:700;font-variant-numeric:tabular-nums}
.staff-app .care-date-controls{display:flex;align-items:center;gap:8px;min-width:0;margin-bottom:18px}
.staff-app .care-date-strip{display:flex;gap:8px;min-width:0;overflow-x:auto;padding:6px 3px;scroll-snap-type:x proximity}
.staff-app .care-date-strip button{flex:none;white-space:nowrap;scroll-snap-align:start}
.staff-app .care-date-controls>input{flex:0 0 150px;min-width:0;width:150px}
.staff-app .care-sharing{clear:both;margin-top:20px}
.staff-app .care-sharing>.intake-details{margin-top:22px;padding:16px}
.staff-app .care-dialog.care-activity-dialog{box-sizing:border-box;width:min(480px,calc(100vw - 24px));max-width:none;max-height:90vh;padding:22px;border-radius:18px;background:var(--season-card,#fffaf4)}
.staff-app .care-activity-dialog .form{display:flex;flex-direction:column;align-items:stretch;gap:16px}
.staff-app .care-activity-dialog .formgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.staff-app .care-activity-dialog :is(input,select,textarea){box-sizing:border-box;min-width:0;width:100%}
.staff-app .care-activity-dialog .care-share-opt-in{display:flex;flex-direction:row;gap:10px;align-items:center}
.staff-app .care-share-opt-in input[type=checkbox]{width:22px;min-width:22px;height:22px}
.staff-app .care-activity-dialog .actions{justify-content:flex-end;margin:0;display:flex;gap:10px}
.staff-app .care-activity-dialog fieldset{box-sizing:border-box;min-width:0;width:100%;padding:14px;border-radius:12px;border:1px solid var(--season-border,#d6e3db);display:grid;gap:12px}
.staff-app .care-activity-dialog .care-timeline-photo{width:100%;max-height:180px;object-fit:contain}
.staff-app .care-activity-dialog input[type=file]{font-size:13px}
.staff-app .checkin-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:18px}
.staff-app .checkin-form>label{min-width:0}
.staff-app .checkin-form .checkin-wide{grid-column:1/-1}
.staff-app #booking-detail.checkin-workspace>h2{display:none}
.staff-app #booking-detail.checkin-workspace>#close-booking{float:right;background:var(--season-card,#e1f0ed);color:var(--brand-teal);margin-left:12px}
.staff-app .checkin-owner-facts{flex-basis:100%;margin:0;font-size:14px;color:#718077}
.staff-app .checkin-form>label input{box-sizing:border-box;width:100%;min-width:0}
.staff-app .checkin-form>:is(section,details,fieldset,ul,p,.actions){grid-column:1/-1;min-width:0}
.staff-app .checkin-form .checkin-acknowledgement{grid-column:1/-1;display:flex;flex-direction:row;align-items:center;gap:12px}
.staff-app .checkin-form .checkin-acknowledgement input{width:22px;flex:none}
.staff-app .checkin-bill-summary{padding:18px;border:1px solid var(--season-border,#c8ded4);border-radius:14px;background:var(--season-card,#f2faf6);font-weight:700;margin:18px 0}
.staff-app .checkin-form .intake-details{padding:18px;border-radius:14px}
.staff-app .checkin-form-actions{justify-content:flex-end;padding-top:10px;border-top:1px solid var(--season-border,#dce7de)}
.staff-app .service-segments{grid-column:1/-1;display:flex;gap:6px;padding:6px;border:1px solid var(--season-border,#c8ded4);background:var(--season-card,#f2faf6);border-radius:14px}
.staff-app .service-segments button{flex:1;min-width:0;box-shadow:none}
.staff-app .today-care-feed{margin-top:14px;border-top:1px solid var(--season-border,#dce7de)}
.staff-app .today-care-feed .care-event{margin:0;padding:14px 0;border:0;border-bottom:1px solid var(--season-border,#dce7de);border-radius:0;box-shadow:none;background:transparent}

.staff-app .checkin-owner-section{position:relative;display:flex;align-items:end;flex-wrap:wrap;gap:10px;padding:16px;border:1px solid var(--season-border,#dce7de);border-radius:14px}
.staff-app .checkin-owner-section>label{flex:1;min-width:220px}
.staff-app .checkin-customer-options{position:absolute;top:100%;left:16px;right:16px;max-height:260px;overflow:auto;z-index:20;padding:8px;background:white;border:1px solid var(--season-border,#c8ded4);box-shadow:0 10px 30px #203c3026;border-radius:12px}
.staff-app .checkin-customer-options button{display:block;text-align:left;width:100%;margin:3px 0}
.staff-app .checkin-dog-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:14px;border:1px solid var(--season-border,#dce7de);border-radius:14px;padding:16px;grid-column:1/-1}
.staff-app .checkin-dog-choice{padding:16px;border:1px solid var(--season-border,#dce7de);border-radius:14px;display:grid;gap:10px;background:white}
.staff-app .checkin-dog-choice .care-share-opt-in{display:flex;flex-direction:row;align-items:center;gap:10px}
.staff-app .checkin-dog-choice>p{font-size:13px;color:#718077;margin:0}
.staff-app .checkin-dog-choice input{box-sizing:border-box;min-width:0;width:100%}
.staff-app .care-file-action{width:100%;min-height:48px}

.staff-app .checkin-timing-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.staff-app .checkin-payment-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:16px;border:1px solid var(--season-border,#dce7de);border-radius:14px}
.staff-app .checkin-identity-summary{border:1px solid var(--season-border,#dce7de);border-radius:14px;padding:16px}
.staff-app .checkin-dog-summary{display:flex;gap:12px;flex-wrap:wrap;margin-top:12px}
.staff-app .checkin-dog-summary-row{display:flex;align-items:center;gap:12px;padding:10px;background:white;border-radius:12px;border:1px solid var(--season-border,#dce7de)}
.staff-app .checkin-dog-summary-row img{width:64px;height:64px}
.staff-app .checkin-timing-grid :is(label,input),.staff-app .checkin-payment-grid :is(label,input){min-width:0;width:100%;box-sizing:border-box}
.staff-app .intake-choice label:has(input:checked){background:var(--brand-teal);border-color:var(--brand-teal);color:white}
@media(max-width:800px){.staff-app .checkin-timing-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){
.staff-app .checkin-timing-grid,.staff-app .checkin-payment-grid{grid-template-columns:minmax(0,1fr)}
.staff-app #booking-detail.care-workspace,.staff-app #booking-detail.checkin-workspace{width:calc(100vw - 16px);max-height:94vh;padding:14px}
.staff-app .care-timeline{padding:14px}
.staff-app .care-date-controls{flex-wrap:wrap}.staff-app .care-date-strip{width:100%}
.staff-app .care-date-controls>input{flex-basis:100%;width:100%}
.staff-app .care-event-heading{gap:6px}.staff-app .care-event-actions{gap:4px}
.staff-app .checkin-form{grid-template-columns:minmax(0,1fr)}
.staff-app .care-activity-dialog .formgrid{grid-template-columns:repeat(2,minmax(0,1fr))}
.staff-app .service-segments{flex-wrap:wrap}.staff-app .service-segments button{padding:10px 6px;font-size:14px}
}
.staff-app .care-activity-dialog textarea{min-height:76px;height:76px}
`;

export const checkinTouchCss=`
.staff-app .checkin-form :is(button,select,input:not([type=checkbox]):not([type=radio])){min-height:48px;font-size:16px}
.staff-app .touch-answer-options,.staff-app .terms-language-switch{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0}
.staff-app .touch-answer-options button,.staff-app .terms-language-switch button{margin:0;min-height:48px;padding:10px 16px;border-radius:14px;touch-action:manipulation;box-shadow:none}
.staff-app .terms-language-switch{width:fit-content;padding:5px;border:1px solid var(--season-border,#c8ded4);border-radius:18px;background:var(--season-card,#f6faf6)}
.staff-app .checkin-form .intake-choice{display:flex;gap:7px;flex-wrap:wrap}
.staff-app .checkin-form .intake-choice label,.staff-app .checkin-form .intake-grid label:has(input[type=checkbox]){box-sizing:border-box;display:flex;align-items:center;gap:8px;min-height:48px;padding:10px 12px;border:1px solid var(--season-border,#c8ded4);border-radius:14px;cursor:pointer;touch-action:manipulation}
.staff-app .checkin-form :is(input[type=radio],input[type=checkbox]){flex:none;width:22px!important;height:22px;min-height:22px}
.staff-app .checkin-form .intake-choice label:has(input:checked),.staff-app .checkin-form .intake-grid label:has(input:checked){background:var(--brand-teal,#155747);color:white}
.staff-app .checkin-dog-choice:has(input[type=checkbox]:checked){border:2px solid var(--brand-teal,#155747);background:var(--season-card,#f4f9f5)}
.staff-app .checkin-live-bill,.staff-app .checkin-signing-bill{padding:18px;border-radius:18px;border:1px solid var(--season-border,#c8ded4);background:var(--season-card,#f3f9f5)}
.staff-app .checkin-live-bill h4,.staff-app .checkin-signing-bill h4{margin:0 0 12px;font-size:19px}
.staff-app .checkin-live-bill>p{margin:6px 0;font-size:14px}.staff-app .checkin-live-bill .record-amounts{margin-bottom:0}
.staff-app .checkin-signing-bill .record-amounts{grid-template-columns:repeat(2,minmax(0,1fr));margin:0;background:white;gap:10px}
.staff-app .checkin-signing-bill .record-amounts>div{border:0;padding:0;min-width:0}
.staff-app .checkin-signing-bill .record-amounts>div:last-child{grid-column:1/-1;border-top:1px solid var(--season-border,#c8ded4);padding-top:12px}
.staff-app .checkin-signing-bill .record-amounts>div:last-child strong{font-size:28px}
.staff-app .checkin-payment-grid>h4,.staff-app .checkin-payment-grid>p{grid-column:1/-1;margin:0}
.staff-app .checkin-payment-grid>label:first-of-type{padding:12px;border-radius:12px;background:var(--season-card,#f2f8f4);border:1px solid var(--season-border,#c8ded4)}
.staff-app .checkin-coupon-panel{display:block!important;min-width:0}
.staff-app .checkin-coupon-panel>label{display:block}
.staff-app .checkin-coupon-row{display:flex;flex-wrap:nowrap;gap:8px;align-items:center;margin-top:7px;max-width:480px}
.staff-app .checkin-coupon-row input{width:9ch!important;min-width:0!important;flex:1 1 9ch;letter-spacing:.18em;font-variant-numeric:tabular-nums}
.staff-app .checkin-coupon-row button{flex:0 0 auto;margin:0!important;white-space:nowrap;padding:10px 16px}
@media(pointer:coarse){.staff-app .checkin-form .care-share-opt-in{min-height:52px;padding:12px}.staff-app .checkin-signature{scroll-margin-top:16px}}
.staff-app .care-quick-activities{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.staff-app .care-quick-activities button{min-height:46px;white-space:normal;overflow-wrap:anywhere;margin:0}.staff-app .care-editor-heading{display:flex;align-items:start;justify-content:space-between;gap:12px;border-bottom:1px solid var(--season-border);padding-bottom:12px}.staff-app .care-editor-heading h2{font-size:22px}.staff-app .care-editor-heading p{margin:0}.staff-app .care-editor-heading button{min-height:44px}.staff-app .care-record-time{padding:10px 12px;border:1px solid var(--season-border);border-radius:12px;font-size:14px}.staff-app .care-record-time summary{min-height:28px;cursor:pointer}.staff-app .care-record-time .formgrid{margin-top:12px}.staff-app .care-record-media{min-width:0}.staff-app .care-record-media .lp-section-tabs{margin:0 0 10px}.staff-app .care-record-media .lp-tab-panel{padding:0}.staff-app .care-selected-photos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.staff-app .care-selected-photos img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px}.staff-app .current-boarding .care-dashboard-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.staff-app .current-boarding .care-dashboard-actions button{min-height:48px;margin:0}
@media(max-width:600px){.staff-app .care-dialog.care-activity-dialog{position:fixed;inset:0;margin:0;width:100%;height:100dvh;max-height:100dvh;padding:16px 16px max(16px,env(safe-area-inset-bottom));border:0;border-radius:0;overflow:auto;overscroll-behavior:contain}.staff-app .care-editor-heading{position:sticky;top:-16px;padding:12px 0;background:var(--lp-surface,var(--season-card,#fffdf8));z-index:3}.staff-app .care-activity-dialog .form{gap:12px;padding-bottom:12px}.staff-app .care-activity-dialog .actions{position:sticky;bottom:calc(-1 * max(16px,env(safe-area-inset-bottom)));padding:12px 0 max(12px,env(safe-area-inset-bottom));background:var(--lp-surface,var(--season-card,#fffdf8));z-index:2;display:grid;grid-template-columns:1fr 2fr}.staff-app .care-activity-dialog .actions button{min-height:50px;margin:0}.staff-app .care-activity-dialog :is(input,select,textarea){font-size:16px}.staff-app .care-activity-dialog .care-share-opt-in{font-size:14px;min-height:44px}.staff-app .care-activity-dialog .care-file-action{min-height:48px}}
.staff-app .care-recipients{display:flex;flex-wrap:wrap;gap:8px}.care-recipients span{display:inline-flex;align-items:center;gap:6px;border-radius:30px;padding:4px 10px 4px 4px;background:#f3e7da;color:#493025}.care-recipients img{width:32px;height:32px}.care-activity-dialog .care-quick-activities button[aria-pressed=true]{outline:3px solid #805432}
@media(max-width:600px){.staff-app .care-dialog.care-activity-dialog{height:var(--care-height,100dvh);top:var(--care-top,0px);bottom:auto;background:#fffbf5}.staff-app .care-activity-dialog .care-bulk-recipients .actions{position:static}.staff-app .care-activity-dialog .form>label[hidden]{display:none}}
.booking-draft-review{max-width:42rem;margin:auto}.booking-draft-review button{margin:8px;min-height:48px}
@media(max-width:600px){.staff-app #customer-detail.booking-pet-screen{box-sizing:border-box;position:fixed;inset:0;width:100%;max-width:100%;height:100dvh;max-height:100dvh;margin:0;border:0;border-radius:0;padding: max(16px,env(safe-area-inset-top)) 16px max(20px,env(safe-area-inset-bottom));overflow:auto;background:#fffbf5}}
.staff-app .care-activity-dialog form[hidden],.staff-app .care-activity-dialog label[hidden]{display:none!important}.care-group-review{display:grid;gap:12px}.care-group-review .care-recipients{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr))}.staff-app .care-pet-portrait{background:none;border:0;padding:0;margin:0;box-shadow:none}
@media(max-width:600px){.care-activity-dialog:has(.care-group-review){display:flex;flex-direction:column}.care-activity-dialog:has(.care-group-review):not([open]){display:none}.care-group-review{flex:1;display:flex;flex-direction:column}.staff-app .care-group-review>.actions{margin-top:auto}}

.staff-app.booking-page-active > :not(.mobile-booking-page,dialog,script,style,link){display:none!important}
.staff-app .mobile-booking-page{box-sizing:border-box;display:block;width:100%;max-width:none;height:100dvh;overflow:auto;overscroll-behavior:contain;margin:0;padding:max(16px,env(safe-area-inset-top)) 16px max(24px,env(safe-area-inset-bottom));background:#fffbf5;color:#4b3020}
.mobile-booking-page>div{max-width:760px;margin:auto}.mobile-booking-page>button{min-height:44px}.mobile-booking-page h3{font-size:1.45rem}
.staff-app .mobile-booking-page[hidden],.mobile-booking-page>div[hidden]{display:none!important}
.mobile-booking-page input,.mobile-booking-page select,.mobile-booking-page textarea{max-width:100%;box-sizing:border-box;font-size:16px}
.mobile-booking-page form:not(.checkin-form){display:grid;gap:12px}.mobile-booking-page .booking-draft-review{margin-top:20px}

/* Shared recipient and intake controls */
body.staff-app[data-theme] :is(.intake-details,.care-family-box) label.lp-toggle-row,
body.staff-app[data-theme] :is(.intake-details,.care-family-box) label.lp-toggle-row:has(input:checked){
 display:flex;flex-direction:row-reverse;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:9px 12px;margin:6px 0;box-sizing:border-box;
 background:var(--season-card,#fffaf3);color:inherit;border:1px solid var(--season-border,#ddcaba);border-radius:15px;cursor:pointer;overflow-wrap:anywhere;touch-action:manipulation
}
body.staff-app[data-theme] :is(.intake-details,.care-family-box) label.lp-toggle-row:has(input:checked){border-color:var(--brand-teal);background:var(--season-soft,#f8eddd)}
body.staff-app[data-theme] :is(.intake-details,.care-family-box) .lp-toggle-row input[role=switch]{
 -webkit-appearance:none;appearance:none;flex:0 0 46px;width:46px!important;min-width:46px;height:28px!important;min-height:28px;padding:0;margin:0;border:0;border-radius:99px;
 background:radial-gradient(circle,#fff 10px,transparent 11px) left 3px center/22px 22px no-repeat #978d83;cursor:pointer;box-shadow:inset 0 1px 3px #321d1226
}
body.staff-app[data-theme] :is(.intake-details,.care-family-box) .lp-toggle-row input[role=switch]:checked{background-position:right 3px center;background-color:var(--brand-teal,#7b4929)}
body.staff-app[data-theme] :is(.intake-details,.care-family-box) .lp-toggle-row input:disabled{opacity:.7;cursor:default}
body.staff-app[data-theme] .care-bulk-recipients .actions{display:grid;grid-template-columns:2fr 3fr;gap:8px}
body.staff-app[data-theme] .care-bulk-recipients .actions button{padding:8px 4px;white-space:normal;margin:0;min-height:44px;font-size:14px}
body.staff-app[data-theme] .intake-details .intake-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:14px}
body.staff-app[data-theme] .intake-details :is(.intake-choice,.touch-answer-options){
 display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:4px;padding:4px;margin:6px 0 0;background:var(--season-soft,#f3e5d3);border-radius:16px
}
body.staff-app[data-theme] .intake-details .touch-answer-options{grid-template-columns:repeat(auto-fit,minmax(min(100%,92px),1fr))}
body.staff-app[data-theme] .intake-details :is(.intake-choice label,.touch-answer-options button){
 position:relative;display:flex;align-items:center;justify-content:center;text-align:center;min-width:0;min-height:44px;line-height:1.35;font-size:14px;white-space:normal;overflow-wrap:anywhere;padding:6px 2px;margin:0;border:0;border-radius:12px;background:transparent;color:inherit;box-shadow:none
}
body.staff-app[data-theme] .intake-details .intake-choice input[type=radio]{position:absolute;inset:0;opacity:0;margin:0;width:100%!important;height:100%!important;cursor:pointer}
body.staff-app[data-theme] .intake-details :is(.intake-choice label:has(:checked),.touch-answer-options button[aria-pressed=true]){background:var(--brand-teal,#794928);color:white;font-weight:600}
body.staff-app[data-theme] .intake-details .intake-choice label:has([value=normal]:checked){background:#336750}
body.staff-app[data-theme] .intake-details .intake-choice label:has([value=abnormal]:checked){background:#993e30}
body.staff-app[data-theme] .intake-details label:has(input:focus-visible){outline:2px solid var(--brand-teal);outline-offset:2px}
`;
