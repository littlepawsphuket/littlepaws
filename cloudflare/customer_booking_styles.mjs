// Customer booking layout only; keep staff forms and pricing logic unchanged.
export const customerBookingCss=`
body.booking-customer main{padding:24px 20px 40px}
.booking-customer header{align-items:center;padding-bottom:18px;border-bottom:1px solid var(--customer-line)}
.booking-customer h1{font-size:clamp(23px,4.5vw,30px);margin:24px 0 18px}
.booking-customer .identity{align-items:center;gap:4px 16px;margin:0 0 18px}
.booking-customer .identity small{color:var(--customer-muted);overflow-wrap:anywhere}
.booking-customer .notice{padding:16px 18px;line-height:1.8;font-size:14px;margin:14px 0}
.booking-customer #booking-root>details{margin:16px 0 22px;padding:15px 18px}
.booking-customer #booking-root>details>summary{min-height:28px;cursor:pointer}
.booking-customer .booking-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;padding:22px;margin:20px 0;min-width:0}
.booking-customer .booking-form>*,.booking-customer .booking-date-group>*{min-width:0}
.booking-customer .booking-form fieldset{min-inline-size:0;padding:16px;background:var(--customer-soft)}
.booking-customer .booking-form legend{padding:0 7px;font-size:15px}
.booking-customer label{font-size:15px;gap:8px}
.booking-customer :is(input,select,textarea){box-sizing:border-box;min-height:52px;border-radius:12px;font-size:16px;line-height:1.5}
.booking-customer .booking-form :is(input[type=date],input[type=time]){display:block;appearance:none;-webkit-appearance:none;min-inline-size:0;inline-size:100%;max-inline-size:100%;text-align:left;padding:12px;min-height:52px}
.booking-customer input::-webkit-date-and-time-value{text-align:left;min-height:1.5em}
.booking-customer .booking-date-group{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:14px;padding:18px;background:var(--customer-surface);border:1px solid var(--customer-line);border-radius:16px}
.booking-customer .booking-date-group h2{grid-column:1/-1;font-size:17px;line-height:1.5;margin:0 0 2px;font-weight:600}
.booking-customer .booking-date-group label{font-size:14px;color:var(--customer-muted)}
.booking-customer .booking-date-group input{color:var(--customer-charcoal)}
.booking-customer .pet-choice{display:grid;grid-template-columns:minmax(0,1fr) 24px;align-items:center;gap:14px;min-height:72px;padding:12px;margin:0;border:1px solid var(--customer-line);border-radius:13px;background:var(--customer-surface);cursor:pointer}
.booking-customer .pet-choice+.pet-choice{margin-top:10px}
.booking-customer .pet-choice.has-photo{grid-template-columns:58px minmax(0,1fr) 24px}
.booking-customer .booking-pet-photo{grid-column:1;grid-row:1;width:58px;height:58px;border-radius:11px}
.booking-customer .pet-choice span{grid-column:1;grid-row:1;overflow-wrap:anywhere;font-size:15px;line-height:1.6}
.booking-customer .pet-choice.has-photo span{grid-column:2}
.booking-customer .pet-choice input[type=checkbox]{grid-column:-2/-1;grid-row:1;width:22px;height:22px;min-height:22px;padding:0;margin:0;accent-color:var(--customer-charcoal)}
.booking-customer .pet-choice:has(input:checked){border-color:var(--customer-rose-dark);background:var(--customer-ivory)}
.booking-customer textarea{min-height:125px;resize:vertical;line-height:1.7;padding:14px}
.booking-customer textarea::placeholder{font-size:14px;color:var(--customer-muted);opacity:1}
.booking-customer .booking-form .quote{padding:18px;font-size:14px;line-height:1.8;background:var(--customer-ivory)}
.booking-customer .quote p{margin:7px 0;overflow-wrap:anywhere}
.booking-customer .quote h3{font-size:17px;margin:0 0 12px}
.booking-customer .quote strong{display:block;border-top:1px solid var(--customer-line);padding-top:12px;margin-top:12px;font-size:24px}
.booking-customer .booking-form>.booking-calculate{grid-column:1/-1;background:var(--customer-surface);border-color:var(--customer-rose);color:var(--customer-charcoal);min-height:50px}
.booking-customer .booking-form>.booking-submit{position:static;grid-column:1/-1;width:100%;min-height:54px;padding:14px 18px;white-space:normal;line-height:1.6;box-shadow:none;border-color:var(--customer-rose);margin:0}
.booking-customer .booking-submit:disabled{opacity:1;background:var(--customer-soft);border-color:var(--customer-line);color:#71645e;cursor:default}
@media(max-width:540px){
 .booking-customer main{padding:18px 16px calc(28px + env(safe-area-inset-bottom))}
 .booking-customer .booking-form{grid-template-columns:1fr;padding:16px;gap:20px}
 .booking-customer .booking-date-group{grid-template-columns:1fr;padding:16px;gap:16px}
 .booking-customer .booking-date-group h2{margin-bottom:0}
 .booking-customer .booking-form fieldset{padding:12px}
 .booking-customer .pet-choice{padding:10px;gap:11px}
 .booking-customer .booking-form input{padding:12px}
 .booking-customer .booking-form .quote{padding:15px}
}
`;
