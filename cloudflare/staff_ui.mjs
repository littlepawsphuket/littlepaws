import {contactHtml,socialMark,socialCss,parseSocial,socialPicker} from './customer_social.mjs';
import {stayLineText,linePreview} from './stay_line.mjs';
import {cancellationButton} from './booking_cancel_ui.mjs';
import {selfCheckin,guestCss} from './self_checkin.mjs';
import {staffReportCss,staffCareReports} from './staff_care_reports_ui.mjs';
import {careReportCss,careReportCard} from './care_report_card.mjs';
import {staffDesk,staffDeskCss} from './staff_desk.mjs';
import {createDisplayDate,reportDateText} from './display_date.mjs';
import {deliverCareBatch} from './care_batch_ui.mjs';
import {familyLinkControls} from './rewards/family_link.mjs';
import {installStaffNavigation} from './staff_shell.mjs';
import {installStaffGoogleAdmin,staffGoogleAdminCss} from './staff_google_ui.mjs';
import {installCustomerDirectory,customerDirectoryCss} from './customer_directory_ui.mjs';
import {installCustomerAdvances,customerAdvancesCss} from './customer_advances_ui.mjs';
import {mountDailyCareBoard} from './daily_care_board.mjs';
import {mountDailyPlanEditor,dailyPlanCss} from './daily_care_plan.mjs';
import {installDailyCare,installCareCopyAssistant,dailyCareCss} from './daily_care_ui.mjs';
import {requiredFieldsMarkup} from './required_fields.mjs';
import {bookingPassControls} from './stay_pass/booking_inline_ui.mjs';
import {pendingPassChangeUi} from './stay_pass/pending_changes_ui.mjs';
import {passShorteningUi} from './stay_pass/shortening_ui.mjs';
import {linkExpiryDisplay} from './link_expiry_display.mjs';
import {bookingExtraPanel,bookingExtraCss} from './booking_extras_ui.mjs';
import {staffFamilyExperienceUi,staffFamilyExperienceCss} from './family_experience_staff_ui.mjs';
import {mountSectionTabs,sectionTabsCss} from './section_tabs.mjs';
import {familyViewCss,renderFamilySummary} from './rewards/family_view.mjs';
import {passExtensionUi} from './stay_pass/extension_ui.mjs';
import {staffCheckoutAction,staffCheckoutCss} from './stay_pass/staff_checkout_ui.mjs';
import {passCheckoutUi} from './stay_pass/checkout_ui.mjs';
import {videoCss} from './care_videos.mjs';
import {prepareActivityVideo,uploadActivityFile} from './care_video_ui.mjs';
import {overnightPricing} from "./boarding_pricing.mjs";
import {interactionCss,notificationCss} from "./care_interactions.mjs";
import {couponScreen} from "./coupon_ui.mjs";
import {settingsScreen,settingsRecordsCss} from "./settings_ui.mjs";
import {ledgerScreen} from "./ledger_ui.mjs";
import {ledgerKinds,ledgerCategories} from "./ledger.mjs";
import {themes,themeName} from "./system_settings.mjs";
import {intakeGroups} from "./stay_terms.mjs";
import {dashboardScreen} from "./dashboard_ui.mjs";
import {reportScreen} from "./report_ui.mjs";
import {applyStaffTheme,shellIcon,staffHeader,staffFooter,macStyleBridge} from "./staff_shell.mjs";
import {installCarePhotoViewer} from "../app/static/care-gallery.js";
import {workspaceCss,businessReportsCss} from "./workspace_styles.mjs";
import {boardingBookingCss,compactBoardingCss,extensionLayoutCss} from "./boarding_booking_styles.mjs";
import {careParityCss,checkinTouchCss} from "./care_parity_styles.mjs";
import {careGalleryCss} from "./care_gallery_styles.mjs";
import {accountScreen} from './account_ui.mjs';
import {backupScreen} from './backup_ui.mjs';
import {storedArchive} from './portable_archive.mjs';
import {uiFunction,uiValues,uiMarkup,fixedUiLabels} from './ui_locale.mjs';

const css = `
  :root{--page:#f2f7f3;--wash:#e2f0e8;--line:#c8ded4;--ink:#203c30;--accent:#155747}
  [data-theme=christmas]{--page:#f6f8f4;--wash:#f6e8e5;--line:#bbd7cb;--accent:#185040}
  [data-theme=valentine]{--page:#fff5f8;--wash:#f8dfeb;--line:#eac3d3;--ink:#432332;--accent:#85274f}
  [data-theme=halloween]{--page:#fbf5fa;--wash:#f4e5d4;--line:#d9c4d9;--ink:#3d243e;--accent:#653767}
  [data-theme=songkran]{--page:#f2fbfb;--wash:#d9eefa;--line:#badce2;--ink:#17434b;--accent:#0e5969}
  [data-theme=buddhist]{--page:#fffaf1;--wash:#f7ead0;--line:#e4d1a6;--ink:#483219;--accent:#76511f}
  [data-theme=japan]{--page:#fcf6fa;--wash:#e5eef9;--line:#e3bdce;--ink:#432b39;--accent:#873750}
  body{font:1rem/1.5 "Sukhumvit Set",system-ui,sans-serif;background:linear-gradient(140deg,var(--wash),var(--page) 22rem);color:var(--ink);min-height:100vh;margin:0}
  main{margin:auto;max-width:52rem;padding:1rem}h1{margin:.2rem 0 1rem}
  article{background:#fff;border:1px solid var(--line);border-radius:1rem;margin:.6rem 0;padding:1rem}
  dialog{width:min(34rem,calc(100% - 4rem));max-height:80vh;padding:1rem;border:1px solid #a7cbb9;border-radius:1rem;color:inherit}
  .finance-totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:.5rem}
  .finance-totals article{margin:0}
  .finance-month{display:grid;gap:.35rem}
  .finance-bar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.35rem .65rem;align-items:center}
  .finance-bar progress{width:100%;grid-column:1/-1;accent-color:#24785a}
  .finance-bar[data-expense] progress{accent-color:#a47134}
  .coupon-preview{display:block;width:min(100%,30rem);height:auto;border-radius:1rem;margin:1rem auto .5rem}
  .coupon-code{font-size:1.6rem;letter-spacing:.18em}
  .calendar-toolbar{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;margin:1rem 0}
  .calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.3rem}
  .calendar-grid[data-view="day"]{grid-template-columns:minmax(0,1fr)}
  .calendar-day{background:#fff;border:1px solid #c8ded4;border-radius:.55rem;min-width:0;padding:.35rem;min-height:4rem}
  .calendar-day[data-muted]{background:#eaf0eb;color:#476052}
  .calendar-day button{display:block;width:100%;margin:.2rem 0;padding:.25rem;text-align:start;overflow-wrap:anywhere;font-size:.85rem}
  .calendar-holiday{display:block;background:#fff1d9;color:#593d19;border-radius:.35rem;padding:.2rem;overflow-wrap:anywhere;font-size:.85rem}
  @media(max-width:37rem){.calendar-grid:not([data-view="day"]){grid-template-columns:repeat(7,minmax(0,1fr));gap:.15rem}.calendar-day{padding:.2rem}.calendar-day button{font-size:.72rem}}
  .checkin-terms{flex-basis:100%;border:1px solid #c8ded4;border-radius:.6rem;padding:.6rem}
  .intake-details{flex-basis:100%;border:1px solid #c8ded4;border-radius:.65rem;padding:.6rem}
  .intake-details fieldset{margin:.7rem 0;border:1px solid #d9e4de;border-radius:.6rem;min-width:0}
  .staff-app .lp-action-toast{
    position:fixed;inset:calc(env(safe-area-inset-top,0px) + 16px) 0 auto;margin:0 auto;
    display:flex;align-items:center;gap:10px;width:fit-content;max-width:min(420px,calc(100vw - 32px));
    padding:12px 18px;border:1px solid #ffffff40;border-radius:20px;box-sizing:border-box;
    background:#284f40;color:#fffdf6;box-shadow:0 6px 22px #27150430;
    font-family:inherit;font-size:15px;line-height:1.5;font-weight:600;
    z-index:2147483647;pointer-events:none;overflow-wrap:anywhere
  }
  .staff-app .lp-action-toast[data-state=error]{background:#883a2b}
  .staff-app .lp-action-toast>span{display:grid;place-items:center;flex:0 0 24px;height:24px;background:#fff4db;color:#254238;border-radius:50%}
  .lp-action-toast::backdrop{pointer-events:none;background:transparent}
  @media(prefers-reduced-motion:no-preference){
    .lp-action-toast{animation:lp-toast 3s ease both}
    @keyframes lp-toast{0%,100%{opacity:0;transform:translateY(-8px)}8%,91%{opacity:1;transform:translateY(0)}}
  }
  .staff-app .care-family-box{padding:14px;border:1px solid var(--season-border,#dfc5a6);border-radius:20px;background:var(--season-card,#fff9ef);min-width:0}
  .staff-app .care-family-box .lp-toggle-row>span{display:flex;align-items:center;gap:10px;min-width:0}
  .staff-app .care-family-box .lp-toggle-row img{width:36px;height:36px;object-fit:cover;border-radius:12px}
  .staff-app .care-family-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));background:#efdfca;padding:4px;gap:4px;margin:10px 0;border-radius:16px}
  .staff-app .care-family-tabs button{margin:0;white-space:normal;min-width:0;min-height:44px;padding:6px 3px;font-size:15px;border:0;box-shadow:none}
  .staff-app .care-family-tabs button[aria-pressed=false]{background:transparent;color:#54321c}
  .staff-app .care-family-link{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:12px 0}
  .staff-app .care-family-link a{padding:10px 0;color:inherit}
  .intake-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));gap:.55rem;align-items:start}
  .intake-choice{display:flex;flex-wrap:wrap;gap:.35rem}
  .intake-choice label{display:flex;align-items:center;padding:.32rem .45rem;border-radius:.5rem;border:1px solid #c8ded4;cursor:pointer}
  .intake-choice label:has(input:checked){background:#e4f1eb;border-color:#467b66}
  .checkin-signature{flex-basis:100%;min-width:0;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}.checkin-signature h4{user-select:none;-webkit-user-select:none}
  .signature-canvas{display:block;width:100%;height:auto;border:1px solid #a7cbb9;border-radius:.55rem;background:white;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
  .booking-warnings{flex-basis:100%;border:1px solid #d8ad6f;background:#fff7e9;color:#604119;border-radius:.7rem;padding:.55rem .65rem .55rem 2rem;margin:0}
  .photo-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:.6rem 0}
  .care-timeline-photo{width:min(100%,20rem);height:auto;border-radius:.85rem}
  .customer-dog-photo{width:6rem;height:6rem;object-fit:cover;border-radius:1rem}
  .delete-deposit{margin-inline-start:.75rem;background:#fff1ed;color:#8b3225;border-color:#e6a99b}
  .customer-request-review{display:grid;grid-template-columns:minmax(0,1fr);gap:.6rem}.customer-request-review :is(p,strong,textarea){max-width:100%;overflow-wrap:anywhere}.customer-request-review textarea{box-sizing:border-box;width:100%;min-height:5rem}
  dialog::backdrop{background:#203c3066}
  h2,p{margin:.15rem 0 .6rem}form{display:flex;flex-wrap:wrap;align-items:end;gap:.7rem}
  label{display:grid;gap:.2rem}input,textarea,select,button{font:inherit;padding:.55rem .7rem;border:1px solid #a7cbb9;border-radius:.6rem}
  button{background:var(--accent);color:#fff;cursor:pointer}button:disabled{opacity:.65} [hidden]{display:none}
  button[aria-pressed=false]{background:white;color:var(--accent);border-color:var(--line)}
  button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .workspace-menu,.settings-menu{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center}
  .settings-menu{margin-bottom:.65rem}
  .settings-icon{min-width:2.75rem}
  .settings-rate-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));flex-basis:100%;gap:.65rem}
  .settings-rate{display:grid;gap:.4rem;min-width:0;padding:.75rem;border:1px solid var(--line);border-radius:.7rem;background:var(--page)}
  .settings-rate h3,.settings-rate p{margin:0}
  .settings-rate input{min-width:0;width:100%;box-sizing:border-box}
  .settings-list-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:space-between;align-items:center;border-top:1px solid var(--line);margin-top:.7rem;padding:.55rem 0}
  .settings-list-row .settings-menu{margin:0}
  .settings-list-row strong{overflow-wrap:anywhere}
  .history-status{flex-basis:100%}
  .stay-due{display:table;margin:.35rem 0 .6rem;padding:.2rem .6rem;border-radius:1rem;background:#fff0d5;color:#68441a}
  .payment-entry{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:.35rem 0;padding:.4rem 0;border-bottom:1px solid var(--line)}
  .payment-entry p{margin:0;flex:1}
  .payment-remove{display:grid;place-items:center;min-width:2.75rem;min-height:2.75rem;margin:0}
  .payment-correction{margin:.6rem 0;padding:.6rem;border:1px solid var(--line);border-radius:.65rem}
  .payment-correction label{min-width:0}
  .payment-correction textarea{box-sizing:border-box;width:100%}
  .ledger-sheet{overflow:auto;background:white;border:1px solid var(--line);border-radius:.75rem}
  .ledger-sheet table{border-collapse:collapse;width:100%;min-width:34rem;text-align:start}
  .ledger-sheet th,.ledger-sheet td{padding:.65rem;vertical-align:top;text-align:start;border-bottom:1px solid var(--line)}
  .ledger-sheet th{background:var(--page)}.ledger-sheet p{margin:.2rem 0 .3rem;overflow-wrap:anywhere}
  .ledger-sheet tr:last-child td{border-bottom:0}
  .ledger-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:.6rem;padding:0;margin:0;border:0;flex-basis:100%;min-width:0}
  .ledger-fields :is(input,select){width:100%;min-width:0;box-sizing:border-box}
  #ledger-editor{width:min(42rem,calc(100% - 3rem))}
  #stays>article>button{margin-top:1rem}
`;

function main(intakeGroups,couponScreen,settingsScreen,ledgerScreen,dashboardScreen,reportScreen,applyTheme,themeLabels,ledgerKinds,ledgerCategories,canExport,installCarePhotoViewer,accountScreen,backupScreen,storedArchive,uiLabels,overnightPricing,prepareActivityVideo,uploadActivityFile,checkoutAction,checkoutView,passCheckoutWrites,extensionView,passExtensionWrites,renderFamilySummary,mountSectionTabs,bookingExtraPanel,linkExpiryDisplay,passBookingUi,passBookingWrites,shorteningView,pendingPassView,familyLinkControls,deliverCareBatch,reportTools,desk) {
  installCarePhotoViewer();
  const translateLabel=value=>Object.hasOwn(uiLabels,value) ? uiLabels[value] : value;
  for(const link of document.querySelectorAll('[data-ui-language]'))link.addEventListener('click',()=>{
    link.href='/?lang='+link.dataset.uiLanguage+location.hash;
  });
  const results = document.getElementById("stays");
  const message = document.getElementById("message");
  const more = document.getElementById("more");
  const qr = {href:"/api/payment-qr.jpg",hidden:true};
  fetch(qr.href, {method:"HEAD"}).then((response) => {
    qr.hidden = !response.ok || !response.headers.get("Content-Type")?.startsWith("image/jpeg");
  }).catch(() => {});
  const bookingSearch = document.getElementById("booking-search");
  const bookingQuery = document.getElementById("booking-query");
  const queries = {bookings:"", customers:""};
  const searchLabel = document.getElementById("directory-search-label");
  let cursor = null;
  let customerPage=1;
  let requestNumber = 0;
  const showFinance=document.body.dataset.staffAdmin==="1";
  let selected = document.body.dataset.staffCareOnly==='1' ? "care" : "dashboard";
  const modes = document.querySelectorAll("[data-mode]");
  const baht = new Intl.NumberFormat("th-TH", {style:"currency", currency:"THB"});
  const money=cents=>baht.format(cents/100);
  const parts = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Bangkok",
    year:"numeric", month:"2-digit", day:"2-digit"});
  let toastTimer, activeToast;
  function toast(text, failed=false) {
    clearTimeout(toastTimer);
    activeToast?.remove();
    const box=document.createElement("div");
    activeToast=box;
    box.className="lp-action-toast";
    box.dataset.state=failed?"error":"success";
    box.setAttribute("role",failed?"alert":"status");
    box.setAttribute("aria-atomic","true");
    const icon=document.createElement("span");
    icon.setAttribute("aria-hidden","true");
    icon.textContent=failed?"!":"✓";
    const host=document.activeElement?.closest("dialog[open]") || document.querySelector("dialog[open]") || document.body;
    (box.showPopover ? document.body : host).append(box);
    if(box.showPopover){
      box.setAttribute("popover","manual");
      try { box.showPopover(); } catch { box.removeAttribute("popover"); host.append(box); }
    }
    box.append(icon,document.createTextNode(text));
    toastTimer=setTimeout(()=>{box.remove();activeToast=null;},3000);
  }

  const statuses = {booked:"จอง", checked_in:"เข้าพัก", completed:"กลับบ้านแล้ว", cancelled:"ยกเลิกแล้ว"};
  const errors = {reward_review_required:document.documentElement.lang==='en'?'This booking uses free-night rewards. Manage changes in Rewards.':'รายการนี้ใช้สิทธิ์พักฟรี กรุณาจัดการการเปลี่ยนแปลงผ่าน Rewards',invalid:"กรุณาตรวจยอดและวันที่", forbidden:"สิทธิ์บัญชีถูกยกเลิก",
    balance_exceeded:"ยอดเกินยอดค้างหรือรายการถูกยกเลิก", not_found:"ไม่พบรายการเข้าพัก"};
  const node = (tag,text,icon) => {
    const el=Object.assign(document.createElement(tag),{textContent:text,className:tag==='article'?'card':''});
    if(tag==='button' && typeof icon==='string'){
      const source=document.getElementById('tool-'+icon);
      if(source?.content){el.prepend(source.content.cloneNode(true));el.dataset.tool=icon;}
    }
    return el;
  };
  const key = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
    (byte) => byte.toString(16).padStart(2, "0")).join("");

  const calendarToolbar = document.getElementById("calendar-toolbar");
  const calendarAnchor = document.getElementById("calendar-date");
  const calendarView = document.getElementById("calendar-view");
  const calendarTitle = document.getElementById("calendar-title");
  const calendarMonth = new Intl.DateTimeFormat("th-TH", {month:"long",year:"numeric",timeZone:"UTC"});
  const calendarWeekday = new Intl.DateTimeFormat("th-TH",{weekday:"short",timeZone:"UTC"});
  const calendarDay = new Intl.DateTimeFormat("th-TH",{day:"numeric",month:"short",timeZone:"UTC"});
  const isoDay = (date) => date.toISOString().slice(0,10);
  const shiftDay = (date, days) => new Date(date.valueOf() + days * 86400000);
  calendarAnchor.value = parts.format(new Date());
  const historyToolbar = document.getElementById("history-toolbar");
  const historyStart = document.getElementById("history-start");
  const historyEnd = document.getElementById("history-end");
  const historySearch = document.getElementById("history-search");
  const historyButtons = historyToolbar.querySelectorAll("[data-status]");
  const bangkokMonth = new Date(calendarAnchor.value + "T00:00:00Z");
  historyStart.value = calendarAnchor.value.slice(0,7) + "-01";
  historyEnd.value = isoDay(new Date(Date.UTC(bangkokMonth.getUTCFullYear(),bangkokMonth.getUTCMonth()+1,0)));
  let historyQuery = {start:historyStart.value,end:historyEnd.value,q:"",status:"all"};
  function applyHistory(status) {
    historyEnd.setCustomValidity(historyStart.value > historyEnd.value ? "วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น" : "");
    if (!historyToolbar.reportValidity()) return;
    historyQuery = {start:historyStart.value,end:historyEnd.value,q:historySearch.value,status};
    for (const item of historyButtons) item.setAttribute("aria-pressed",String(item.dataset.status === status));
    message.textContent = "";
    load(true);
  }
  historyToolbar.addEventListener("input",() => historyEnd.setCustomValidity(""));
  historyToolbar.addEventListener("submit",(event) => { event.preventDefault(); applyHistory(historyQuery.status); });
  for (const button of historyButtons) button.onclick = () => applyHistory(button.dataset.status);

  function calendarRange() {
    const anchor = new Date(calendarAnchor.value + "T00:00:00Z");
    if (!Number.isFinite(anchor.valueOf())) return null;
    if (calendarView.value === "day") return {start:anchor,end:anchor,anchor};
    const first = calendarView.value === "week"
      ? anchor : new Date(Date.UTC(anchor.getUTCFullYear(),anchor.getUTCMonth(),1));
    const last = calendarView.value === "week"
      ? first : new Date(Date.UTC(anchor.getUTCFullYear(),anchor.getUTCMonth()+1,0));
    return {start:shiftDay(first,-((first.getUTCDay()+6)%7)),end:shiftDay(last,(7-last.getUTCDay())%7),anchor};
  }
  function navigateCalendar(direction) {
    const range = calendarRange();
    if (!range) return;
    const {anchor} = range;
    const next = calendarView.value === "month"
      ? new Date(Date.UTC(anchor.getUTCFullYear(),anchor.getUTCMonth()+direction,1))
      : shiftDay(anchor,direction*(calendarView.value === "week" ? 7 : 1));
    calendarAnchor.value = isoDay(next);
    load(true);
  }
  document.getElementById("calendar-prev").onclick = () => navigateCalendar(-1);
  document.getElementById("calendar-next").onclick = () => navigateCalendar(1);
  document.getElementById("calendar-today").onclick = () => {
    calendarAnchor.value = parts.format(new Date());
    load(true);
  };
  calendarAnchor.addEventListener("change", () => load(true));
  calendarView.addEventListener("change", () => load(true));

  function renderCalendar(data,range) {
    const view = calendarView.value;
    calendarTitle.textContent = view === "month" ? calendarMonth.format(range.anchor)
      : view === "day" ? bookingDate.format(range.anchor)
        : [range.start,range.end].map((date) => bookingDate.format(date)).join(" – ");
    const grid = node("div");
    grid.className = "calendar-grid";
    grid.dataset.view = view;
    for (let day = range.start; day <= range.end; day = shiftDay(day,1)) {
      const date = isoDay(day);
      const cell = node("section");
      cell.className = "calendar-day";
      if (date === parts.format(new Date())) cell.dataset.today = "";
      if (view === "month" && day.getUTCMonth() !== range.anchor.getUTCMonth()) cell.dataset.muted = "";
      if (view === "month") {
        const heading = Object.assign(node("time"),{dateTime:date,className:"calendar-date"});
        heading.setAttribute("aria-label",bookingDate.format(day));
        heading.append(node("small",["อา.","จ.","อ.","พ.","พฤ.","ศ.","ส."][day.getUTCDay()]),
          node("strong",String(day.getUTCDate())));
        cell.append(heading);
      } else cell.append(node("strong", calendarWeekday.format(day) + " " + calendarDay.format(day)));
      for (const holiday of data.holidays) {
        if (date < holiday.starts_on || date > holiday.ends_on) continue;
        const label = node("span", "วันหยุด · " + holiday.name);
        label.className = "calendar-holiday";
        cell.append(label);
      }
      for (const booking of data.bookings) {
        if (date < booking.checkin || date > booking.checkout) continue;
        const label = (booking.dogs || booking.customer) + (booking.stay_pass_badge ? " · ★ Stay Pass" : "") + (booking.stay_id ? " · เช็กอินแล้ว" : "");
        const open = Object.assign(node("button",label),{type:"button",title:booking.booking_number || label});
        open.className = "calendar-booking";
        open.dataset.state = booking.stay_id ? "checked_in" : "pending";
        open.addEventListener("click", () => showBooking(booking.id));
        cell.append(open);
      }
      for(const request of data.requests||[]){
        if(date<request.form.checkin||date>request.form.checkout)continue;
        const open=Object.assign(node('button','รอยืนยัน · '+request.customer),{type:'button',className:'calendar-booking'});open.style.borderStyle='dashed';open.onclick=()=>showCustomerRequest(request.id);cell.append(open);
      }
      grid.append(cell);
    }
    results.replaceChildren(grid);
    if(showFinance)results.prepend(bookingForecastView(data.forecast));
    if(data.requests_truncated)results.prepend(node('p','คำขอจองจำนวนมาก กรุณาเลือกช่วงวันที่สั้นลงเพื่อดูครบ'));
  }

  const financeToolbar = document.getElementById("finance-toolbar");
  const financeFrom = document.getElementById("finance-from");
  const financeTo = document.getElementById("finance-to");
  financeFrom.value = financeTo.value = parts.format(new Date()).slice(0,7);
  financeToolbar.addEventListener("submit", (event) => {
    event.preventDefault();
    message.textContent = "";
    load(true);
  });

  function renderFinance(data) {
    const money = (cents) => baht.format(cents/100);
    const labels = {income_cents:"รายรับคงเหลือหลังหักส่วนที่คืน",refund_cents:"คืนเงิน",
      expense_cents:"รายจ่าย",cash_flow_cents:"กระแสเงินสดสุทธิ"};
    const cards = node("div");
    cards.className = "finance-totals";
    for (const [kind,label] of Object.entries(labels)) {
      const card = node("article");
      card.append(node("p",label),node("strong",money(data.totals[kind])));
      cards.append(card);
    }
    const maximum = Math.max(1,...data.trend.flatMap((month) => [month.income_cents,month.expense_cents]));
    results.replaceChildren(cards,node("h2","รายรับคงเหลือเทียบรายจ่าย · รายเดือน"));
    for (const month of data.trend) {
      const row = node("article");
      row.className = "finance-month";
      row.append(node("h3",calendarMonth.format(new Date(month.month + "-01"))));
      for (const [label,value] of [["รายรับคงเหลือ",month.income_cents],["รายจ่าย",month.expense_cents]]) {
        const bar = node("div");
        bar.className = "finance-bar";
        if (label === "รายจ่าย") bar.dataset.expense = "";
        const progress = Object.assign(node("progress"),{max:maximum,value:Math.max(0,value)});
        progress.setAttribute("aria-label",label);
        bar.append(node("span",label),node("strong",money(value)),progress);
        row.append(bar);
      }
      results.append(row);
    }
  }

  async function load(reset = false,keepCustomerPage=false) {
    if(reset&&!keepCustomerPage)customerPage=1;
    if(selected==="customers"&&reset)message.textContent=translateLabel("กำลังโหลด…");
    const requestId = ++requestNumber;
    if (reset) {
      cursor = null;
      document.getElementById("finance-home").append(financeToolbar);
      results.replaceChildren();
    }
    results.dataset.screen = selected;
    more.disabled = true;
    try {
      if(selected==='requests'){
        const response=await fetch('/api/booking-requests?after='+(cursor||0));if(!response.ok)throw Error();const data=await response.json();if(requestId!==requestNumber)return;
        cursor=data.nextAfter;more.hidden=!cursor;
        if(reset)results.append(node('p','การจองที่รอยืนยัน · '+data.count));
        for(const request of data.items){const card=node('article');card.append(node('h3',request.customer),node('p',request.reference+' · '+(displayDate(request.form.checkin)||'')+' – '+(displayDate(request.form.checkout)||'')),node('p',request.quote.lines.map(d=>d.name).join(', ')),node('strong',showFinance?money(request.quote.total_cents):'****'));const open=Object.assign(node('button','ตรวจและยืนยันการจอง'),{type:'button'});open.onclick=()=>showCustomerRequest(request.id);card.append(open);results.append(card);}
        if(!data.count)results.append(node('p','ยังไม่มีคำขอจองที่รอยืนยัน'));return;
      }
      if(selected==='backup'){more.hidden=true;backups.render();return;}
      if (selected === "dashboard") {
        more.hidden = true;
        const query = new URLSearchParams({from:financeFrom.value,to:financeTo.value});
        const response = await fetch("/api/dashboard?"+query);
        if (requestId !== requestNumber) return;
        if (response.status === 400) { message.textContent = "กรุณาตรวจช่วงเดือน (ไม่เกิน 120 เดือน)"; return; }
        if (!response.ok) throw Error();
        const data = await response.json();
        if (requestId === requestNumber) dashboard.render(data);
        return;
      }
      if (selected === "finance") {
        more.hidden = true;
        const query = new URLSearchParams({from:financeFrom.value,to:financeTo.value});
        const response = await fetch("/api/dashboard/finance?" + query);
        if (requestId !== requestNumber) return;
        if (response.status === 400) { message.textContent = "กรุณาตรวจช่วงเดือน (ไม่เกิน 120 เดือน)"; return; }
        if (!response.ok) throw Error();
        const data = await response.json();
        if (requestId === requestNumber) renderFinance(data);
        return;
      }
      if (selected === "reports") {
        more.hidden = true;
        const response = await fetch("/api/reports/"+reports.name()+"?"+reports.query());
        if (requestId !== requestNumber) return;
        if (response.status === 400) {message.textContent="กรุณาตรวจวันที่และเงื่อนไขรายงาน";return;}
        if (response.status === 422) {
          const data = await response.json();
          if (requestId === requestNumber) {
            reports.render(data);
            message.textContent=data.report.error==="report_range_too_long"
              ?"รายงานนี้เลือกช่วงได้สูงสุด 731 วัน"
              :"รายงานเกิน 5,000 รายการ กรุณาเลือกช่วงสั้นลงหรือเพิ่มตัวกรอง";
          }
          return;
        }
        if (!response.ok) throw Error();
        const data = await response.json();
        if (requestId === requestNumber) reports.render(data);
        return;
      }
      if (selected === "coupons") {
        const response = await fetch("/api/coupons?" + couponAdmin.query(cursor));
        if (!response.ok) throw Error();
        const data = await response.json();
        if (requestId !== requestNumber) return;
        cursor = data.nextBefore;
        couponAdmin.render(data);
        more.hidden = selected==="customers" || cursor === null;
        return;
      }
      if (selected === "settings") {
        more.hidden = true;
        const response = await fetch("/api/settings");
        if (!response.ok) throw Error();
        const data = await response.json();
        if (requestId === requestNumber) settingsAdmin.render(data);
        return;
      }
      if (selected === "ledger") {
        const response = await fetch("/api/transactions?" + ledger.query(cursor));
        if (!response.ok) throw Error();
        const data = await response.json();
        if (requestId !== requestNumber) return;
        cursor = data.nextBefore;
        ledger.render(data);
        more.hidden = !cursor;
        return;
      }
      if (selected === "calendar") {
        more.hidden = true;
        const range = calendarRange();
        if (!range) { message.textContent = "กรุณาเลือกวันที่"; return; }
        const query = new URLSearchParams({start:isoDay(range.start),end:isoDay(range.end)});
        const response = await fetch("/api/bookings/calendar?" + query);
        if (!response.ok) throw Error();
        const data = await response.json();
        if (requestId === requestNumber) renderCalendar(data,range);
        return;
      }
      const directory = selected === "bookings" || selected === "customers";
      const directoryPath = selected === "bookings" ? "/api/bookings/pending" : "/api/customers";
      let url = "/api/stays/" + selected + (cursor ? "?" + new URLSearchParams({before:cursor}) : "");
      if (directory) url = directoryPath + "?" + new URLSearchParams({after:cursor || 0,q:queries[selected]});
      if(selected==="customers")url+="&page="+customerPage+"&"+new URLSearchParams(new FormData(document.getElementById("customer-filter-form")));
      if (selected === "history") {
        const query = new URLSearchParams(historyQuery);
        if (cursor) query.set("before",cursor);
        url = "/api/stays/history?" + query;
      }
      const response = await fetch(url);
      if (requestId === requestNumber && selected === "history" && response.status === 400) {
        message.textContent = "กรุณาตรวจช่วงวันที่และคำค้นหา";
        more.hidden = true;
        return;
      }
      if (!response.ok) throw Error();
      const data = await response.json();
      if (requestId !== requestNumber) return;
      if (directory) {
        cursor = data.nextAfter;
        if(showFinance && selected === "bookings" && !results.querySelector(".booking-forecast")) results.prepend(bookingForecastView(data.forecast));
        const render = selected === "bookings" ? bookingCard : customerCard;
        if(selected==='customers'){
          customerPage=data.page;document.dispatchEvent(new CustomEvent('customer-directory-results',{detail:{total:data.total,all:data.stats.customers}}));
          message.textContent='';
          const stats=Object.assign(node('div'),{className:'lp-directory-stats'});
          for(const [label,value] of [["ลูกค้าทั้งหมด",data.stats.customers],["สุนัขทั้งหมด",data.stats.dogs],["Paws VIP",data.stats.vip]]){const item=node('div');item.append(node('small',translateLabel(label)),node('strong',String(value)));stats.append(item);}results.append(stats);
        }
        for (const record of data[selected]) results.append(render(record));
        if(selected==='customers'){
          if(!data.customers.length)results.append(node('p',translateLabel('ไม่พบลูกค้า')));
          const nav=Object.assign(node('nav'),{className:'lp-pagination'});nav.setAttribute('aria-label',translateLabel('หน้ารายชื่อลูกค้า'));
          const add=(label,page,disabled=false)=>{const b=Object.assign(node('button',label),{type:'button',disabled});if(page===customerPage)b.setAttribute('aria-current','page');b.onclick=()=>{customerPage=page;load(true,true);};nav.append(b);};
          add(translateLabel('ก่อนหน้า'),Math.max(1,customerPage-1),customerPage===1);
          const pages=[...new Set([1,...Array.from({length:5},(_,i)=>customerPage-2+i).filter(p=>p>0&&p<=data.totalPages),data.totalPages])].sort((a,b)=>a-b);
          let last=0;for(const p of pages){if(last&&p-last>1)nav.append(node('span','…'));add(String(p),p);last=p;}
          add(translateLabel('ถัดไป'),Math.min(data.totalPages,customerPage+1),customerPage>=data.totalPages);results.append(nav,node('small',translateLabel('พบลูกค้า')+' '+data.total+' · '+translateLabel('หน้าละ 25 ราย')));
        }
      } else {
        cursor = data.nextBefore;
        for (const stay of data.stays) results.append(card(stay));
      }
      if (!results.childElementCount || (selected === "bookings" && !results.querySelector(".reservation-card"))) results.append(node("p", {
        customers:"ไม่พบลูกค้า", bookings:"ไม่พบการจองที่รอเช็กอิน", current:"ไม่มีสุนัขที่กำลังเข้าพัก",
        outstanding:"ไม่มียอดค้างชำระ", history:"ไม่พบการเข้าพักตามตัวกรอง",
      }[selected]));
      more.hidden = cursor === null;
    } catch {
      if (requestId !== requestNumber) return;
      message.textContent = "โหลดรายการไม่ได้ กรุณาลองใหม่";
      more.hidden = selected==="customers";
      if(selected==="customers"){const retry=Object.assign(node("button",translateLabel("ลองใหม่")),{type:"button"});retry.onclick=()=>load(true,true);results.append(retry);}
    } finally {
      if (requestId === requestNumber) more.disabled = false;
    }
  }

  const bookingDate = new Intl.DateTimeFormat("th-TH", {dateStyle:"medium", timeZone:"UTC"});
  const customerDialog = document.getElementById("customer-detail");
  const addCustomer = document.getElementById("add-customer");
  const customerContent = document.getElementById("customer-content");
  let customerRequest;
  document.getElementById("close-customer").addEventListener("click", () => customerDialog.close());
  customerDialog.addEventListener("close", () => customerRequest?.abort());

  addCustomer.addEventListener("click", () => customerEditor());

  let pendingCustomer;
  function contactNode(tag,value){
    const el=node(tag);
    el.innerHTML=contactHtml(value,parseSocial,socialMark);
    return el;
  }
  function ownerContact(el,customer,includeName){
    el.replaceChildren();
    for(const part of [includeName&&customer.name,customer.owner_phone,customer.line_id&&contactNode('span',customer.line_id),!includeName&&customer.emergency_address]){
      if(part)el.append(el.hasChildNodes()?' · ':'',part);
    }
  }
  function customerEditor(customer,onSaved = null) {
    const editing = Boolean(customer);
    const attempt = editing ? null : pendingCustomer;
    customerRequest?.abort();
    if (!customerDialog.open) customerDialog.showModal();
    const form = node("form");
    let social;
    const inputs = {};
    for (const [field, label, limit] of [
      ["name","ชื่อลูกค้า",120], ["owner_phone","เบอร์โทร",50], ["line_id","Line ID / Facebook",120],
      ["emergency_address","ที่อยู่ฉุกเฉิน",500], ["note","หมายเหตุ",800],
    ]) {
      const input = node(limit >= 500 ? "textarea" : "input");
      Object.assign(input, {maxLength:limit, required:field === "name",
        value:customer?.[field] ?? attempt?.[field] ?? ""});
      if(field==='line_id'){
        social=socialPicker(node,input,parseSocial,document.documentElement.lang==='en',socialMark);
        form.append(social.box);continue;
      }
      if (field === "owner_phone") input.type = "tel";
      const caption = node("label", label);
      caption.append(input);
      inputs[field] = input;
      form.append(caption);
    }
    const status = node("p", attempt ? "กรุณาส่งข้อมูลเดิมอีกครั้งเพื่อยืนยันผล" : "");
    status.setAttribute("role", "status");
    const submit = node("button", "บันทึก");
    form.append(submit, status);
    customerContent.replaceChildren(node("h3", editing ? "แก้ไขข้อมูลลูกค้า" : "เพิ่มลูกค้า"), form);
    const back = Object.assign(node("button", "กลับไปดูข้อมูล"), {type:"button"});
    if (editing) {
      back.addEventListener("click", () => showCustomer(customer.id));
      customerContent.append(back);
    }
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const values = Object.fromEntries(Object.entries(inputs).map(([field, input]) => [field, input.value.trim()]));
      values.line_id=social.read();
      if(values.line_id===null)return;
      if (!values.name) {
        status.textContent = "กรุณาระบุชื่อลูกค้า";
        return;
      }
      if (!editing && pendingCustomer && Object.keys(values).some((field) => values[field] !== pendingCustomer[field])) {
        status.textContent = "ส่งข้อมูลเดิมอีกครั้งเพื่อยืนยันผลการบันทึกครั้งก่อน";
        return;
      }
      const body = editing ? values : pendingCustomer || {...values, key:key()};
      if (!editing) pendingCustomer = body;
      submit.disabled = true;
      try {
        const response = await fetch("/api/customers" + (editing ? "/" + customer.id : ""), {
          method:editing ? "PUT" : "POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body),
        });
        const result = await response.json();
        if (!response.ok) {
          if (!editing && response.status < 500) pendingCustomer = null;
          status.textContent = "บันทึกไม่ได้ กรุณาตรวจข้อมูล";
          return;
        }
        toast("บันทึกข้อมูลลูกค้าแล้ว");
        if (!editing) pendingCustomer = null;
        if(onSaved && form.isConnected && customerDialog.open){customerDialog.close();await onSaved({...values,id:result.id});}
        else {
          await Promise.all([form.isConnected && customerDialog.open && showCustomer(result.id),
            selected === "customers" && load(true,true)]);
        }
        message.textContent = "";
      } catch {
        status.textContent = "ยังยืนยันผลไม่ได้ กรุณาลองส่งข้อมูลเดิมอีกครั้ง";
      } finally {
        submit.disabled = false;
      }
    });
  }

  async function removeCustomer(customer, button) {
    if (!confirm("นำ " + customer.name + " ออกจากรายชื่อลูกค้าที่ใช้งานและเก็บประวัติไว้หรือไม่?")) return;
    button.disabled = true;
    try {
      const response = await fetch("/api/customers/" + customer.id, {method:"DELETE"});
      if (!response.ok) throw Error();toast("นำลูกค้าออกจากรายการแล้ว");
      if (button.isConnected && customerDialog.open) customerDialog.close();
      if (selected === "customers") await load(true);
      message.textContent = "";
    } catch {
      if (button.isConnected) document.getElementById("customer-status").textContent = "นำลูกค้าออกไม่ได้ กรุณาลองใหม่";
    } finally {
      button.disabled = false;
    }
  }

  function cardDogs(record) {
    let dogs=record.dog_photos;
    if(typeof dogs === "string"){try{dogs=JSON.parse(dogs);}catch{return [];}}
    return Array.isArray(dogs)?dogs:[];
  }
  function cardPetPhoto(dog) {
    const photo=Object.assign(node("img"),{alt:dog.name,loading:"lazy",decoding:"async",width:76,height:76,
      src:dog.has_photo ? "/api/customers/"+dog.customer_id+"/dogs/"+dog.id+"/photo" : "/static/little-paws-icon.png"});
    photo.onerror=()=>{photo.onerror=null;photo.src="/static/little-paws-icon.png";};
    return photo;
  }
  function cardDogPhotos(record) {
    const gallery=Object.assign(node("div"),{className:"record-dog-photos"});
    for(const dog of cardDogs(record)){
      const figure=node("figure"),photo=cardPetPhoto(dog);
      figure.append(photo,node("figcaption",dog.name));gallery.append(figure);
    }return gallery;
  }

  function customerBookingButton(customer) {
    const button=Object.assign(node('button','เพิ่มการจอง','plus'),{type:'button',className:'customer-add-booking'});
    button.onclick=()=>{
      const start=()=>{
        if(mobileStaffScreen()&&!mobileBooking)openBookingPage(customer);
        else bookingEditor(null,false,null,false,null,customer);
      };
      if(customerDialog.open){
        customerDialog.addEventListener('close',start,{once:true});
        customerDialog.close();
      }else start();
    };
    return button;
  }
  function customerCard(customer) {
    const article = Object.assign(node("article"),{className:"card customer-directory-card"});
    const details = Object.assign(node("button", "ดูข้อมูลลูกค้า",'user'), {type:"button"});
    details.addEventListener("click", () => showCustomer(customer.id));
    const initial=Object.assign(node("span",Array.from(customer.name || "?")[0]),{className:"customer-initial"});initial.setAttribute("aria-hidden","true");
    const copy=node("div");copy.append(node("h2",customer.name));
    const phone=String(customer.owner_phone||'').trim(),dial=phone.replace(/[\s().-]/g,'');
    const callable=/^\+?\d{7,15}$/.test(dial);
    const contact=node(callable?'a':'span',phone|| (document.documentElement.lang==='en'?'No phone number':'ยังไม่มีเบอร์โทร'));
    contact.className='directory-phone';
    if(callable)contact.href='tel:'+dial;
    const icon=node('span','☎');icon.setAttribute('aria-hidden','true');contact.prepend(icon);
    copy.append(contact,node("p","สุนัข " + customer.dog_count + " ตัว"));
    if(customer.is_vip)copy.append(Object.assign(node('span','♛ Paws VIP'),{className:'lp-vip-badge'}));
    const facts=Object.assign(node('div'),{className:'lp-customer-facts'});for(const [label,value] of [["พักสำเร็จ",customer.completed_stays+' '+translateLabel('ครั้ง')],["วันเข้าพักสะสม",customer.completed_days+' '+translateLabel('วัน')],["รับชำระสุทธิ",baht.format(customer.net_paid_cents/100)]])facts.append(node('span',translateLabel(label)+' · '+value));
    const en=document.documentElement.lang==='en',t=(th,eng)=>en?eng:th;
    facts.lastChild.textContent=t('ยอดใช้จ่ายสะสม','Total spending')+' · '+baht.format(customer.spend_cents/100);
    facts.append(node('span',t('เข้าพักล่าสุด','Last stay')+' · '+(customer.last_stay?new Intl.DateTimeFormat(en?'en-GB':'th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'}).format(new Date(customer.last_stay+'T12:00:00+07:00')):t('ยังไม่เคยเข้าพัก','No stays yet'))));
    const badges=Object.assign(node('div'),{className:'customer-directory-badges'});if(customer.has_pass)badges.append(node('span',t('Stay Pass ใช้ได้','Stay Pass available')));if(customer.advance_cents>0)badges.append(node('span',t('เงินฝาก ','Deposit ')+baht.format(customer.advance_cents/100)));if(customer.due_cents>0)badges.append(node('span',t('ค้างชำระ ','Due ')+baht.format(customer.due_cents/100)));copy.append(badges);
    const actions=Object.assign(node('div'),{className:'customer-booking-actions'});
    details.className='secondary';
    actions.append(details,customerBookingButton(customer));
    article.append(initial,copy,cardDogPhotos(customer),facts,actions);
    return article;
  }

  document.addEventListener('customer-directory-change',()=>{if(selected==='customers')load(true);});

  const sizes = {small:"เล็ก",medium:"กลาง",large:"ใหญ่",xl:"ใหญ่พิเศษ (XL)"};
  const yesNo = {yes:"ใช่",no:"ไม่ใช่"};
  const genders = {male:"เพศผู้",female:"เพศเมีย"};
  const neutered = {yes:"ทำหมันแล้ว",no:"ยังไม่ทำหมัน"};
  const dogAttempts = new Map();

  function readProfile(dog) {
    try { return JSON.parse(dog?.profile) || {}; } catch { return {}; }
  }

  function dogEditor(customerId, dog, fromBooking=false, page=null) {
    customerRequest?.abort();
    const t=(th,en)=>document.documentElement.lang==='en'?en:th;
    const profile = readProfile(dog);
    const attempt = dog ? null : dogAttempts.get(customerId);
    const values = attempt || {...profile,...dog};
    const form = node("form");
    const inputs = {};
    function field(name, label, type, setting) {
      const input = node(type === "select" ? "select" : type === "textarea" ? "textarea" : "input");
      if (type === "select") {
        for (const [value, text] of Object.entries(setting)) input.append(new Option(text, value));
      } else if (type !== "textarea") input.type = type;
      if (typeof setting === "number") input.maxLength = setting;
      if (type === "checkbox") input.checked = Boolean(values[name]);
      else input.value = values[name] ?? (name === "size" ? "small" : "");
      input.required = name === "name";
      const caption = node("label", label);
      caption.append(input);
      inputs[name] = input;
      form.append(caption);
    }
    field("name","ชื่อสุนัข","text",120);
    field("size","ขนาด","select",sizes);form.append(node('small',t('สายพันธุ์ช่วยแนะนำขนาดเริ่มต้น สามารถเลือกขนาดเองได้ตามตัวน้อง เช่น ลูกสุนัข','Breed suggests an initial size. You can choose the current size yourself, including for puppies.')));
    field("breed","สายพันธุ์","text",120);
    const breedList=node('datalist');breedList.id='dog-breed-options';inputs.breed.setAttribute('list',breedList.id);inputs.breed.autocomplete='off';form.append(breedList);
    const breedId=Object.assign(node('input'),{type:'hidden',value:values.breed_id||''});inputs.breed_id=breedId;form.append(breedId);
    let breedChoices=[];
    inputs.breed.required=true;
    inputs.breed.addEventListener('input',()=>{
      const choice=breedChoices.find(b=>b.label===inputs.breed.value||b.name_th===inputs.breed.value||b.name_en===inputs.breed.value);
      breedId.value=choice?.id||'';inputs.breed.setCustomValidity(choice?'':'กรุณาเลือกสายพันธุ์จากรายการ');
      if(choice)inputs.size.value=choice.size;
    });
    fetch('/api/settings/breeds').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
      if(!form.isConnected)return;
      breedChoices=data.breeds.map(b=>({...b,label:b.name_th+' / '+b.name_en+' · '+({small:'S',medium:'M',large:'L',xl:'XL'})[b.size]}));
      breedList.replaceChildren(...breedChoices.map(b=>new Option(b.aliases.join(' / '),b.label)));
      const current=breedChoices.find(b=>b.id===breedId.value);
      if(current)inputs.breed.value=current.label;
    }).catch(()=>{inputs.breed.setCustomValidity('โหลดสายพันธุ์ไม่ได้ กรุณาลองใหม่');});
    field("gender","เพศ","select",{"":"—", ...genders});
    field("neutered","สถานะทำหมัน","select",{"":"—", ...neutered});
    field("weight","น้ำหนัก (กก.)","text",6);
    field("birth_date","วันเกิด","date");
    field("birth_estimated","วันเกิดโดยประมาณ","checkbox");
    field("age_years","ระบุอายุแทนวันเกิด (ปี)","text",2);
    field("age_months","ระบุอายุแทนวันเกิด (เดือน)","text",2);
    field("vaccinated","วัคซีนพื้นฐานใน 1 ปีที่ผ่านมา","select",{"":"—", ...yesNo});
    field("rabies","วัคซีนพิษสุนัขบ้าใน 1 ปีที่ผ่านมา","select",{"":"—", ...yesNo});
    field("flea_tick","ป้องกันเห็บหมัดใน 1 เดือนที่ผ่านมา","select",{"":"—", ...yesNo});
    field("medical_history","ประวัติสุขภาพ / แพ้อาหาร","textarea",600);
    field("required_care","โรคประจำตัว / การดูแลที่ต้องการ","textarea",600);
    field("medications","ยาประจำตัว","textarea",600);
    field("note","นิสัย / ข้อควรระวัง","textarea",600);
    if (dog) {
      inputs.birth_date.addEventListener("change", () => {
        inputs.age_years.value = "";
        inputs.age_months.value = "";
        inputs.birth_estimated.checked = false;
      });
    }
    const status = node("p", attempt ? "ส่งข้อมูลเดิมอีกครั้งเพื่อยืนยันผล" : "");
    status.setAttribute("role","status");
    const submit = node("button","บันทึกข้อมูลสุนัข");
    const back = Object.assign(node("button",fromBooking?"กลับไปหน้าจอง":"กลับไปดูข้อมูลลูกค้า"), {type:"button"});
    back.addEventListener("click", () => page?page.back():fromBooking?customerDialog.close():showCustomer(customerId));
    if(dog){const careBook=Object.assign(node('button','สมุดดูแลจากผู้ปกครอง'),{type:'button'});careBook.dataset.familyCareDog=String(dog.id);form.append(careBook);}
    form.append(submit, back, status);
    (page?.pet || customerContent).replaceChildren(node("h3", dog ? "แก้ไขสุนัข" : "เพิ่มสุนัข"), form);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const values = Object.fromEntries(Object.entries(inputs).map(([field,input]) =>
        [field,input.type === "checkbox" ? input.checked : input.value.trim()]));
      if(!values.breed_id){inputs.breed.setCustomValidity('กรุณาเลือกสายพันธุ์จากรายการ');inputs.breed.reportValidity();return;}
      const pending = dog ? null : dogAttempts.get(customerId);
      if (pending && Object.keys(values).some((field) => values[field] !== pending[field])) {
        status.textContent = "ส่งข้อมูลเดิมอีกครั้งเพื่อยืนยันผลการบันทึกครั้งก่อน";
        return;
      }
      const body = dog ? values : pending || {...values,key:key()};
      if (!dog) dogAttempts.set(customerId, body);
      submit.disabled = true;
      try {
        const response = await fetch("/api/customers/" + customerId + "/dogs" + (dog ? "/" + dog.id : ""), {
          method:dog ? "PUT" : "POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body),
        });
        if (!response.ok) {
          if (!dog && response.status < 500) dogAttempts.delete(customerId);
          status.textContent = "บันทึกไม่ได้ กรุณาตรวจชื่อ วันเกิด อายุ และน้ำหนัก";
          return;
        }
        toast("บันทึกข้อมูลสุนัขแล้ว");
        if (!dog) dogAttempts.delete(customerId);
        if(page){if(page.pet.contains(form))page.petSaved();return;}
        if(fromBooking && form.isConnected && customerDialog.open){customerDialog.close();return;}
        await Promise.all([form.isConnected && customerDialog.open && showCustomer(customerId),
          selected === "customers" && load(true,true)]);
      } catch {
        status.textContent = "ยังยืนยันผลไม่ได้ กรุณาลองส่งข้อมูลเดิมอีกครั้ง";
      } finally {
        submit.disabled = false;
      }
    });
  }

  async function removeDog(customerId, dog, button) {
    if (!confirm("นำ " + dog.name + " ออกจากรายชื่อสุนัขโดยเก็บประวัติไว้หรือไม่?")) return;
    button.disabled = true;
    try {
      const response = await fetch("/api/customers/" + customerId + "/dogs/" + dog.id, {method:"DELETE"});
      if (!response.ok) throw Error();toast("นำสุนัขออกจากรายชื่อแล้ว");
      await Promise.all([button.isConnected && customerDialog.open && showCustomer(customerId),
        selected === "customers" && load(true,true)]);
    } catch {
      if (button.isConnected) document.getElementById("customer-status").textContent = "นำสุนัขออกไม่ได้ กรุณาลองใหม่";
    } finally {
      button.disabled = false;
    }
  }

  function dogAge(birth) {
    const [year,month,day] = parts.format(new Date()).split("-").map(Number);
    let months = (year - birth.getUTCFullYear()) * 12 + month - 1 - birth.getUTCMonth();
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (Math.min(lastDay, birth.getUTCDate()) > day) months -= 1;
    return Math.floor(months / 12) + " ปี " + (months % 12) + " เดือน";
  }

  async function resizedPhoto(file) {
    if (file.size > 7 * 1024 * 1024) throw Error("กรุณาเลือกรูปไม่เกิน 7 MB");
    const url = URL.createObjectURL(file);
    try {
      const source = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(Error("เปิดรูปนี้ไม่ได้ กรุณาเลือกรูปที่อุปกรณ์รองรับ"));
        image.src = url;
      });
      const scale = Math.min(1, 1024 / Math.max(source.naturalWidth, source.naturalHeight));
      const canvas = node("canvas");
      canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
      const context = canvas.getContext("2d", {alpha:false});
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.84,0.7,0.5]) {
        const output = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (output?.type === "image/jpeg" && output.size <= 512 * 1024) return output;
      }
      throw Error("ย่อรูปให้มีขนาดเหมาะสมไม่ได้ กรุณาเลือกรูปอื่น");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function photoActions(customerId, dog) {
    const actions = node("div");
    actions.className = "photo-actions";
    const status = node("span", "");
    status.setAttribute("role", "status");
    const buttons = [];
    for (const [label,capture] of [["เลือกรูป",false],["📷 ถ่ายรูป",true]]) {
      const input = Object.assign(node("input"), {type:"file",accept:"image/*",hidden:true});
      if (capture) input.setAttribute("capture","environment");
      const button = Object.assign(node("button", label), {type:"button"});
      button.addEventListener("click", () => input.click());
      buttons.push(button);
      actions.append(input, button);
      input.addEventListener("change", async () => {
        const file = input.files[0];
        input.value = "";
        if (!file) return;
        buttons.forEach((item) => { item.disabled = true; });
        status.textContent = "กำลังย่อและบันทึกรูป…";
        try {
          const photo = await resizedPhoto(file);
          const response = await fetch("/api/customers/" + customerId + "/dogs/" + dog.id + "/photo", {
            method:"PUT", headers:{"Content-Type":"image/jpeg"}, body:photo,
          });
          if (!response.ok) throw Error("บันทึกรูปไม่ได้ กรุณาลองใหม่");
          if (actions.isConnected && customerDialog.open) {
            await showCustomer(customerId);
            document.getElementById("customer-status").textContent = "บันทึกรูปสุนัขแล้ว";
          }
        } catch (error) {
          status.textContent = error.message || "บันทึกรูปไม่ได้ กรุณาลองใหม่";
        } finally {
          buttons.forEach((item) => { item.disabled = false; });
        }
      });
    }
    actions.append(status);
    return actions;
  }

  function dogCard(customerId, dog) {
    const item = Object.assign(node("article"),{className:"card customer-dog-card"});
    item.append(node("h4", dog.name));
    const photo=Object.assign(node("img"),{className:"customer-dog-photo",alt:dog.name,loading:"lazy",
      src:dog.has_photo ? "/api/customers/"+customerId+"/dogs/"+dog.id+"/photo" : "/static/little-paws-icon.png"});
    photo.onerror=()=>{photo.onerror=null;photo.src="/static/little-paws-icon.png";};item.prepend(photo);
    const profile = readProfile(dog);
    const birth = new Date(profile.birth_date);
    const facts = [
      sizes[dog.size], profile.breed, genders[profile.gender], neutered[profile.neutered],
      profile.birth_date && Number.isFinite(birth.getTime())
        ? (profile.birth_estimated ? "วันเกิดโดยประมาณ " : "วันเกิด ") + bookingDate.format(birth) + " (" + dogAge(birth) + ")" : "",
    ].filter(Boolean);
    if (facts.length) item.append(node("p", facts.join(" · ")));
    if (dog.note) item.append(node("p", dog.note));
    const edit = Object.assign(node("button", "แก้ไขสุนัข"), {type:"button"});
    edit.addEventListener("click", () => dogEditor(customerId, dog));
    const remove = Object.assign(node("button", "นำออกจากรายชื่อ"), {type:"button",className:"delete-deposit"});
    remove.addEventListener("click", () => removeDog(customerId, dog, remove));
    const actions=Object.assign(node("div"),{className:"record-actions"});const careBook=Object.assign(node('button','สมุดดูแลจากผู้ปกครอง'),{type:'button'});careBook.dataset.familyCareDog=String(dog.id);actions.append(edit,careBook,remove);
    item.append(photoActions(customerId,dog),actions);
    return item;
  }

  async function showCustomerRequest(id){
    const en=document.documentElement.lang==='en',t=(a,b)=>en?b:a;
    if(!bookingDialog.open)bookingDialog.showModal();bookingContent.replaceChildren(node('p','กำลังโหลด…'));
    try{
      const response=await fetch('/api/booking-requests/'+id);if(!response.ok)throw Error();const request=await response.json();
      if(request.status==='confirmed'){await showBooking(request.booking_id);return;}
      const form=node('form'),status=node('p'),reason=Object.assign(node('textarea'),{maxLength:500});form.className='customer-request-review';
      form.append(node('h3',t('ตรวจคำขอจอง','Review booking request')+' · '+request.reference),node('p',request.customer+' · '+request.owner_phone),node('p',displayDate(request.form.checkin)+' '+request.form.checkinTime+' – '+displayDate(request.form.checkout)+' '+request.form.checkoutTime),node('p',({overnight:t('ฝากค้างคืน','Overnight'),daycare:'Day Care',monthly:t('รายเดือน','Monthly')})[request.form.service]+' · '+request.form.quantity100/100),node('p',request.quote.lines.map(d=>d.name+' · '+({small:'S',medium:'M',large:'L',xl:'XL'})[d.size]+' · '+money(d.rate_cents)).join(' / ')),node('strong',money(request.quote.total_cents)),node('p',request.form.note||''));
      let contactVerified=null;
      if(request.access_request)for(const item of [...form.children].slice(2))item.remove();
      if(request.registration){
        form.prepend(node('p',request.access_request?t('ขอลิงก์จองส่วนตัว · ไม่สร้างบัญชีใหม่','Private-link request · no new account'):t('ลูกค้าใหม่ · ข้อมูลรอตรวจสอบ','New family · information pending review')));
        form.append(contactNode('p',request.line_id||'—'));
        for(const pet of request.pets||[]){const card=node('article');card.append(node('h4',pet.name+' · '+pet.size.toUpperCase()));if(pet.has_photo){const image=Object.assign(node('img'),{src:'/api/booking-requests/'+id+'/photo/'+pet.key,alt:pet.name,loading:'lazy'});image.style.cssText='width:110px;height:110px;object-fit:cover;border-radius:14px';card.append(image);}for(const [k,label] of [['vaccinated',t('วัคซีนพื้นฐาน','Core vaccines')],['rabies',t('วัคซีนพิษสุนัขบ้า','Rabies vaccine')],['flea_tick',t('ป้องกันเห็บหมัด','Flea & tick prevention')]])card.append(node('p',label+' · '+({yes:t('ได้รับแล้ว','Received'),no:t('ยังไม่ได้รับ','Not received'),unknown:t('ไม่แน่ใจ','Unknown')})[pet.profile.health_declarations?.[k]||'unknown']));card.append(node('small',t('ข้อมูลที่ผู้ปกครองแจ้ง กรุณาตรวจสอบก่อนรับเข้าพัก','Guardian-reported information. Review before accepting the stay.')));form.append(card);}
        contactVerified=Object.assign(node('input'),{type:'checkbox'});const label=node('label',t('ตรวจข้อมูลและติดต่อยืนยันผู้ปกครองแล้ว','I reviewed the details and verified the guardian through their contact channel'));label.prepend(contactVerified);form.append(label);
      }
      const approve=Object.assign(node('button',t('ยืนยันการจอง','Confirm booking')),{type:'submit'}),decline=Object.assign(node('button',t('ไม่รับคำขอจอง','Decline request')),{type:'button',className:'secondary'}),label=node('label',t('เหตุผลกรณีไม่รับคำขอ','Reason for declining'));label.append(reason);form.append(label,approve,decline,status);bookingContent.replaceChildren(form);let warningToken,review_hash;
      async function review(action){if(action==='approve'&&contactVerified&&!contactVerified.checked){status.textContent=t('กรุณาตรวจและยืนยันข้อมูลผู้ปกครองก่อน','Please verify the guardian before approving');return;}approve.disabled=decline.disabled=true;try{const r=await fetch('/api/booking-requests/'+id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,reason:reason.value,warningToken,review_hash,contact_verified:contactVerified?.checked})}),result=await r.json();
        if(result.status==='existing_customer_review_required'){status.replaceChildren(node('p',t('พบข้อมูลลูกค้าเดิมหรือข้อมูลยังไม่ชัดเจน กรุณาตรวจและส่งลิงก์ส่วนตัว ไม่สร้างบัญชีซ้ำ','Existing or unclear customer details. Review and send the private link; no duplicate account will be created.')));for(const customer of result.customers||[]){const open=Object.assign(node('button',customer.name),{type:'button'});open.onclick=()=>{bookingDialog.close();showCustomer(customer.id);};status.append(open);}return;}
        if(result.status==='access_ready'){bookingDialog.close();await showCustomer(result.customer_id);refreshCareNotifications();return;}
        if(result.status==='warning'){warningToken=result.token;status.textContent=t('กรุณาตรวจข้อควรระวัง แล้วกดยืนยันอีกครั้ง: ','Review these warnings, then confirm again: ')+result.warnings.map(w=>({holiday:t('ตรงกับวันหยุดร้าน','Shop holiday'),overlap:t('สุนัขมีรายการจองซ้อน','Overlapping booking for this pet'),capacity:t('เกินความจุที่ตั้งไว้','Configured capacity exceeded')})[w]||String(w)).join(' · ');return;}
        if(result.status==='price_changed'){review_hash=result.review_hash;status.textContent=t('ราคาปัจจุบันเปลี่ยนจาก ','The current price changed from ')+money(result.original_cents)+' → '+money(result.total_cents)+t(' กรุณาตรวจแล้วกดยืนยันอีกครั้ง',' Review and confirm again.');return;}
        if(!r.ok||result.status!=='saved')throw Error(t('บันทึกไม่ได้ กรุณาตรวจหรือโหลดใหม่','Unable to save. Please review or reload.')+' ('+result.status+')');refreshCareNotifications();if(result.password_setup_url){const box=node('section');box.append(node('h3',t('ยืนยันแล้ว','Confirmed')),node('p',t('ส่งลิงก์ตั้งรหัสผ่านนี้ให้ลูกค้าผ่านช่องทางเดิม ลิงก์ใช้ครั้งเดียวภายใน 24 ชั่วโมง','Send this one-time password setup link through the known contact channel. Valid for 24 hours.')),node('code',result.password_setup_url));const copy=Object.assign(node('button',t('คัดลอกลิงก์','Copy link')),{type:'button'});copy.onclick=()=>navigator.clipboard.writeText(result.password_setup_url);box.append(copy);if(result.id){const open=Object.assign(node('button',t('เปิดการจอง','Open booking')),{type:'button'});open.onclick=()=>showBooking(result.id);box.append(open);}bookingContent.replaceChildren(box);return;}if(result.id)await showBooking(result.id);else{bookingDialog.close();load(true);}
      }catch(e){status.textContent=e.message;}finally{approve.disabled=decline.disabled=false;}}
      form.onsubmit=e=>{e.preventDefault();review('approve');};decline.onclick=()=>{if(!reason.value.trim()){reason.focus();status.textContent=t('กรุณาระบุเหตุผล','Please enter a reason');return;}if(confirm(t('ยืนยันไม่รับคำขอจองนี้?','Decline this booking request?')))review('decline');};
    }catch{bookingContent.replaceChildren(node('p','โหลดข้อมูลการจองไม่ได้ กรุณาลองใหม่'));}
  }
  function customerFamilyLink(id,text,signal,refresh){
    const panel=node('details'),summary=node('summary',text('จัดการลิงก์ครอบครัว','Manage family link'));
    panel.className='customer-family-link';
    const profile=node('div'),status=node('p');
    status.setAttribute('role','status');
    panel.append(summary,status,profile);
    function field(label,type='text'){
      const wrap=node('label',label),input=node('input');input.type=type;
      if(type==='checkbox')wrap.prepend(input);else wrap.append(input);
      return {wrap,input};
    }
    async function api(path,body){
      const response=await fetch('/api/rewards'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{signal});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||data.status||'failed');
      return data;
    }
    function button(label,fn,parent){
      const b=Object.assign(node('button',label),{type:'button'});
      b.onclick=async()=>{
        if(signal.aborted||profile.inert)return;
        status.textContent='';profile.inert=true;
        try{await fn();}
        catch{status.textContent=text('ดำเนินการไม่สำเร็จ ตรวจสอบเหตุผลแล้วเปิดข้อมูลลูกค้าใหม่อีกครั้ง','Could not complete. Check the reason and reopen the customer details.');}
        finally{profile.inert=false;}
      };
      parent.append(b);return b;
    }
    let loaded=false;
    panel.ontoggle=async()=>{
      if(!panel.open||loaded)return;
      loaded=true;status.textContent=text('กำลังโหลด…','Loading…');
      try{
        await familyLinkControls({id,profile,text,node,field,button,api,refresh:async()=>{
          if(!signal.aborted)await refresh();
        }});
        status.textContent='';
      }catch{loaded=false;status.textContent=text('โหลดลิงก์ไม่ได้ กรุณาพับแล้วเปิดใหม่','Unable to load. Close and reopen this section.');}
    };
    return panel;
  }

  async function showCustomer(id) {
    customerRequest?.abort();
    const controller = customerRequest = new AbortController();
    customerContent.replaceChildren(node("p", "กำลังโหลด…"));
    if (!customerDialog.open) customerDialog.showModal();
    document.getElementById("customer-status").textContent = "";
    let historyList;
    async function loadHistory(offset, nextButton) {
      if (nextButton) nextButton.disabled = true;
      try {
        const response = await fetch("/api/customers/" + id + "?offset=" + offset, {signal:controller.signal});
        if (!response.ok) throw Error();
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!offset) {
          const customer = data.customer;
          const edit = Object.assign(node("button", "แก้ไข","edit"), {type:"button"});
          edit.addEventListener("click", () => customerEditor(customer));
          const archive = Object.assign(node("button", "นำออกจากรายการ","archive"), {type:"button",className:"delete-deposit"});
          archive.addEventListener("click", () => removeCustomer(customer, archive));
          const heading=Object.assign(node("div"),{className:"customer-profile-heading"});
          const actions=Object.assign(node("div"),{className:"record-actions"});actions.append(edit,archive);const advance=Object.assign(node('button',document.documentElement.lang==='en'?'Customer deposits':'เงินรับล่วงหน้า','pass'),{type:'button'});advance.dataset.customerAdvance=String(customer.id);actions.append(advance);
          if(!bookingDialog.open&&!mobileBooking?.step&&!mobileCheckIn?.step)actions.prepend(customerBookingButton(customer));
          heading.append(node("h3",customer.name),actions);customerContent.replaceChildren(heading);
          if(data.rewards?.profile?.enabled&&data.rewards.profile.phone_ready){const link=Object.assign(node('button',document.documentElement.lang==='en'?'Copy booking link':'คัดลอกลิงก์จอง','link'),{type:'button'});link.onclick=async()=>{try{await navigator.clipboard.writeText(data.rewards.profile.url+'/booking');document.getElementById('customer-status').textContent='คัดลอกลิงก์จองแล้ว';}catch{document.getElementById('customer-status').textContent='คัดลอกไม่สำเร็จ กรุณาลองใหม่';}};actions.append(link);}
          if(data.rewards){const r=data.rewards,en=document.documentElement.lang==='en',t=(th,eng)=>en?eng:th,box=node('section');box.className='lp-rewards-view';box.append(node('h3',t('สมาชิกและสิทธิ์ของครอบครัว','Family membership & rewards')));
           if(r.status==='ready'){
            if(familyLinkControls&&r.member_id)customerContent.append(customerFamilyLink(r.member_id,t,controller.signal,()=>showCustomer(id)));
            if(r.membership.status==='ready')renderFamilySummary(box,'membership',r.membership,en?'en':'th');
            const extra=node('details'),title=node('summary',t('รายละเอียด Rewards · ','Rewards details · ')+(r.wallet.balance_units??0)/10000+t(' คะแนน',' points'));extra.append(title);
            if(r.wallet.status==='ready')renderFamilySummary(extra,'wallet',{...r.wallet,tier:r.membership.tier},en?'en':'th');
            for(const pass of r.passes.passes||[]){renderFamilySummary(extra,'pass',pass,en?'en':'th');const ph=node('details');ph.append(node('summary',t('ประวัติ Stay Pass · ','Stay Pass history · ')+pass.number));for(const event of pass.history||[])ph.append(node('p',event.kind+' · '+event.delta_units/4+t(' วัน',' days')));extra.append(ph);}
            const mh=node('details');mh.append(node('summary',t('ประวัติระดับสมาชิก','Membership history')));for(const event of r.membership_history||[])mh.append(node('p',new Intl.DateTimeFormat(en?'en-GB':'th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium'}).format(new Date(event.recorded_at))+' · '+event.kind));extra.append(mh);
            const log=node('details');log.append(node('summary',t('ประวัติคะแนนล่าสุด','Recent points history')));for(const entry of r.wallet_history.entries||[])log.append(node('p',new Intl.DateTimeFormat(en?'en-GB':'th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium'}).format(new Date(entry.recorded_at))+' · '+(entry.delta_units>0?'+':'')+entry.delta_units/10000));extra.append(log);box.append(extra);
            if(r.profile){const links=node('div');links.className='record-actions';const open=node('a',t('เปิด Profile ลูกค้า','Open customer profile'));open.href=r.profile.url;open.target='_blank';open.rel='noreferrer noopener';const copy=Object.assign(node('button',t('คัดลอกลิงก์ Profile','Copy profile link')),{type:'button'});copy.onclick=()=>navigator.clipboard.writeText(r.profile.url).then(()=>{copy.textContent=t('คัดลอกแล้ว','Copied');}).catch(()=>{copy.textContent=t('คัดลอกไม่สำเร็จ','Unable to copy');});links.append(open,copy);box.append(node('p',!r.profile.phone_ready?t('เติมเบอร์โทรลูกค้าเพื่อให้ยืนยันเข้า Profile ได้','Add a valid phone number to allow profile sign-in'):r.profile.enabled?t('Profile เปิดใช้งาน · เข้าด้วยเลขท้ายโทรศัพท์ 4 หลัก','Profile enabled · Sign in with the last 4 phone digits'):t('Profile ปิดสิทธิ์อยู่','Profile access disabled')),links);}
            else box.append(node('p',t('ยังสร้าง Profile ไม่ได้ กรุณาตรวจเบอร์โทรลูกค้า','Profile unavailable. Check the registered phone number.')));
            if(document.querySelector('.nav-settings-icon')){const manage=node('a',t('จัดการ Rewards และสิทธิ์ Profile','Manage Rewards & profile access'));manage.href='/rewards?member='+r.member_id+'&lang='+(en?'en':'th');box.append(manage);}
           }else box.append(node('p',r.status==='not_enrolled'?t('ยังไม่ได้ลงทะเบียนสมาชิก','Not enrolled yet'):t('โหลด Rewards ไม่สำเร็จ ข้อมูลลูกค้าเดิมยังใช้งานได้','Rewards unavailable. Customer details remain available.')));
           customerContent.append(box);
          }

          const facts=Object.assign(node("dl"),{className:"record-facts"});
          const social=customer.line_id?contactNode("dd",customer.line_id):null;
          for (const [label,value] of [["โทร",customer.owner_phone], [document.documentElement.lang==='en'?'Contact channel':'ช่องทางติดต่อ',social],
            ["ที่อยู่ฉุกเฉิน",customer.emergency_address], ["หมายเหตุ",customer.note]]) {
            if(value){const fact=node("div");fact.append(node("dt",label),value===social?social:node("dd",value));facts.append(fact);}
          }
          if(facts.childElementCount)customerContent.append(facts);
          const addDog = Object.assign(node("button", "เพิ่มสุนัข",'plus'), {type:"button"});
          addDog.addEventListener("click", () => dogEditor(customer.id));
          const dogHeading=Object.assign(node("div"),{className:"customer-section-heading"});dogHeading.append(node("h3","สุนัข"),addDog);
          const dogs=Object.assign(node("div"),{className:"customer-dog-grid"});
          customerContent.append(dogHeading,dogs);
          for (const dog of data.dogs) dogs.append(dogCard(customer.id,dog));
          if (!data.dogs.length) customerContent.append(node("p", "ยังไม่มีข้อมูลสุนัข"));
          historyList=Object.assign(node("section"),{className:"customer-history"});
          historyList.append(node("h3","ประวัติการเข้าพัก"));customerContent.append(historyList);
          if(!data.stays.length)historyList.append(node("p","ยังไม่มีประวัติการเข้าพัก"));
          const rewards=customerContent.querySelector(':scope > .lp-rewards-view');
          const overview=[...customerContent.children].filter(el=>![heading,rewards,dogHeading,dogs,historyList].includes(el));
          mountSectionTabs(customerContent,[{id:'family',icon:'user',label:document.documentElement.lang==='en'?'Family':'ครอบครัว',nodes:[facts,...overview.filter(el=>el!==facts),dogHeading,dogs]},{id:'rewards',icon:'rewards',label:'Rewards',nodes:rewards?[rewards]:[]},{id:'history',icon:'history',label:document.documentElement.lang==='en'?'History':'ประวัติ',nodes:[historyList]}],{label:translateLabel('ข้อมูลลูกค้า')});
        }
        nextButton?.remove();
        for (const stay of data.stays) {
          const item = node("article");
          item.append(node("h4", [stay.stay_number || "#" + stay.id, statuses[stay.status] || stay.status].join(" · ")),
            node("p", stay.dogs || "—"),
            node("p", [stay.checkin, stay.checkout].map((day) => bookingDate.format(new Date(day))).join(" – ")));
          const summary = Object.assign(node("button",stay.due_cents > 0
            ? "ค้างชำระ " + baht.format(stay.due_cents / 100) : "ดูสรุปการเข้าพัก"),{type:"button"});
          summary.addEventListener("click", () => { customerDialog.close(); showStay(stay.id); });
          item.append(cardDogPhotos(stay));
          item.append(summary);
          historyList.append(item);
        }
        if (data.nextOffset !== null) {
          const moreHistory = Object.assign(node("button", "ดูประวัติเพิ่มเติม"), {type:"button"});
          moreHistory.addEventListener("click", () => loadHistory(data.nextOffset, moreHistory));
          historyList.append(moreHistory);
        }
      } catch {
        if (controller.signal.aborted) return;
        if (nextButton) {
          nextButton.disabled = false;
          nextButton.textContent = "โหลดไม่สำเร็จ ลองใหม่";
        } else customerContent.replaceChildren(node("p", "โหลดข้อมูลลูกค้าไม่ได้ กรุณาลองใหม่"));
      }
    }
    await loadHistory(0);
  }

  const bookingDialog = document.getElementById("booking-detail");
  const bookingContent = document.getElementById("booking-content");
  const services = {overnight:["ฝากค้างคืน","คืน"], daycare:["ฝากระหว่างวัน","วัน"], monthly:["ฝากรายเดือน","เดือน"]};
  const paymentLabels = {deposit:"มัดจำ", checkin:"ชำระวันเข้าพัก", additional:"ชำระเพิ่มเติม"};
  const bangkokTime = new Intl.DateTimeFormat("en-GB", {
    timeZone:"Asia/Bangkok", hour:"2-digit", minute:"2-digit", hourCycle:"h23",
  });
  const pendingDeposits = new Map();
  function depositForm(booking) {
    const savedAttempt = pendingDeposits.get(booking.id);
    const form = Object.assign(node("form"),{className:"record-payment-form"});
    form.append(node("h4","รับมัดจำ"));
    const amount = Object.assign(node("input"), {type:"number", step:"0.01", min:"0.01", required:true,
      value:savedAttempt ? String(savedAttempt.amountCents / 100) : ""});
    if (!savedAttempt && booking.balance_cents !== null) amount.max = (booking.balance_cents / 100).toFixed(2);
    const now = new Date();
    const date = Object.assign(node("input"), {type:"date", required:true,
      value:savedAttempt?.paymentDate || parts.format(now), max:parts.format(now)});
    const time = Object.assign(node("input"), {type:"time", required:true,
      value:savedAttempt?.receivedTime || bangkokTime.format(now)});
    for (const [label, input] of [["ยอดมัดจำ (บาท)", amount], ["วันที่รับมัดจำ", date], ["เวลารับมัดจำ", time]]) {
      const field = node("label", label);
      field.append(input);
      form.append(field);
    }
    const submit = node("button", "บันทึกรับมัดจำ");
    const status = node("p", savedAttempt ? "กรุณาส่งรายการเดิมอีกครั้งเพื่อยืนยันผล" : "");
    status.setAttribute("role", "status");
    form.append(submit, status);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const entry = {amountCents:Math.round(Number(amount.value) * 100), paymentDate:date.value, receivedTime:time.value};
      const pending = pendingDeposits.get(booking.id);
      if (pending && Object.keys(entry).some((field) => pending[field] !== entry[field])) {
        status.textContent = "กรุณาส่งยอด วันที่ และเวลาเดิมเพื่อยืนยันผลครั้งก่อน";
        return;
      }
      const payload = pending || {...entry, key:key()};
      pendingDeposits.set(booking.id, payload);
      submit.disabled = true;
      try {
        const response = await fetch("/api/bookings/" + booking.id + "/deposits", {
          method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload),
        });
        if (response.ok) {
          toast("บันทึกรับมัดจำแล้ว");
          pendingDeposits.delete(booking.id);
          await Promise.all([submit.isConnected && bookingDialog.open && showBooking(booking.id),
            ["bookings","calendar"].includes(selected) && load(true)]);
          message.textContent = "";
        } else {
          const result = await response.json();
          if (response.status < 500) pendingDeposits.delete(booking.id);
          status.textContent = {
            balance_exceeded:"ยอดมัดจำเกินยอดคงเหลือ", booking_closed:"รายการนี้ปิดรับมัดจำแล้ว",
          }[result.status] || "บันทึกไม่ได้ กรุณาตรวจสอบข้อมูล";
        }
      } catch {
        status.textContent = "ยังยืนยันผลไม่ได้ กรุณาส่งรายการเดิมอีกครั้ง";
      } finally {
        submit.disabled = false;
      }
    });
    return form;
  }

  function depositDeleteButton(bookingId, payment) {
    const label = "ลบรายการมัดจำ " + baht.format(payment.amount_cents / 100);
    const button = Object.assign(node("button", "🗑"), {type:"button", title:label});
    button.setAttribute("aria-label", label);
    button.className = "delete-deposit";
    button.addEventListener("click", async () => {
      if (!confirm("ยืนยัน" + label + " หรือไม่?")) return;
      button.disabled = true;
      const status = document.getElementById("booking-status");
      try {
        const response = await fetch("/api/bookings/" + bookingId + "/deposits/" + payment.id, {
          method:"DELETE", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({key:payment.payment_key}),
        });
        if (!response.ok) throw Error();
        toast("ลบรายการมัดจำแล้ว");
        await Promise.all([button.isConnected && bookingDialog.open && showBooking(bookingId),
          ["bookings","calendar","dashboard"].includes(selected) && load(true)]);
      } catch {
        if (button.isConnected) status.textContent = "ยังยืนยันการลบไม่ได้ กรุณาตรวจรายการแล้วลองใหม่";
      } finally {
        button.disabled = false;
      }
    });
    return button;
  }

  let bookingRequest;
  const addBooking = document.getElementById("add-booking");
  document.getElementById("direct-checkin").addEventListener("click", () => mobileStaffScreen()?openDirectCheckIn():bookingEditor(null,true));
  const warningLabels = {holiday:"ช่วงที่เลือกตรงกับวันหยุดร้าน",overlap:"สุนัขมีรายการอื่นทับช่วงวันที่เลือก",
    capacity:"จำนวนสุนัขเกินความจุที่ตั้งไว้"};
  let mobileBooking;
  const pagePrefix='#booking/new';
  const mobileStaffScreen=()=>matchMedia('(max-width:767px), (pointer:coarse) and (max-width:950px) and (max-height:500px)').matches;
  let mobileCheckIn;
  function staffFormPage(prefix,onFinish){
      const root=node('main'),back=node('button','กลับ'),form=node('div'),pet=node('div'),review=node('div');
      root.className='mobile-booking-page checkin-workspace';root.hidden=true;back.type='button';back.className='secondary';
      const admission=node('div');admission.hidden=true;
      root.append(back,form,pet,review,admission);document.body.append(root);
      const page={root,form,pet,review,admission,prefix,id:key(),origin:selected,step:'',back:()=>history.back(),
        go(step){
          const path=prefix+(step==='form'?'':'/'+step);
          const method=step==='review' && history.state?.rebuildReview?'replaceState':'pushState';
          history[method]({bookingPage:this.id,origin:this.origin},'',path);this.show(step);
        },
        show(step){
          if(this.step===step)return;
          this.scroll[this.step]=root.scrollTop;
          if(this.step==='review'&&step!=='review')this.cancelReview?.();
          this.step=step;admission.hidden=step!=='confirm';root.hidden=!step;document.body.classList.toggle('booking-page-active',!!step);
          form.hidden=step!=='form';pet.hidden=step!=='pet';review.hidden=step!=='review';
          root.scrollTop=this.scroll[step]||0;
          if(step){const heading=root.querySelector('div:not([hidden]) > h3');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
        },
        scroll:{},
        finish(){
          if(this.disposed)return;this.disposed=true;
          if(!root.hidden)history.replaceState(null,'','#'+this.origin);
          this.show('');root.remove();this.controller?.abort();this.admissionRequest?.abort();onFinish();
        }};
      back.onclick=page.back;return page;
  }
  function openBookingPage(customer=null){
    if(!mobileBooking){
      const page=mobileBooking=staffFormPage(pagePrefix,()=>{mobileBooking=null;});
      page.go('form');bookingEditor(null,false,null,false,page,customer);
    }else mobileBooking.go('form');
  }
  addBooking.addEventListener("click", () => mobileStaffScreen()?openBookingPage():bookingEditor());
  function checkInPage(prefix){
    if(mobileCheckIn && mobileCheckIn.prefix!==prefix)mobileCheckIn.finish();
    return mobileCheckIn ||= staffFormPage(prefix,()=>{mobileCheckIn=null;});
  }
  function openDirectCheckIn(){
    const page=checkInPage('#check-in/new');
    page.go('form');
    if(!page.form.childElementCount)bookingEditor(null,true,null,false,page);
  }
  function beginBookedCheckIn(booking,fromDetail=false){
    if(!mobileStaffScreen()){
      if(!bookingDialog.open)bookingDialog.showModal();
      bookingCheckIn(booking);return;
    }
    const page=checkInPage('#check-in/'+booking.id);
    if(page.step==='form' && !page.root.hidden)return;
    const version=JSON.stringify([booking.cloud_revision,booking.balance_cents,booking.stay_pass?.quote_hash]);
    page.origin=selected;page.fromDetail=fromDetail;
    if(fromDetail)suspendBooking();
    page.go('form');
    if(page.version!==version){page.version=version;bookingCheckIn(booking,null,page);}
  }
  let createBookingKey;

  async function bookingEditor(booking, direct = false, draftState = null, stayEdit = false, page=null, customerSeed=null) {
    const content=page?.form || bookingContent;
    bookingDialog.classList.remove("care-workspace","record-workspace");
    bookingDialog.classList.add("checkin-workspace");
    const draft = draftState?.draft;
    const initial = booking || (draft && {customer:draftState.customer,customer_id:draft.customerId,
      checkin:draft.checkin,checkout:draft.checkout,service_type:draft.service,charged_nights:draft.quantity100/100,
      discount_cents:draft.discountCents,note:draft.note,pricing:draftState.pricing || {checkin_time:draft.checkinTime,checkout_time:draft.checkoutTime},
      dogs:draft.dogs.map((dog) => ({id:dog.id,nightly_rate_cents:dog.rate}))});
    bookingRequest?.abort();
    const controller = page?new AbortController():(bookingRequest = new AbortController());
    if(page)page.controller=controller;
    if (!page && !bookingDialog.open) bookingDialog.showModal();
    const status = node("p", "");
    status.setAttribute("role","status");
    const today = parts.format(new Date());
    const form = Object.assign(node("form"),{className:"checkin-form"});
    const submit = node("button",stayEdit ? "บันทึกการเข้าพัก" : direct ? "ไปหน้าเช็กอิน" : "บันทึกการจอง");
    const warnings = node("ul");
    warnings.className = "booking-warnings";
    warnings.hidden = true;
    submit.disabled = true;
    const search = Object.assign(node("input"), {type:"search", maxLength:100, placeholder:"พิมพ์ชื่อแล้วกดค้นหา"});
    const searchButton = Object.assign(node("button","ค้นหา"),{type:"button"});
    const owner = node("select");
    owner.required = true;
    owner.append(new Option("เลือกลูกค้า",""));
    const ownerGroup = node("label","ลูกค้า");
    ownerGroup.append(owner);
    const ownerOptions=Object.assign(node("div"),{className:"checkin-customer-options",id:"checkin-customer-options",hidden:true});
    ownerOptions.setAttribute("role","listbox");
    search.setAttribute("role","combobox");search.setAttribute("aria-autocomplete","list");
    search.setAttribute("aria-controls",ownerOptions.id);search.setAttribute("aria-expanded","false");
    search.placeholder="เลือกหรือพิมพ์ชื่อลูกค้า";
    let searchTimer;
    controller.signal.addEventListener("abort",()=>clearTimeout(searchTimer),{once:true});
    const dogs = Object.assign(node("fieldset"),{className:"checkin-dog-list"});
    dogs.append(node("legend","สุนัขและราคา"));
    const choices = new Map();
    let rates;
    let searchId = 0, dogRequestId = 0;
    let pendingSave = false;
    let passPicker = null;
    let warningToken = null;
    function field(label, type, value) {
      const input = Object.assign(node("input"), {type,value});
      const wrapper = node("label", label);
      wrapper.append(input);
      form.append(wrapper);
      return input;
    }
    if (booking) {
      owner.append(new Option(booking.customer, booking.customer_id));
      owner.value = booking.customer_id;
      owner.disabled = true;
    } else {
      owner.hidden=true;owner.required=false;
      search.required=true;searchButton.hidden=true;
      ownerGroup.append(search,ownerOptions);
      search.addEventListener("input",()=>{
        owner.value="";submit.disabled=true;
        ++searchId;++dogRequestId;
        ownerFacts.textContent="";choices.clear();
        dogs.replaceChildren(node("legend","สุนัขและราคา"));
        ownerOptions.replaceChildren();ownerOptions.hidden=true;search.setAttribute("aria-expanded","false");
        clearTimeout(searchTimer);searchTimer=setTimeout(searchOwners,180);
      });
      search.addEventListener("focus",()=>{if(owner.value)return;if(!ownerOptions.childElementCount)searchOwners();else{ownerOptions.hidden=false;search.setAttribute("aria-expanded","true");}});
      search.addEventListener("keydown",event=>{
        if(event.key==="ArrowDown"){event.preventDefault();ownerOptions.querySelector("button")?.focus();}
        if(event.key==="Escape"){ownerOptions.hidden=true;search.setAttribute("aria-expanded","false");}
      });
      if (initial || customerSeed) {
        const id=initial?.customer_id??customerSeed.id,name=initial?.customer??customerSeed.name;
        owner.append(new Option(name,id));
        owner.value=id;search.value=name;
      }
    }
    const ownerSection=Object.assign(node("section"),{className:"checkin-owner-section"});
    ownerSection.append(ownerGroup);
    if(!booking){
      const addOwner=Object.assign(node("button","เพิ่มลูกค้า"),{type:"button",className:"secondary"});
      addOwner.onclick=()=>customerEditor(null,async customer=>{
        owner.append(new Option(customer.name,customer.id));owner.value=customer.id;search.value=customer.name;await loadDogs();
      });ownerSection.append(addOwner);
    }
    const ownerFacts=Object.assign(node("p"),{className:"checkin-owner-facts"});ownerSection.append(ownerFacts);
    const editOwner=Object.assign(node("button","แก้ไขข้อมูลลูกค้า",'edit'),{type:"button",className:"secondary"});
    editOwner.onclick=()=>{if(owner.value)showCustomer(Number(owner.value));};ownerSection.append(editOwner);
    const addDog=Object.assign(node("button","เพิ่มสุนัข",'plus'),{type:"button",className:"secondary"});
    function openBookingDog(dog){
      if(!owner.value)return;
      if(page){
        page.scroll.pet=0;
        page.petSaved=()=>{page.invalidateAdmission?.();loadDogs();if(page.step==='pet')page.back();};
        dogEditor(Number(owner.value),dog,true,page);page.go('pet');return;
      }
      const scroll=bookingDialog.scrollTop;
      suspendBooking();customerDialog.classList.add('booking-pet-screen');customerDialog.showModal();
      dogEditor(Number(owner.value),dog,true);
      customerDialog.addEventListener('close',()=>{
        customerDialog.classList.remove('booking-pet-screen');
        if(!controller.signal.aborted){bookingDialog.showModal();bookingDialog.scrollTop=scroll;}
      },{once:true});
    }
    addDog.onclick=()=>openBookingDog();
    ownerSection.append(addDog);
    customerDialog.addEventListener("close",()=>{if(form.isConnected && owner.value)loadDogs();},{signal:controller.signal});
    if(page && direct){
      const invalidate=()=>{page.admissionRequest?.abort();page.admission.replaceChildren();};
      form.addEventListener('input',invalidate);form.addEventListener('change',invalidate);
      page.invalidateAdmission=invalidate;
    }
    form.append(ownerSection);
    const service = node("select");
    for (const [value,[label]] of Object.entries(services)) service.append(new Option(label,value));
    service.value = initial?.service_type || "overnight";
    const serviceLabel = node("label","ประเภทบริการ");
    serviceLabel.append(service);
    serviceLabel.hidden = true;
    const segments = Object.assign(node("div"),{className:"service-segments"});
    segments.setAttribute("role","group");segments.setAttribute("aria-label","ประเภทบริการ");
    const serviceButtons = [];
    for (const [value,[caption]] of Object.entries(services)) {
      const button = Object.assign(node("button",caption),{type:"button",className:"secondary"});
      button.setAttribute("aria-pressed",String(value===service.value));
      button.onclick=()=>{service.value=value;for(const [key,item] of serviceButtons)item.setAttribute("aria-pressed",String(key===value));service.dispatchEvent(new Event("change"));};
      serviceButtons.push([value,button]);segments.append(button);
    }
    form.append(serviceLabel,segments);
    const defaultDay = !direct && selected === "calendar" ? calendarAnchor.value || today : today;
    const checkin = field("วันเข้าพัก","date",initial?.checkin || defaultDay);
    const checkout = field("วันรับกลับ","date",initial?.checkout || defaultDay);
    const checkinTime = field("เวลาเข้าพัก","time",initial?.pricing?.checkin_time || initial?.intake?.arrival_time || bangkokTime.format(new Date()));
    const checkoutTime = field("เวลารับกลับ","time",initial?.pricing?.checkout_time || initial?.intake?.pickup_time || bangkokTime.format(new Date()));
    checkinTime.required=checkoutTime.required=true;
    const legacyPrice=Boolean(booking && (!booking.pricing || booking.pricing.grandfathered));
    const timing=Object.assign(node("section"),{className:"checkin-timing-grid"});
    for(const input of [checkin,checkinTime,checkout,checkoutTime])timing.append(input.parentElement);form.append(timing);
    const quantity = field("จำนวนวัน / เดือน","number",initial?.charged_nights ?? 1);
    const discount = field("ส่วนลดทั้งบิล (บาท)","number",(initial?.discount_cents || 0)/100);
    if(booking?.stay_pass){discount.value=0;discount.readOnly=true;}
    const note = field("หมายเหตุ","text",initial?.note || "");
    let stayIntake=null,couponCode=null;
    if(stayEdit){
      couponCode=field("รหัสคูปอง","text",booking.coupon_code || "");couponCode.maxLength=6;
      discount.value=Math.max(0,booking.discount_cents-(booking.coupon_discount_cents || 0))/100;
      stayIntake=checkInDetails(booking.intake);
      form.append(stayIntake.panel);
    }
    note.maxLength = 800;note.parentElement.classList.add("checkin-wide");
    quantity.min = discount.min = "0";
    discount.step = "0.01";
    checkin.required = checkout.required = quantity.required = true;
    const formActions=Object.assign(node("div"),{className:"record-actions checkin-wide"});
    formActions.append(submit);
    if(booking){const back=Object.assign(node("button","กลับไปหน้าสรุป"),{type:"button",className:"secondary"});
      back.onclick=()=>stayEdit ? showStay(booking.id) : showBooking(booking.id);formActions.append(back);}
    const liveBill=Object.assign(node("section"),{className:"checkin-live-bill checkin-wide"});
    liveBill.setAttribute("aria-live","polite");
    function totalDiscount(){
      let sum=Math.round(Number(discount.value)*100);
      for(const {include,rate,off} of choices.values()){
        if(!include.checked)continue;
        const amount=Math.round(Number(off.value)*100);
        const base=Math.round(Number(rate.value)*100);
        const units=Math.round(Number(quantity.value)*100);
        if(!off.validity.valid || (amount>0 && (!base || amount>Math.floor((base*units+50)/100))))return null;
        sum+=amount;
      }
      return sum;
    }
    const discountError="กรุณาตรวจส่วนลดของน้อง ต้องไม่เกินค่าบริการของน้องแต่ละตัว";
    let calculatedNet=null;
    function refreshLiveBill(){
      calculatedNet=null;
      const chosen=[...choices.values()].filter(entry=>entry.include.checked);
      liveBill.replaceChildren(node("h4","สรุปค่าใช้จ่าย"));
      if(!chosen.length){liveBill.append(node("p","เลือกสุนัขเพื่อดูราคา"));return;}
      const off=totalDiscount();
      if(off===null){liveBill.append(node("p",discountError));return;}
      if(legacyPrice){liveBill.append(node("p","รายการเดิม: ใช้ยอดที่ตกลงไว้ ไม่คิดค่ารับกลับล่าช้าเพิ่ม"),recordAmounts([["ยอดสุทธิ",booking.total_cents]]));return;}
      if(chosen.some(entry=>entry.rate.value==="")){liveBill.append(node("p","กรุณาระบุราคาของสุนัขทุกตัว"));return;}
      const q=Math.round(Number(quantity.value)*100);
      if(!Number.isSafeInteger(q)||q<0||!Number.isSafeInteger(off)||off<0)return;
      let subtotal=0;
      for(const {dog,rate} of chosen){
        const cents=Math.round(Number(rate.value)*100);if(!Number.isSafeInteger(cents)||cents<0)return;
        const total=Math.floor((cents*q+50)/100);subtotal+=total;
        liveBill.append(node("p",dog.name+" · "+quantity.value+" "+services[service.value][1]+" × "+baht.format(cents/100)+" = "+baht.format(total/100)));
      }
      const pricing=overnightPricing({pricingVersion:1,checkin:checkin.value,checkout:checkout.value,checkinTime:checkinTime.value,checkoutTime:checkoutTime.value,
        quantity100:q,service:service.value,dogs:chosen.map(({dog,rate})=>({id:dog.id,rate:Math.round(Number(rate.value)*100)}))});
      if(!pricing){liveBill.append(node("p","กรุณาตรวจวันและเวลา รับกลับต้องไม่ก่อนเข้าพัก"));return;}
      subtotal+=pricing.fee_cents;
      liveBill.append(pricingBreakdown({pricing,dogs:chosen.map(entry=>entry.dog)}));
      if(off>subtotal){liveBill.append(node("p","ส่วนลดเกินค่าบริการ กรุณาตรวจยอด"));return;}
      const net=Math.floor((subtotal-off)/100)*100;calculatedNet=net;
      liveBill.append(recordAmounts([["ค่าบริการรวม",subtotal],["ส่วนลด",off],["ยอดสุทธิ",net]]));
    }
    form.addEventListener("input",refreshLiveBill);form.addEventListener("change",refreshLiveBill);
    form.append(dogs,liveBill,warnings,formActions,status);refreshLiveBill();
    if(passBookingUi&&passBookingWrites&&!direct&&!stayEdit&&!booking?.stay_pass){passPicker=passBookingUi({root:form,node,en:document.documentElement.lang==='en',money:c=>baht.format(c/100),getSelection:()=>({customerId:Number(owner.value),service:service.value,dogs:[...choices].filter(([,c])=>c.include.checked).map(([id])=>id)}),api:async(path,input)=>{const response=await fetch('/api/stay-pass'+path,input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{});const result=await response.json();if(!response.ok)throw Object.assign(Error(result.error||result.status||'Unable to review Stay Pass'),{code:result.error||result.status,httpStatus:response.status});return result;},onSaved:async id=>{await showBooking(id);await load(true);message.textContent=document.documentElement.lang==='en'?'Stay Pass confirmed and credits reserved.':'ยืนยันใช้ Stay Pass และกันโควตาแล้ว';},onBack:async id=>showBooking(id)});form.insertBefore(passPicker.box,liveBill);dogs.addEventListener('change',()=>passPicker.refresh());service.addEventListener('change',()=>passPicker.refresh());} 
    content.replaceChildren(node("h3",stayEdit ? "แก้ไขการเข้าพัก" : direct ? "เช็กอินโดยตรง" : booking ? "แก้ไขการจอง" : "สร้างการจอง"),form);
    function defaults() {
      quantity.step = service.value === "monthly" ? "0.01" : "1";
      const days = service.value === "overnight" ? (Date.parse(checkout.value+"T"+checkoutTime.value+":00+07:00")-Date.parse(checkin.value+"T"+checkinTime.value+":00+07:00"))/86400000
        : (Date.parse(checkout.value) - Date.parse(checkin.value)) / 86400000;
      if (Number.isFinite(days) && days >= 0) quantity.value = service.value === "monthly"
        ? (days / 30).toFixed(2) : Math.max(1,Math.floor(days));
      refreshLiveBill();
    }
    quantity.step = service.value === "monthly" ? "0.01" : "1";
    checkin.addEventListener("change", defaults);
    checkout.addEventListener("change", defaults);
    checkinTime.addEventListener("change",defaults);checkoutTime.addEventListener("change",defaults);
    if(stayEdit){
      const lang=document.documentElement.lang;
      const panel=node('section');
      panel.className='checkin-wide';panel.setAttribute('aria-live','polite');
      formActions.before(panel);
      let sequence=0;
      async function showPickupEstimate(){
        const request=++sequence;
        panel.replaceChildren();
        const originalTime=booking.pricing?.checkout_time||booking.intake?.pickup_time;
        if(!checkout.value||!checkoutTime.value||checkout.value+'T'+checkoutTime.value>=booking.checkout+'T'+(originalTime||'00:00'))return;
        const title=lang==='en'?'Earlier pickup estimate · existing agreement':'ประมาณการรับกลับก่อนนัดตามข้อตกลงเดิม';
        panel.append(node('strong',title));
        const manual=lang==='en'?'Review the amount manually':'ตรวจยอดเอง';
        try{
          const query=new URLSearchParams({day:checkout.value,time:checkoutTime.value});
          const response=await fetch('/api/stays/'+booking.id+'/pickup-estimate?'+query,{cache:'no-store'});
          const q=await response.json();
          if(request!==sequence)return;
          if(!response.ok||q.status!=='ready'){panel.append(node('p',manual));return;}
          const amount=c=>baht.format(c/100);
          const rows=[[lang==='en'?'Agreed total':'ยอดตามข้อตกลงเดิม',q.agreed],[lang==='en'?'Estimated new total':'ยอดใหม่ประมาณการ',q.estimate],[lang==='en'?'Net received':'เงินที่รับสุทธิ',q.net]];
          for(const [label,value] of rows)panel.append(node('div',label+' · '+amount(value)));
          const label=q.difference>0?(lang==='en'?'Excess received':'รับเกิน'):q.difference<0?(lang==='en'?'Shortfall':'ยังขาด'):(lang==='en'?'Difference':'ส่วนต่าง');
          const suffix=q.difference>0?(lang==='en'?' (not refunded)':' (ยังไม่ได้คืนเงิน)'):'';
          panel.append(node('strong',label+' '+amount(Math.abs(q.difference))+suffix));
          if(q.estimate<q.net)panel.append(node('p',lang==='en'?'Preview only. This amount does not change your pickup appointment or record a refund.':'ยอดนี้เป็นประมาณการ การดูยอดยังไม่เปลี่ยนนัดรับกลับหรือบันทึกคืนเงิน'));
          if(q.can_schedule){
            const save=node('button',lang==='en'?'Save pickup appointment only':'บันทึกเฉพาะนัดรับกลับ');
            save.type='button';panel.append(save);
            const input={day:checkout.value,time:checkoutTime.value,token:q.token};
            save.onclick=async()=>{
              if(!confirm(lang==='en'?'Save only the pickup appointment? The agreed price and payments stay the same.':'ยืนยันบันทึกเฉพาะนัดรับกลับ โดยคงราคาตามข้อตกลงและยอดรับชำระเดิมหรือไม่'))return;
              save.disabled=true;
              try{
                const result=await fetch('/api/stays/'+booking.id+'/pickup-estimate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
                if(!result.ok)throw Error();
                await Promise.all([showStay(booking.id),load(true)]);
              }catch{panel.replaceChildren(node('p',lang==='en'?'Reopen the stay and review the latest appointment.':'เปิดสรุปการเข้าพักอีกครั้งเพื่อตรวจนัดล่าสุด'));}
            };
          }
        }catch{if(request===sequence)panel.append(node('p',manual));}
      }
      checkout.addEventListener('input',showPickupEstimate);
      checkoutTime.addEventListener('input',showPickupEstimate);
    }
    service.addEventListener("change", () => {
      defaults();
      for (const {dog,rate} of choices.values()) rate.value = rates?.[service.value]?.[dog.size] ?? "";
      refreshLiveBill();
    });
    async function searchOwners() {
      clearTimeout(searchTimer);
      const call = ++searchId;
      searchButton.disabled = true;
      try {
        const response = await fetch("/api/customers?" + new URLSearchParams({q:search.value,view:"booking"}), {signal:controller.signal});
        if (!response.ok) throw Error();
        const result = await response.json();
        if (controller.signal.aborted || call !== searchId) return;
        const selectedOwner=owner.value;
        const selectedName=owner.selectedOptions[0]?.textContent || "";
        owner.replaceChildren(new Option("เลือกลูกค้า",""), ...result.customers.map((c) => new Option(c.name,c.id)));
        if(selectedOwner && ![...owner.options].some(option=>option.value===selectedOwner))owner.append(new Option(selectedName,selectedOwner));
        owner.value=selectedOwner;
        ownerOptions.replaceChildren();
        for(const customer of result.customers){
          const option=Object.assign(node("button",customer.name),{type:"button",className:"secondary"});
          option.setAttribute("role","option");
          option.onclick=()=>{owner.value=customer.id;search.value=customer.name;ownerOptions.hidden=true;search.setAttribute("aria-expanded","false");owner.dispatchEvent(new Event("change"));};
          ownerOptions.append(option);
        }
        if(!result.customers.length)ownerOptions.append(node("p","ไม่พบลูกค้า"));
        ownerOptions.hidden=false;search.setAttribute("aria-expanded","true");
        status.textContent = result.customers.length ? "" : "ไม่พบลูกค้า";
      } catch {
        if (!controller.signal.aborted && call === searchId) status.textContent = "ค้นหาลูกค้าไม่ได้";
      } finally {
        searchButton.disabled = false;
      }
    }
    searchButton.addEventListener("click", searchOwners);
    search.addEventListener("keydown", (event) => {
      if (event.key === "Enter") { event.preventDefault(); searchOwners(); }
    });
    async function loadDogs() {
      clearTimeout(searchTimer);
      ++searchId;
      const call = ++dogRequestId;
      ownerFacts.textContent="";
      submit.disabled = true;
      const retained = new Map([...choices].map(([id,value])=>[id,{checked:value.include.checked,rate:value.rate.value,off:value.off.value}]));
      dogs.replaceChildren(node("legend","สุนัขและราคา"));
      choices.clear();
      if (!owner.value) return;
      const loading=node("p","กำลังโหลด…");
      loading.setAttribute("role","status");dogs.append(loading);
      const existing = new Map((initial?.dogs || []).map((dog) => [dog.id,dog]));
      let available = [];
      try {
        const response = await fetch("/api/customers/" + owner.value + "?view=booking",{signal:controller.signal});
        if (response.ok) {
          const data=await response.json();
          if (controller.signal.aborted || call !== dogRequestId) return;
          available=data.dogs;
          ownerContact(ownerFacts,data.customer,false);
        }
        else if (!booking || response.status !== 404) throw Error();
      } catch {
        if (!controller.signal.aborted && call === dogRequestId) status.textContent = "โหลดรายชื่อสุนัขไม่ได้";
        return;
      } finally { loading.remove(); }
      if (controller.signal.aborted || call !== dogRequestId) return;
      const allDogs = new Map(available.map((dog) => [dog.id,dog]));
      if (booking) for (const dog of existing.values()) if (!allDogs.has(dog.id)) allDogs.set(dog.id,dog);
      for (const dog of allDogs.values()) {
        const original = existing.get(dog.id);
        const include = Object.assign(node("input"),{type:"checkbox",checked:!!original});
        const rate = Object.assign(node("input"),{type:"number",min:"0",max:"999999.99",step:"0.01",
          value:original ? (original.nightly_rate_cents === null ? "" : original.nightly_rate_cents / 100)
            : rates?.[service.value]?.[dog.size] ?? ""});
        const row = Object.assign(node("div"),{className:"checkin-dog-choice"});
        const dogLabel = node("label", dog.name);
        dogLabel.prepend(include);
        const priceLabel = node("label","ราคา (บาท) · แก้ไขได้");
        rate.inputMode="decimal";
        rate.onfocus=()=>rate.select();
        const off=Object.assign(node("input"),{type:"number",inputMode:"decimal",min:"0",step:"0.01",placeholder:"0",disabled:!include.checked||!!booking?.stay_pass});
        include.addEventListener("change",()=>{off.disabled=!include.checked||!!booking?.stay_pass;});
        const offLabel=node("label","ส่วนลดของน้อง (บาทต่อการจอง)");
        offLabel.append(off);
        priceLabel.append(rate);
        dogLabel.className="care-share-opt-in";
        const avatar=Object.assign(node("img"),{className:"customer-dog-photo",alt:dog.name,
          src:dog.has_photo ? "/api/customers/"+owner.value+"/dogs/"+dog.id+"/photo" : "/static/little-paws-icon.png"});
        const profile=readProfile(dog);
        const summary=node("p",[profile.breed,genders[profile.gender],neutered[profile.neutered],sizes[dog.size]].filter(Boolean).join(" · "));
        const edit=Object.assign(node("button","แก้ไขข้อมูลสุนัข",'edit'),{type:"button",className:"secondary"});
        edit.onclick=()=>openBookingDog(dog);
        row.append(avatar,dogLabel,summary,priceLabel,offLabel,edit);
        dogs.append(row);
        if(retained.has(dog.id)){include.checked=retained.get(dog.id).checked;rate.value=retained.get(dog.id).rate;}
        off.value=retained.get(dog.id)?.off ?? "";
        off.disabled=!include.checked||!!booking?.stay_pass;
        choices.set(dog.id,{dog,include,rate,off});
      }
      if(choices.size&&!booking?.stay_pass)dogs.append(node("small","ส่วนลดของน้องจะบวกกับส่วนลดทั้งบิล เมื่อเปิดแก้ไข ยอดรวมจะแสดงในช่องส่วนลดทั้งบิล"));
      submit.disabled = choices.size === 0;refreshLiveBill();passPicker?.refresh();
    }
    owner.addEventListener("change", loadDogs);
    function clearWarnings() {
      warningToken = null;
      warnings.replaceChildren();
      warnings.hidden = true;
      submit.textContent = stayEdit ? "บันทึกการเข้าพัก" : direct ? "ไปหน้าเช็กอิน" : "บันทึกการจอง";
    }
    form.addEventListener("input",clearWarnings);
    owner.addEventListener("change",clearWarnings);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (pendingSave || page?.savingAdmission) return;
      if(direct && page?.admission.childElementCount){page.go('confirm');return;}
      const selectedDogs = [...choices].filter(([,entry]) => entry.include.checked)
        .map(([id,{rate}]) => ({id, rate:rate.value === "" ? null : Math.round(Number(rate.value)*100)}));
      if (!selectedDogs.length) { status.textContent = "กรุณาเลือกสุนัขอย่างน้อยหนึ่งตัว"; return; }
      if(page)page.createKey??=key();
      else if (!booking && !direct) createBookingKey ??= key();
      const quantity100 = Math.round(Number(quantity.value)*100);
      if(!booking && service.value==='monthly'){
        const days=(Date.parse(checkout.value)-Date.parse(checkin.value))/86400000;
        if(days<=0 || days%30 || quantity100!==days/30*100){
          status.textContent=document.documentElement.lang==='en'?'Monthly Stay requires full 30-day periods. Check the dates and quantity.':'ฝากรายเดือนต้องครบทุก 30 วันต่อเนื่อง กรุณาตรวจวันเข้าพัก วันรับกลับ และจำนวนเดือน';return;
        }
      }
      const discountCents = totalDiscount();
      if(discountCents===null){status.textContent=discountError;return;}
      const selectedPass=passPicker?.selected();
      if(selectedPass&&(discountCents>0||selectedDogs.some(d=>d.rate===null))){status.textContent=document.documentElement.lang==='en'?'Remove discounts and complete every regular dog rate before using Stay Pass.':'กรุณานำส่วนลดออกและระบุราคาปกติครบทุกตัวก่อนใช้ Stay Pass';return;}
      const samePrice = booking && quantity100 === Math.round(booking.charged_nights*100) &&
        discountCents === booking.discount_cents && selectedDogs.length === booking.dogs.length &&
        selectedDogs.every((dog) => booking.dogs.some((old) => old.id === dog.id && old.nightly_rate_cents === dog.rate));
      if ((direct || stayEdit) && selectedDogs.some((dog) => dog.rate === null)) {
        status.textContent = "กรุณาระบุราคาของสุนัขทุกตัวก่อนเช็กอิน";
        return;
      }
      const body = {customerId:Number(owner.value),service:service.value, checkin:checkin.value,checkout:checkout.value,
        quantity100,discountCents,pricingVersion:1,checkinTime:checkinTime.value,checkoutTime:checkoutTime.value,
        dogs:selectedDogs,note:note.value,warningToken,wholeBaht:!samePrice || booking.rounding_cents > 0,
        key:direct ? draft?.key || page?.createKey || key() : page?.createKey || createBookingKey,revision:booking?.cloud_revision ?? null};
      if(stayEdit)Object.assign(body,{intake:stayIntake.values(),couponCode:couponCode.value,
        paymentSnapshot:booking.payment_snapshot});
      pendingSave = true;
      submit.disabled = true;
      try {
        if(booking?.stay_pass&&pendingPassView&&passBookingWrites){
          await pendingPassView({root:bookingContent,node,en:document.documentElement.lang==='en',money:c=>baht.format(c/100),bookingId:booking.id,form:body,onBack:()=>bookingEditor(booking),onSaved:async()=>{await showBooking(booking.id);await load(true);message.textContent=document.documentElement.lang==='en'?'Booking updated and Stay Pass credits recalculated.':'แก้ไขการจองและคำนวณโควตา Stay Pass แล้ว';}});return;
        }
        let reviewNet=calculatedNet;
        if(!selectedPass&&!booking&&!stayEdit&&document.body.dataset.rewardsEnabled==='true'){
          const rq=await fetch('/api/rewards/booking-quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
          if(!rq.ok)throw Error('rewards_quote_unavailable');const quote=await rq.json();
          if(quote.status==='ready'){
            const money=n=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-GB':'th-TH',{style:'currency',currency:'THB'}).format(n/100);
            const prompt=document.documentElement.lang==='en'?'Paws VIP discount '+money(quote.discount_cents)+' · Total '+money(quote.total_cents)+'. Confirm?':'ส่วนลด Paws VIP '+money(quote.discount_cents)+' · ยอดสุทธิ '+money(quote.total_cents)+' ยืนยันบันทึกหรือไม่?';
            if(!confirm(prompt))return;reviewNet=quote.total_cents;Object.assign(body,{discountCents:quote.discount_cents,rewardsApplyVip:true,rewardsQuoteHash:quote.quote_hash});
          }
        }
        if(!booking&&!direct&&!stayEdit){
          if(page && page.step!=='form')return;
          const previous=[...bookingContent.children],scroll=bookingDialog.scrollTop;
          const review=node('section'),title=node('h3','ตรวจสอบการจอง'),back=node('button','กลับไปแก้ไข'),confirmBooking=node('button','ยืนยันบันทึกการจอง');
          review.className='booking-draft-review';back.type=confirmBooking.type='button';back.className='secondary';
          review.append(title,node('p',selectedDogs.map(d=>choices.get(d.id).dog.name).join(', ')),
            node('p',displayDate(body.checkin)+' · '+body.checkinTime+' — '+displayDate(body.checkout)+' · '+body.checkoutTime),
            recordAmounts([['ส่วนลด',body.discountCents],['ยอดสุทธิ',reviewNet],['มัดจำ',0],['ยอดคงเหลือ',reviewNet]]));
          if(selectedPass)review.append(node('p','ตรวจสิทธิ์ Stay Pass ในขั้นตอนเดิมหลังยืนยันจอง'));
          review.append(back,confirmBooking);
          if(page){page.review.replaceChildren(review);page.scroll.review=0;page.go('review');}
          else{bookingContent.replaceChildren(review);bookingDialog.scrollTop=0;}
          back.focus();
          const accepted=await new Promise(resolve=>{
            const stop=()=>resolve(false);controller.signal.addEventListener('abort',stop,{once:true});
            const finish=value=>{controller.signal.removeEventListener('abort',stop);resolve(value);};
            if(page){
              page.cancelReview=()=>finish(false);back.onclick=page.back;
              confirmBooking.onclick=()=>{confirmBooking.disabled=true;back.disabled=true;page.cancelReview=()=>finish(true);page.back();};
            }else back.onclick=()=>finish(false);
            if(!page)confirmBooking.onclick=()=>finish(true);
          });
          if(controller.signal.aborted)return;
          if(page){
            page.cancelReview=null;
            if(accepted && page.step!=='form')return;
          }else{bookingContent.replaceChildren(...previous);bookingDialog.scrollTop=scroll;}
          if(!accepted){if(!page || page.step==='form')submit.focus();return;}
        }
        const response = await fetch(stayEdit ? "/api/stays/"+booking.id : direct ? "/api/stays/check-in/preview" : "/api/bookings" + (booking ? "/" + booking.id : ""),{
          method:booking ? "PUT" : "POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),
        });
        const result = await response.json();
        if (result.status === "warning") {
          warnings.replaceChildren(...result.warnings.map((value) => node("li",warningLabels[value] || value)));
          warnings.hidden = false;
          warningToken = result.token;
          status.textContent = "ตรวจคำเตือน แล้วเลือกแก้ข้อมูลหรือยืนยันบันทึก";
          submit.textContent = "ยืนยันบันทึกการจอง";
          submit.focus();
          return;
        }
        if (!response.ok) {
          if(result.status==='pickup_price_review'){
            const lang=document.documentElement.lang;
            status.textContent=lang==='en'?'This stay has a revised pickup appointment. Review its charges before changing the agreement. Restore the original pricing fields to save your notes.':'รายการนี้เคยเลื่อนนัดรับกลับ กรุณาทบทวนยอดก่อนเปลี่ยนข้อตกลง หากต้องการบันทึกโน้ต ให้ใช้ข้อมูลราคาเดิม';
            return;
          }
          status.textContent = response.status === 409
            ? "บันทึกไม่ได้ กรุณาตรวจยอดมัดจำหรือเปิดรายละเอียดล่าสุดอีกครั้ง" : "บันทึกไม่ได้ กรุณาตรวจวัน ราคา และสุนัข";
          return;
        }
        if(stayEdit){toast("บันทึกการเข้าพักแล้ว");
          await Promise.all([form.isConnected && bookingDialog.open && showStay(booking.id),load(true)]);message.textContent="บันทึกการเข้าพักแล้ว";return;
        }
        if (direct) {
          if (form.isConnected && (page?page.step==='form':bookingDialog.open)) bookingCheckIn({...result,dogs:selectedDogs.map(dog=>({...choices.get(dog.id).dog,nightly_rate_cents:dog.rate})),checkout:body.checkout,
            checkin:body.checkin,paid_cents:0,cloud_revision:null},body,page);
          return;
        }
        toast("บันทึกการจองแล้ว");
        if (!booking && !page) createBookingKey = undefined;
        if(page){
          const visible=!page.root.hidden;page.finish();controller.abort();
          if(visible && selectedPass){bookingDialog.showModal();await passPicker.review({bookingId:result.id,passId:selectedPass,parent:bookingContent});return;}
          await Promise.all([visible && showBooking(result.id),load(true)]);return;
        }
        if(selectedPass&&form.isConnected&&bookingDialog.open){await passPicker.review({bookingId:result.id,passId:selectedPass,parent:bookingContent});return;}
        await Promise.all([form.isConnected && bookingDialog.open && showBooking(result.id),
          ["bookings","calendar"].includes(selected) && load(true)]);
        message.textContent = "";
      } catch {
        status.textContent = "ยังยืนยันผลไม่ได้ กรุณาตรวจรายการก่อนลองใหม่";
      } finally {
        pendingSave = false;
        submit.disabled = false;
      }
    });
    try {
      const response = await fetch("/api/bookings/rates",{signal:controller.signal});
      if (!response.ok) throw Error();
      rates = await response.json();
      if (!dogRequestId && !searchId) {
        if (initial || customerSeed) await loadDogs();
        else await searchOwners();
      } else {
        for (const {dog,rate} of choices.values()) if(rate.value==="") rate.value=rates?.[service.value]?.[dog.size] ?? "";
        refreshLiveBill();
      }
    } catch {
      if (!controller.signal.aborted) status.textContent = "โหลดการตั้งค่าราคาไม่ได้ กรุณาเปิดหน้าจอใหม่";
    }
  }

  function bookingActions(booking) {
    const actions = Object.assign(node("div"),{className:"record-actions"});
    const edit = Object.assign(node("button","แก้ไขการจอง",'edit'),{type:"button"});
    edit.addEventListener("click", () => bookingEditor(booking));
    const remove = Object.assign(node("button","ลบการจอง",'trash'),{type:"button",className:"delete-deposit"});
    remove.addEventListener("click", async () => {
      if(booking.stay_pass&&pendingPassView&&passBookingWrites){
        await pendingPassView({root:bookingContent,node,en:document.documentElement.lang==='en',money:c=>baht.format(c/100),bookingId:booking.id,onBack:()=>showBooking(booking.id),onSaved:async()=>{bookingDialog.close();await load(true);message.textContent=document.documentElement.lang==='en'?'Booking removed and reserved Stay Pass credits released.':'ลบการจองและคืนโควตา Stay Pass ที่กันไว้แล้ว';}});return;
      }
      if (!confirm("ยืนยันลบการจองนี้หรือไม่?")) return;
      remove.disabled = true;
      const status = document.getElementById("booking-status");
      try {
        const response = await fetch("/api/bookings/" + booking.id,{method:"DELETE"});
        if (!response.ok) {
          status.textContent = response.status === 409 ? "กรุณาตรวจยอดมัดจำและสถานะเช็กอินก่อนลบ" : "ลบการจองไม่ได้";
          return;
        }
        toast("ลบการจองแล้ว");
        if (remove.isConnected && bookingDialog.open) bookingDialog.close();
        if (selected === "bookings" || selected === "calendar") await load(true);
        message.textContent = "";
      } catch {
        status.textContent = "ยังยืนยันการลบไม่ได้ กรุณาลองใหม่";
      } finally { remove.disabled = false; }
    });
    const checkIn = Object.assign(node("button","เช็กอิน",'enter'),{type:"button"});
    checkIn.disabled = booking.balance_cents === null;
    if (checkIn.disabled) checkIn.title = "กรุณาระบุราคาของสุนัขทุกตัวก่อนเช็กอิน";
    checkIn.addEventListener("click", () => beginBookedCheckIn(booking,true));
    if(booking.stay_pass){edit.disabled=remove.disabled=!(pendingPassView&&passBookingWrites);edit.title=remove.title=document.documentElement.lang==='en'?'Review credit changes before confirming.':'ตรวจการเปลี่ยนแปลงโควตาก่อนยืนยัน';checkIn.disabled=checkIn.disabled||booking.stay_pass.status!=='ready';}
    actions.append(checkIn,edit);
    if(showFinance&&!booking.stay_pass&&!booking.pricing?.rewards_redemption){
      actions.append(cancellationButton({booking,node,money:c=>baht.format(c/100),root:bookingContent,
        back:()=>showBooking(booking.id),saved:async text=>{bookingDialog.close();toast(text);await load(true);}}));
    }else actions.append(remove);
    return actions;
  }

  function checkInDetails(initial={},scope="all") {
    const panel = node(scope==="items"?"section":"details");
    panel.className = "intake-details";
    if(scope!=="items")panel.append(node("summary","รายละเอียดตอนเช็กอิน · ไม่บังคับกรอก"));
    const fields = [];
    for (const {title,fields:group} of intakeGroups) {
      const exam=group.some(([, ,kind])=>kind==='exam');
      if((scope==='items'&&exam)||(scope==='exam'&&!exam))continue;
      const fieldset = node("fieldset");
      const grid = node("div");
      grid.className = "intake-grid";
      fieldset.append(node("legend",title),grid);
      for (const [field,label,kind] of group) {
        if (field === "health"&&!initial.health) continue;
        if (kind === "item") {
          const item = node("div");
          const box = Object.assign(node("input"),{type:"checkbox",checked:initial[field+"_packed"]=== "1"});
          const toggle = node("label",label);
          toggle.className='lp-toggle-row';
          box.setAttribute('role','switch');
          toggle.prepend(box);
          const detail = Object.assign(node("input"),{type:"text",maxLength:600,disabled:true});
          const detailLabel = node("label","รายละเอียด " + label);
          detailLabel.append(detail);
          detailLabel.hidden = !box.checked;
          detail.value=initial[field] || "";detail.disabled=!box.checked;
          box.addEventListener("change", () => { detail.disabled = detailLabel.hidden = !box.checked; });
          item.append(toggle,detailLabel);
          grid.append(item);
          fields.push([field,() => box.checked ? detail.value.trim() : ""],[field+"_packed",() => box.checked ? "1" : ""]);
        } else if (kind === "exam") {
          const item = node("div");
          const choices = node("div");
          choices.className = "intake-choice";
          choices.setAttribute("role","radiogroup");
          choices.setAttribute("aria-label",label);
          item.append(node("strong",label),choices);
          const options = [];
          for (const [value,caption] of [["","ไม่ระบุ"],["normal","ปกติ"],["abnormal","พบความผิดปกติ"]]) {
            const radio = Object.assign(node("input"),{type:"radio",name:field,value,checked:value===(initial[field] || "")});
            const option = node("label",value==="abnormal"?"ผิดปกติ":caption);
            option.prepend(radio);
            options.push(radio);
            choices.append(option);
          }
          fields.push([field,() => options.find((input) => input.checked)?.value || ""]);
          grid.append(item);
        } else {
          const input = typeof kind === "object" ? node("select") : node("textarea");
          if (typeof kind === "object") {
            input.append(new Option("ไม่ระบุ",""), ...Object.entries(kind).map(([value,caption]) => new Option(caption,value)));
          } else { input.rows = 2; input.maxLength = 600; }
          input.value=initial[field] || "";
          const wrapper = node("label",label);
          wrapper.append(input);
          fields.push([field,() => input.value.trim()]);
          if(typeof kind === "object"){
            wrapper.hidden=true;
            const group=node("div");group.append(node("strong",label));
            const segments=Object.assign(node("div"),{className:"touch-answer-options"});segments.setAttribute("role","group");segments.setAttribute("aria-label",label);
            const choices=[["","ไม่ระบุ"],...Object.entries(kind)];
            for(const [value,caption] of choices){const choice=Object.assign(node("button",caption),{type:"button",className:"secondary"});
              choice.setAttribute("aria-pressed",String(input.value===value));choice.onclick=()=>{input.value=value;for(const item of segments.children)item.setAttribute("aria-pressed",String(item===choice));};segments.append(choice);}
            group.append(segments,wrapper);grid.append(group);
          }else grid.append(wrapper);
        }
      }
      panel.append(fieldset);
    }
    return {panel,values:() => Object.fromEntries(fields.map(([field,read]) => [field,read()]).filter(([,value]) => value))};
  }

  function showIntake(intake) {
    if (!intake || typeof intake !== "object") return null;
    const sections = [];
    for (const {title,fields} of intakeGroups) {
      const list = node("ul");
      for (const [field,label,kind] of fields) {
        const value = typeof intake[field] === "string" ? intake[field] : "";
        if (kind === "item" && !value && intake[field+"_packed"] !== "1") continue;
        if (kind !== "item" && !value) continue;
        const text = kind === "exam" ? ({normal:"ปกติ",abnormal:"พบความผิดปกติ","1":"ตรวจแล้ว"}[value] || value)
          : typeof kind === "object" && Object.hasOwn(kind,value) ? kind[value] : value;
        list.append(node("li", text ? label + " · " + text : label));
      }
      if (list.childElementCount) sections.push(node("h4",title),list);
    }
    if (!sections.length) return null;
    const panel = node("details");
    panel.className = "intake-details";
    panel.append(node("summary","รายละเอียดตอนเช็กอิน"),...sections);
    return panel;
  }

  function signatureCanvas() {
    const canvas = Object.assign(node("canvas"),{width:720,height:240,className:"signature-canvas"});
    canvas.setAttribute("aria-label","ช่องลายเซ็นลูกค้า");
    return canvas;
  }

  function paintSignature(canvas, strokes) {
    const context = canvas.getContext("2d");
    context.clearRect(0,0,canvas.width,canvas.height);
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#203c30";
    for (const stroke of strokes) {
      if (!stroke.length) continue;
      context.beginPath();
      context.moveTo(...stroke[0]);
      for (const point of stroke.slice(1)) context.lineTo(...point);
      context.stroke();
    }
  }

  const couponErrors = {
    coupon_invalid:"กรุณากรอกรหัสคูปอง 6 หลัก",coupon_unavailable:"คูปองนี้ไม่พร้อมใช้งานหรือใช้ครบแล้ว",
    coupon_minimum:"ยอดค่าฝากไม่ถึงขั้นต่ำของคูปอง",coupon_exceeds:"ส่วนลดเกินยอดที่หักได้หลังตรวจยอดชำระเดิม",
  };
  function bookingCheckIn(booking, draft = null, page=null) {
    if(page && draft)page.go('confirm');
    bookingDialog.classList.remove("care-workspace","record-workspace");
    bookingDialog.classList.remove("record-workspace");
    bookingDialog.classList.toggle("checkin-workspace",true);
    const endpoint = draft ? "/api/stays/check-in" : "/api/bookings/" + booking.id + "/check-in";
    if(page)page.admissionRequest?.abort();else bookingRequest?.abort();
    const controller = new AbortController();
    if(page)page.admissionRequest=controller;else bookingRequest=controller;
    const form = Object.assign(node("form"),{className:"checkin-form"});
    const status = node("p","");
    status.setAttribute("role","status");
    const today = parts.format(new Date());
    const now = bangkokTime.format(new Date());
    function field(label,type,value,required=true) {
      const input = Object.assign(node("input"),{type,value,required});
      const wrapper = node("label",label);
      wrapper.append(input);
      form.append(wrapper);
      return input;
    }
    const arrival = field("วันที่เช็กอินจริง","date",draft ? draft.checkin : today);
    arrival.max = today < booking.checkout ? today : booking.checkout;
    const arrivalTime = field("เวลาเช็กอินจริง","time",booking.pricing?.checkin_time || draft?.checkinTime || now);
    const pickupDate = field("วันรับกลับ","date",booking.checkout);
    arrival.max=today;
    const returnTime = field("เวลานัดรับกลับ","time",booking.pricing?.checkout_time || draft?.checkoutTime || now);
    const chargeQuantity=field("จำนวนวัน / เดือน","number",draft ? draft.quantity100/100 : booking.charged_nights);
    chargeQuantity.min="0";chargeQuantity.step=(draft?.service || booking.service_type)==="monthly" ? "0.01" : "1";
    const passContract=booking.stay_pass;
    const passText=(th,en)=>document.documentElement.lang==='en'?en:th;
    if(passContract)for(const input of [arrival,arrivalTime,pickupDate,returnTime,chargeQuantity])input.disabled=true;
    const extraCents=(booking.extra_charges||[]).filter(r=>!r.voided_at).reduce((n,r)=>n+r.amount_cents,0);
    const originalPrice={total:booking.total_cents-extraCents,balance:booking.balance_cents,discount:booking.discount_cents ?? draft?.discountCents ?? 0,
      rounding:booking.rounding_cents || 0};
    const legacyPrice=!draft && (!booking.pricing || booking.pricing.grandfathered);
    let priceValid=true;
    const amount = field("ยอดรับชำระครั้งนี้ (บาท)","number",(booking.balance_cents/100).toFixed(2));
    let coupon = null;
    let couponRequest = 0;
    Object.assign(amount,{min:"0",step:"0.01",max:(booking.balance_cents/100).toFixed(2)});
    const paymentDay = field("วันที่ชำระ","date",today);
    paymentDay.max = today;
    const paymentTime = field("เวลาชำระ","time",now);
    const stayTiming=Object.assign(node("section"),{className:"checkin-timing-grid"});
    for(const input of [arrival,arrivalTime,pickupDate,returnTime])stayTiming.append(input.parentElement);
    const payments=Object.assign(node("section"),{className:"checkin-payment-grid"});
    for(const input of [amount,paymentDay,paymentTime])payments.append(input.parentElement);
    const identity=Object.assign(node("section"),{className:"checkin-identity-summary"});
    const ownerInfo=node("p",booking.customer);
    const editCustomer=Object.assign(node("button","แก้ไขข้อมูลลูกค้า",'edit'),{type:"button",className:"secondary"});
    editCustomer.onclick=()=>showCustomer(booking.customer_id || draft.customerId);
    identity.append(node("h4","ลูกค้า"),ownerInfo,editCustomer);
    const dogInfo=Object.assign(node("div"),{className:"checkin-dog-summary"});
    for(const dog of booking.dogs || draft?.dogs || []){
      const row=Object.assign(node("div"),{className:"checkin-dog-summary-row"});
      const photo=Object.assign(node("img"),{className:"customer-dog-photo",alt:dog.name || "",
        src:"/api/customers/"+(booking.customer_id || draft.customerId)+"/dogs/"+dog.id+"/photo"});
      photo.onerror=()=>{photo.onerror=null;photo.src="/static/little-paws-icon.png";};
      row.dataset.dogId=dog.id;row.append(photo,node("strong",dog.name || ""));dogInfo.append(row);
    }
    identity.append(dogInfo);
    reportTools.checkin(dogInfo,booking.customer_id||draft?.customerId,controller.signal);
    fetch("/api/customers/"+(booking.customer_id || draft.customerId),{signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{
      if(data && !controller.signal.aborted){
        ownerContact(ownerInfo,data.customer,true);
        for(const row of dogInfo.children){const dog=data.dogs.find(dog=>String(dog.id)===row.dataset.dogId);if(dog){row.querySelector("strong").textContent=dog.name;row.querySelector("img").alt=dog.name;}}
      }
    }).catch(()=>{});
    payments.prepend(node("h4","รับชำระเงิน"),node("p","ปรับยอดรับชำระได้ หากชำระบางส่วน ระบบจะเก็บยอดค้างชำระไว้ให้ติดตาม"));
    form.append(identity,stayTiming,chargeQuantity.parentElement,payments);
    const couponPanel = node("section");
    couponPanel.className = "intake-details";
    const couponInput = Object.assign(node("input"),{type:"text",inputMode:"numeric",maxLength:6});
    const couponLabel = node("label","รหัสคูปอง");
    const applyCoupon = Object.assign(node("button","ใช้คูปอง"),{type:"button"});
    const resetCoupon = Object.assign(node("button","นำคูปองออก"),{type:"button",hidden:true});
    const couponStatus = node("p","");
    couponStatus.setAttribute("role","status");
    const couponRow=Object.assign(node("div"),{className:"checkin-coupon-row"});couponRow.append(couponInput,applyCoupon);couponLabel.append(couponRow);
    couponPanel.classList.add("checkin-coupon-panel");couponPanel.append(couponLabel,resetCoupon,couponStatus);
    form.append(couponPanel);
    if(passContract)couponPanel.remove();
    const totalLine = node("p");
    const signingBill=Object.assign(node("section"),{className:"checkin-signing-bill"});signingBill.setAttribute("aria-live","polite");
    const money = (cents) => baht.format(cents/100);
    function renderSigningBill(){
      if(passContract){
       const received=Math.max(0,Math.round(Number(amount.value||0)*100));
       signingBill.replaceChildren(node('h4',passText('สรุปค่าใช้จ่าย','Charge summary')),node('p','Stay Pass '+passContract.pass_number+' · '+(passContract.credit_units/4)+' '+passText('วัน','days')),
        recordAmounts([[passText('ค่าบริการส่วนที่ชำระเป็นเงิน','Cash-covered service total'),booking.total_cents],[passText('รับมัดจำแล้ว','Deposits received'),booking.paid_cents||0],[passText('รับชำระครั้งนี้','Payment now'),received],[passText('ยอดค้างชำระหลังเช็กอิน','Balance after check-in'),Math.max(0,booking.balance_cents-received)]]));
       if(passContract.cancellation_cash_fees_cents)signingBill.append(node('p',passText('ค่าบริการยกเลิกที่รวมมาจากการจอง: ','Cancellation fees carried from the booking: ')+money(passContract.cancellation_cash_fees_cents)));
       if(passContract.settlement?.late_units>0)signingBill.append(node('p',passText('รับกลับล่าช้ารวม: ','Total late pickup: ')+(passContract.settlement.late_units/4)+' '+passText('วัน · หัก Pass: ','days · Covered by Pass: ')+(passContract.settlement.rows.reduce((n,r)=>n+(r.late_covered_units||0),0)/4)+' '+passText('วัน','days')+(Number.isSafeInteger(passContract.settlement.late_cash_cents)?' · '+passText('ค่ารับกลับช้าส่วนที่เป็นเงิน: ','Late pickup cash: ')+money(passContract.settlement.late_cash_cents):'')));
       signingBill.append(node('p',passText('ใช้โควตาแทนค่าฝากตามรายละเอียดการจอง วันและเวลายึดตามที่ยืนยันไว้ หากต้องปรับ กรุณาตรวจรายการใช้สิทธิ์ก่อน','Boarding is covered by the confirmed pass allocation. To change dates or times, review the credit allocation first.')));return;
      }
      const total=coupon?.total_cents ?? booking.total_cents;
      const balance=coupon?.balance_cents ?? booking.balance_cents;
      const received=Math.max(0,Math.round(Number(amount.value || 0)*100));
      const originalDiscount=booking.discount_cents ?? draft?.discountCents ?? 0;
      signingBill.replaceChildren(node("h4","สรุปค่าใช้จ่าย"),recordAmounts([
        ["ค่าบริการรวม",booking.total_cents+originalDiscount+(booking.rounding_cents || 0)],
        ["ส่วนลดเดิม",originalDiscount],["ส่วนลดคูปอง",coupon?.discount_cents || 0],
        ["ยอดสุทธิ",total],["รับมัดจำแล้ว",booking.paid_cents || 0],["รับชำระครั้งนี้",received],
        ["ยอดค้างชำระหลังเช็กอิน",Math.max(0,balance-received)]]));
      if(booking.pricing)signingBill.append(pricingBreakdown(booking));if(extraCents)signingBill.append(bookingExtraPanel({node,record:{...booking,boarding_cents:booking.total_cents-extraCents},money,editable:false,en:document.documentElement.lang==='en'}));
      if(received>balance)signingBill.append(node("p","ยอดรับชำระเกินยอดคงเหลือ กรุณาตรวจยอด"));
    }
    amount.addEventListener("input",renderSigningBill);
    function updateBill(nextCoupon) {
      const oldBalance = coupon?.balance_cents ?? booking.balance_cents;
      const newBalance = nextCoupon?.balance_cents ?? booking.balance_cents;
      if (Math.round(Number(amount.value)*100) === oldBalance || Number(amount.value)*100 > newBalance) {
        amount.value = (newBalance/100).toFixed(2);
      }
      amount.max = (newBalance/100).toFixed(2);
      coupon = nextCoupon;
      resetCoupon.hidden = !coupon;
      totalLine.textContent = "ยอดสุทธิ " + money(coupon?.total_cents ?? booking.total_cents) +
        " · รับมัดจำแล้ว " + money(booking.paid_cents || 0) + " · คงเหลือ " + money(newBalance);
      renderSigningBill();
    }
    function timingData(){return {pricingVersion:1,arrivalDay:arrival.value,arrivalTime:arrivalTime.value,pickupDay:pickupDate.value,pickupTime:returnTime.value,
      quantity100:Math.round(Number(chargeQuantity.value)*100)};}
    function refreshPrice(){
      if(passContract){const previous=booking.balance_cents;priceValid=passContract.status==='ready';
       if(priceValid){booking.total_cents=passContract.cash_cents+(passContract.extra_cents||0);booking.balance_cents=passContract.balance_cents;booking.paid_cents=passContract.deposit_cents;if(Math.round(Number(amount.value)*100)===previous)amount.value=(booking.balance_cents/100).toFixed(2);}
       else status.textContent=passText('กรุณาตรวจสถานะ Stay Pass และโหลดการจองล่าสุดก่อนเช็กอิน','Review Stay Pass status and reload the booking before check-in.');
       updateBill(null);return;
      }
      const previous=coupon?.balance_cents ?? booking.balance_cents;
      const source={...(draft || {}),pricingVersion:1,checkin:arrival.value,checkout:pickupDate.value,checkinTime:arrivalTime.value,checkoutTime:returnTime.value,
        service:draft?.service || booking.service_type,quantity100:Math.round(Number(chargeQuantity.value)*100),
        dogs:draft?.dogs || booking.dogs.map(dog=>({id:dog.id,rate:dog.nightly_rate_cents}))};
      let p=overnightPricing(source);priceValid=Boolean(p);
      if(!p){status.textContent="กรุณาตรวจวันและเวลา รับกลับต้องไม่ก่อนเข้าพัก";return;}
      if(legacyPrice)p={...p,grandfathered:true,percent:0,fee_cents:0,base_cents:originalPrice.total+originalPrice.discount+originalPrice.rounding,rows:p.rows.map(row=>({...row,fee_cents:0}))};
      const raw=p.base_cents+p.fee_cents-originalPrice.discount;
      const total=legacyPrice ? originalPrice.total : Math.floor(Math.max(0,raw)/100)*100;
      if(booking.pricing?.rewards)p.rewards=booking.pricing.rewards;
      booking.pricing=p;booking.service_type=source.service;booking.charged_nights=source.quantity100/100;
      booking.total_cents=total+extraCents;booking.balance_cents=Math.max(0,total+extraCents-(booking.paid_cents || 0));
      booking.rounding_cents=legacyPrice ? originalPrice.rounding : Math.max(0,raw)-total;
      priceValid=raw>=0 && total+extraCents>=(booking.paid_cents || 0);
      if(draft)Object.assign(draft,{...source});
      couponRequest++;couponInput.value="";couponStatus.textContent="";
      if(Math.round(Number(amount.value)*100)===previous || Number(amount.value)*100>booking.balance_cents)amount.value=(booking.balance_cents/100).toFixed(2);
      updateBill(null);
      if(!priceValid)status.textContent="ยอดใหม่ต่ำกว่ายอดที่รับแล้ว กรุณาตรวจรายละเอียด";
    }
    for(const field of [arrival,arrivalTime,pickupDate,returnTime])field.addEventListener("change",()=>{
      const service=draft?.service || booking.service_type;
      const days=(Date.parse(pickupDate.value+"T"+returnTime.value+":00+07:00")-Date.parse(arrival.value+"T"+arrivalTime.value+":00+07:00"))/86400000;
      if(!legacyPrice && service==="overnight" && days>=0)chargeQuantity.value=Math.max(1,Math.floor(days));
      refreshPrice();accept.checked=false;clearSignature();resetWarning();
    });
    chargeQuantity.addEventListener("input",()=>{refreshPrice();accept.checked=false;clearSignature();resetWarning();});
    updateBill(null);
    resetCoupon.addEventListener("click",() => {
      couponRequest++;
      couponInput.value = "";
      applyCoupon.disabled = false;
      couponStatus.textContent = "";
      updateBill(null);
    });
    couponInput.addEventListener("input",() => {
      couponRequest++;
      applyCoupon.disabled = false;
      couponStatus.textContent = "";
      if (coupon) updateBill(null);
    });
    applyCoupon.addEventListener("click",async () => {
      const code = couponInput.value.trim();
      if (!/^\d{6}$/.test(code)) { couponStatus.textContent = couponErrors.coupon_invalid; return; }
      const request = ++couponRequest;
      applyCoupon.disabled = true;
      try {
        const response = await fetch("/api/stays/check-in/coupon",{
          method:"POST",headers:{"Content-Type":"application/json"},signal:controller.signal,
          body:JSON.stringify({code,...timingData(),revision:booking.cloud_revision,bookingId:draft ? undefined : booking.id,draft:draft || undefined}),
        });
        const result = await response.json();
        if (request !== couponRequest || controller.signal.aborted) return;
        if (!response.ok) {
          couponStatus.textContent = couponErrors[result.status] || "ตรวจคูปองไม่ได้ กรุณาตรวจรายการ";
          updateBill(null);
          return;
        }
        updateBill({...result,code});
        couponStatus.textContent = "ส่วนลดคูปอง " + money(result.discount_cents);
      } catch {
        if (request === couponRequest && !controller.signal.aborted) couponStatus.textContent = "ตรวจคูปองไม่ได้ กรุณาลองใหม่";
      } finally {
        if (request === couponRequest) applyCoupon.disabled = false;
      }
    });
    const termsBox = node("section");
    termsBox.className = "checkin-terms";
    const picker = node("select");
    picker.append(new Option("ไทย","th"),new Option("English","en"));
    picker.value=document.documentElement.lang;
    const languageLabel = node("label","ภาษาข้อตกลง");
    languageLabel.append(picker);languageLabel.hidden=true;
    const languageButtons=Object.assign(node("div"),{className:"terms-language-switch"});languageButtons.setAttribute("role","group");languageButtons.setAttribute("aria-label","ภาษาข้อตกลง");
    for(const [value,label] of [["th","ไทย"],["en","English"]]){
      const choice=Object.assign(node("button",label),{type:"button",className:"secondary"});choice.setAttribute("aria-pressed",String(picker.value===value));
      choice.onclick=()=>{if(picker.value===value)return;picker.value=value;for(const item of languageButtons.children)item.setAttribute("aria-pressed",String(item===choice));picker.dispatchEvent(new Event("change"));};languageButtons.append(choice);
    }
    const termsContent = node("div");
    termsBox.append(languageLabel,languageButtons,termsContent);

    const accept = Object.assign(node("input"),{type:"checkbox",required:true});
    const acknowledgement = node("span");
    const acceptLabel = Object.assign(node("label"),{className:"care-share-opt-in checkin-acknowledgement"});
    acceptLabel.append(accept,acknowledgement);
    const signatureArea = node("section");
    signatureArea.className = "checkin-signature";
    const canvas = signatureCanvas();
    const clear = Object.assign(node("button","ล้างลายเซ็น"),{type:"button"});
    signatureArea.append(node("h4","ลายเซ็นลูกค้า"),canvas,clear);
    const submit = node("button","ยืนยันเช็กอิน");
    submit.disabled = true;
    const back = Object.assign(node("button",page&&!draft&&!page.fromDetail?"กลับ":draft ? "กลับไปแก้รายละเอียด" : "กลับไปดูการจอง"),{type:"button"});
    back.addEventListener("click", () => page?page.back():draft ? bookingEditor(null,true,{draft,customer:booking.customer,pricing:booking.pricing}) : showBooking(booking.id));
    const intakeForm = checkInDetails({},'items');
    const warnings = node("ul");
    warnings.className = "booking-warnings";
    warnings.hidden = true;
    let warningToken;
    const resetWarning = () => { warningToken = undefined; warnings.hidden = true; submit.textContent = "ยืนยันเช็กอิน"; };
    arrival.addEventListener("change",resetWarning);
    totalLine.className = "checkin-bill-summary";
    const footer = Object.assign(node("div"),{className:"actions checkin-form-actions"});
    back.classList.add("secondary");
    footer.append(back,submit);
    form.append(footer,status);
    (page?(draft?page.admission:page.form):bookingContent).replaceChildren(node("h3","เช็กอิน · " + booking.customer),totalLine,form);

    const strokes = [];
    let active = null;
    let activeType = null;
    let lastPenAt = -Infinity;
    let points = 0;
    const clearSignature = () => {
      strokes.length = 0;
      active = null;
      activeType = null;
      points = 0;
      paintSignature(canvas,strokes);
    };
    clear.addEventListener("click",clearSignature);
    function point(event) {
      const rect = canvas.getBoundingClientRect();
      return [Math.round(Math.max(0,Math.min(720,(event.clientX-rect.left)*720/rect.width))),
        Math.round(Math.max(0,Math.min(240,(event.clientY-rect.top)*240/rect.height)))];
    }
    canvas.addEventListener("pointerdown",(event) => {
      event.preventDefault();
      if (event.pointerType === "pen") {
        lastPenAt = performance.now();
        if (active !== null && activeType === "touch") {
          points -= strokes.pop()?.length || 0;
          const previousPointer = active;
          active = null;
          activeType = null;
          if (canvas.hasPointerCapture(previousPointer)) canvas.releasePointerCapture(previousPointer);
          paintSignature(canvas,strokes);
        }
      }
      if (event.pointerType === "touch" && (performance.now()-lastPenAt < 1000 || event.isPrimary === false)) return;
      if (active !== null || event.button !== 0 || strokes.length >= 150 || points >= 4000) return;
      active = event.pointerId;
      activeType = event.pointerType;
      // A fingertip can report a large contact area. Rely on primary touch and pen priority.
      try { canvas.setPointerCapture(active); } catch { /* Keep drawing with implicit touch capture. */ }
      strokes.push([point(event)]);
      points++;
    });
    canvas.addEventListener("pointermove",(event) => {
      if (event.pointerType === "pen") lastPenAt = performance.now();
      if (event.pointerId !== active || points >= 4000) return;
      const stroke = strokes.at(-1);
      const next = point(event);
      const previous = stroke.at(-1);
      if (next[0] === previous[0] && next[1] === previous[1]) return;
      stroke.push(next);
      points++;
      const context = canvas.getContext("2d");
      context.lineWidth = 3;
      context.lineCap = "round";
      context.strokeStyle = "#203c30";
      context.beginPath();
      context.moveTo(...previous);
      context.lineTo(...next);
      context.stroke();
    });
    for (const event of ["pointerup","pointercancel","lostpointercapture"]) {
      canvas.addEventListener(event,(pointer) => { if (pointer.pointerType === "pen") lastPenAt = performance.now(); if (pointer.pointerId === active) { active = null; activeType = null; } });
    }
    signatureArea.addEventListener("contextmenu",event => event.preventDefault());
    signatureArea.addEventListener("selectstart",event => event.preventDefault());
    canvas.addEventListener("touchstart",event => event.preventDefault(),{passive:false});

    let termsVersion;
    let termsRequest = 0;
    async function loadTerms() {
      const request = ++termsRequest;
      const lang = picker.value;
      termsVersion = null;
      accept.checked = false;
      clearSignature();
      submit.disabled = true;
      termsContent.replaceChildren(node("p","กำลังโหลดข้อตกลง…"));
      try {
        const response = await fetch(endpoint + "?lang=" + lang,{signal:controller.signal});
        if (!response.ok) throw Error();
        const data = await response.json();
        if (request !== termsRequest || controller.signal.aborted) return;
        if (!data.terms.acknowledgement) throw Error();
        acknowledgement.textContent = data.terms.acknowledgement;
        termsVersion = data.version;
        const details = node("details");
        details.open = true;
        details.append(node("summary",data.terms.title),node("p",data.terms.business),node("p",data.terms.intro));
        const privacy = node("section");
        privacy.className = "checkin-privacy";
        for (const section of data.terms.sections) {
          const list = node("ul");
          for (const item of section.items) list.append(node("li",item));
          (section.privacyRevision ? privacy : details).append(node("h4",section.heading),list);
        }
        termsContent.replaceChildren(details,privacy);
        submit.disabled = Boolean(passContract&&passContract.status!=="ready");
      } catch {
        if (!controller.signal.aborted && request === termsRequest) {
          const retry = Object.assign(node("button","โหลดข้อตกลงอีกครั้ง"),{type:"button"});
          retry.addEventListener("click",loadTerms);
          termsContent.replaceChildren(retry);
        }
      }
    }
    picker.addEventListener("change",loadTerms);
    loadTerms();

    refreshPrice();
    const paymentKey = draft?.key || key();
    let saving = false;
    const handoff=selfCheckin({
      signal:controller.signal,items:intakeForm.panel,packed:()=>showIntake(intakeForm.values()),terms:termsBox,acceptLabel,accept,signature:signatureArea,
      strokes,clearSignature,submit,footer,payments,amount,review:signingBill,resetWarning,money,status,formatDate:displayDate,
      now:()=>{paymentDay.value=paymentDay.max=parts.format(new Date());paymentTime.value=bangkokTime.format(new Date());},
      prepare:()=>{
        if(saving||page?.savingAdmission||!form.reportValidity())return false;
        if(!priceValid||pickupDate.value+returnTime.value<arrival.value+arrivalTime.value){
          status.textContent=passText('กรุณาตรวจวัน เวลา และยอดเงินก่อนยืนยัน','Review the dates, times and amount.');return false;
        }
        if(couponInput.value.trim()&&couponInput.value.trim()!==coupon?.code){
          status.textContent=passText('กดใช้คูปองก่อนเช็กอิน หรือล้างรหัสคูปอง','Apply or clear the coupon first.');return false;
        }
        return true;
      },
      ready:()=>!!termsVersion&&priceValid,
      pets:()=>Array.from(dogInfo.querySelectorAll('.checkin-dog-summary-row'),row=>({name:row.querySelector('strong').textContent,src:row.querySelector('img').src})),
      snapshot:()=>({...timingData(),customer:booking.customer,vip:booking.pricing?.rewards?.vip_discount_cents,total:coupon?.total_cents??booking.total_cents,
        paid:booking.paid_cents||0,due:coupon?.balance_cents??booking.balance_cents,pass:passContract?.credit_units/4||0,code:coupon?.code})
    });
    footer.before(warnings);
    for(const input of [arrival,arrivalTime,pickupDate,returnTime,chargeQuantity,couponInput])input.addEventListener('input',handoff.invalidate);
    for(const action of [resetCoupon,applyCoupon])action.addEventListener('click',handoff.invalidate);
    form.addEventListener("submit",async (event) => {
      event.preventDefault();
      if(!handoff.valid())return;
      if (saving || page?.savingAdmission || !termsVersion || (page && page.step!==(draft?'confirm':'form'))) return;
      if(!priceValid){status.textContent="กรุณาตรวจวัน เวลา และยอดเงินก่อนยืนยัน";return;}
      if (couponInput.value.trim() && (!coupon || couponInput.value.trim() !== coupon.code)) {
        status.textContent = "กดใช้คูปองก่อนเช็กอิน หรือล้างรหัสคูปอง";
        return;
      }
      if (!strokes.some((stroke) => stroke.length > 1)) { status.textContent = "กรุณาให้ลูกค้าเซ็นลายเซ็น"; return; }
      saving = true;if(page)page.savingAdmission=true;
      submit.disabled = true;handoff.busy(true);
      const body = {language:picker.value,version:termsVersion,accepted:accept.checked,signature:strokes,
        revision:booking.cloud_revision,passQuoteHash:passContract?.quote_hash,...timingData(),
        expectedBalance:coupon?.balance_cents ?? booking.balance_cents,couponCode:coupon?.code,amountCents:Math.round(Number(amount.value)*100),
        paymentDate:paymentDay.value,receivedTime:paymentTime.value,key:paymentKey,intake:intakeForm.values(),draft,warningToken};
      try {
        const response = await fetch(endpoint,{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),
        });
        const result = await response.json();
        if (result.status === "warning") {
          warnings.replaceChildren(...result.warnings.map((value) => node("li",warningLabels[value] || value)));
          warnings.hidden = false;
          warningToken = result.token;
          submit.textContent = "ยืนยันเช็กอินตามคำเตือน";
          handoff.onWarning();
          status.textContent = "ตรวจคำเตือน แล้วเลือกแก้รายละเอียดหรือยืนยัน";
          return;
        }
        if (!response.ok) {
          status.textContent = (result.status==='pass_timing_review_required'?passText('เวลาเปลี่ยนจากการจอง กรุณาตรวจรายการใช้สิทธิ์ก่อน','Times differ from the confirmed pass booking. Review the allocation first.'):null) || couponErrors[result.status] || (result.status === "conflict" ? "ราคา คูปอง หรือยอดมัดจำเปลี่ยนแล้ว กรุณาตรวจรายละเอียดล่าสุด"
            : result.status === "consent_required" ? "กรุณาตรวจการยอมรับข้อตกลงและลายเซ็น"
            : "เช็กอินไม่ได้ กรุณาตรวจวัน เวลา และยอดรับชำระ");
          toast(status.textContent,true);
          return;
        }
        const visible=page ? page.root.isConnected&&!page.root.hidden : form.isConnected&&bookingDialog.open;
        if(page){page.fromDetail=false;page.finish();}
        toast("เช็กอินสำเร็จ");
        message.textContent = "";
        await Promise.all([
          visible && showStay(result.stayId),
          ["calendar","bookings","current","outstanding","dashboard"].includes(selected) && load(true)
        ]);
      } catch {
        status.textContent = "ยังยืนยันผลไม่ได้ กรุณาตรวจรายการหรือส่งข้อมูลเดิมอีกครั้ง";
      } finally {
        saving = false;if(page)page.savingAdmission=false;
        submit.disabled = !termsVersion;handoff.busy(false);
      }
    });
  }

  function careIcon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    for (const [key,value] of Object.entries({viewBox:"0 0 24 24",width:"20",height:"20",fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"})) svg.setAttribute(key,value);
    const path = document.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("d",name === "edit" ? "m15 4 5 5M4 20l5-1L20 8a3.5 3.5 0 0 0-5-5L4 14Z" : "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7");
    svg.append(path); return svg;
  }

  function careDiscussion(event,stayId,dogId,readOnly=false) {
    const section=Object.assign(node("section"),{className:"care-discussion"});
    const status=Object.assign(node("p"),{className:"care-interaction-status"});status.setAttribute("role","status");
    function render(comments){
      section.replaceChildren(node("h4","ความคิดเห็นจากผู้ปกครอง · "+comments.filter(comment=>!comment.parent_id).length));
      if(!comments.length)section.append(node("small","ยังไม่มีความคิดเห็นจากผู้ปกครอง"));
      function row(comment){
        const box=Object.assign(node("div"),{className:"care-comment"+(comment.reaction_level?" is-missing-reaction":"")});box.dataset.author=comment.author_kind;
        const heading=Object.assign(node("div"),{className:"care-comment-header"});
        const moment=new Date(comment.created_at);
        heading.append(node("strong",comment.author_kind === "guardian" ? "ผู้ปกครอง" : "ทีม Little Paws"),
          node("time",bookingDate.format(new Date(parts.format(moment)))+" · "+bangkokTime.format(moment)));
        const body=node("p",comment.deleted_at ? "ลบความคิดเห็นแล้ว" : comment.body);box.append(heading,body);
        if(comment.updated_at)heading.append(node("small","แก้ไขแล้ว"));
        if(comment.deleted_at){box.classList.add("is-deleted");return box;}
        if(!readOnly){
          const actions=Object.assign(node("div"),{className:"care-comment-actions"});
          async function mutate(control,form){
            control.disabled=true;status.textContent="กำลังบันทึก…";
            try{const response=await fetch("/api/stays/"+stayId+"/dogs/"+dogId+"/timeline",{method:"POST",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({eventId:event.id,commentId:comment.id,expectedBody:comment.body,...form})});
              if(!response.ok)throw Error();render((await response.json()).comments);status.textContent="บันทึกแล้ว";return true;
            }catch{status.textContent="บันทึกไม่ได้ ข้อมูลอาจมีการเปลี่ยนแปลง กรุณาโหลดไทม์ไลน์ใหม่";return false;}finally{control.disabled=false;}
          }
          const like=Object.assign(node("button","♡ ถูกใจ · "+(Number(comment.like_count)||0)),{type:"button"});like.setAttribute("aria-pressed",String(Boolean(comment.liked)));
          like.onclick=()=>mutate(like,{action:"like-comment",liked:!comment.liked});actions.append(like);
          if(comment.can_edit){
            const edit=Object.assign(node("button","แก้ไข"),{type:"button"}),remove=Object.assign(node("button","ลบ"),{type:"button"});
            edit.onclick=()=>{
              if(box.querySelector(".care-comment-editor"))return;
              const form=Object.assign(node("form"),{className:"care-comment-editor"});
              const input=Object.assign(node("textarea"),{required:true,maxLength:500,rows:3,value:comment.body});input.setAttribute("aria-label","แก้ไขความคิดเห็น");
              const save=Object.assign(node("button","บันทึก"),{type:"submit"}),cancel=Object.assign(node("button","ยกเลิก"),{type:"button"});cancel.onclick=()=>form.remove();form.append(input,save,cancel);box.append(form);input.focus();
              form.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;input.disabled=true;
                if(!await mutate(save,{action:"edit-comment",body:input.value.trim()}))input.disabled=false;};
            };
            remove.onclick=()=>{if(confirm("ลบความคิดเห็นนี้หรือไม่? ข้อความตอบกลับยังคงอยู่"))mutate(remove,{action:"delete-comment"});};
            actions.append(edit,remove);
          }
          box.append(actions);
        }return box;
      }
      for(const comment of comments.filter(comment=>!comment.parent_id)){
        section.append(row(comment));
        for(const reply of comments.filter(reply=>reply.parent_id===comment.id))section.append(row(reply));
        if(readOnly || comment.deleted_at)continue;
        const replyBox=node("details");replyBox.append(node("summary","ตอบกลับความคิดเห็น"));
        const form=Object.assign(node("form"),{className:"care-comment-form"});
        const input=Object.assign(node("textarea"),{rows:2,required:true,maxLength:500});
        const label=node("label","ข้อความตอบกลับ");label.append(input);
        const submit=Object.assign(node("button","ส่งคำตอบ"),{type:"submit"});form.append(label,submit);replyBox.append(form);section.append(replyBox);
        let pending=null;
        input.oninput=()=>{if(pending?.body!==input.value.trim())pending=null;};
        form.onsubmit=async submitEvent=>{
          submitEvent.preventDefault();if(submit.disabled || !input.value.trim())return;
          const bytes=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(value=>value.toString(16).padStart(2,"0")).join("").replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,"$1-$2-$3-$4-$5");
          pending ||= {key:crypto.randomUUID ? crypto.randomUUID() : bytes(),body:input.value.trim()};
          submit.disabled=true;input.disabled=true;status.textContent="กำลังส่ง…";
          try{
            const response=await fetch("/api/stays/"+stayId+"/dogs/"+dogId+"/timeline",{method:"POST",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({action:"reply-comment",eventId:event.id,parentId:comment.id,...pending})});
            if(!response.ok)throw Error();
            const data=await response.json();render(data.comments);toast("ตอบกลับแล้ว 🩷");status.textContent="ตอบกลับแล้ว 🩷";
          }catch{status.textContent="ส่งคำตอบไม่สำเร็จ กรุณาลองใหม่";submit.disabled=false;input.disabled=false;}
        };
      }
      section.append(status);
    }
    render(event.comments || []);return section;
  }

  // Closing the parent releases its modal focus trap while the child owns the screen.
  let suspendedCloses=0;
  function suspendBooking(){
    if(bookingDialog.open){suspendedCloses++;bookingDialog.close();}
  }
  function timelineViewLine(label,views){
    const line=Object.assign(node('div'),{className:'lp-link-views'});
    line.append(node('span',label),node('strong',views.toLocaleString('th-TH')+' ครั้ง'));
    return line;
  }
  const careDrafts=new Map();
  document.addEventListener('care-roster:record',({detail:dog})=>showCareTimeline(dog.stay_id,{...dog,id:dog.dog_id},'record'));
  document.addEventListener('daily-care:record',event=>showCareTimeline(event.detail.stay_id,{...event.detail,id:event.detail.dog_id},'board-record'));
  document.addEventListener('daily-care:timeline',event=>showCareTimeline(event.detail.stay_id,{id:event.detail.dog_id,name:event.detail.name},event.detail.unread_event_id?{commentEventId:event.detail.unread_event_id,eventDay:event.detail.unread_day}:null));
  function showCareTimeline(stayId, dog, initialAction = null) {
    bookingDialog.classList.remove("checkin-workspace","record-workspace");
    const directEntry=initialAction==='record'||initialAction==='board-record';
    const fromBoard=initialAction==='board-record';
    const draftKey=stayId+':'+dog.id;
    if(directEntry && careDrafts.has(draftKey)){careDrafts.get(draftKey)(fromBoard);return;}
    bookingDialog.classList.add("care-workspace");
    if (!bookingDialog.open) bookingDialog.showModal();
    document.getElementById("booking-status").textContent = "";
    bookingRequest?.abort();
    const controller = bookingRequest = new AbortController();
    const endpoint = "/api/stays/" + stayId + "/dogs/" + dog.id + "/timeline";
    let focusedEvent=initialAction?.commentEventId || null;
    const title = node("h3","ไทม์ไลน์ · " + dog.name);
    const toolbar = node("div");
    toolbar.className = "photo-actions";
    const back = Object.assign(node("button","กลับหน้าสรุป"),{type:"button"});
    back.onclick = () => showStay(stayId);
    const day = node("select");
    day.setAttribute("aria-label","วันที่ของกิจกรรม");
    const today = parts.format(new Date());
    day.append(new Option("วันนี้",today),new Option("ทุกวัน",""));
    if(initialAction?.eventDay){if(initialAction.eventDay!==today)day.append(new Option(initialAction.eventDay,initialAction.eventDay));day.value=initialAction.eventDay;}
    const preview = Object.assign(node("button","ดูเฉพาะที่ลูกค้าเห็น"),{type:"button"});
    preview.setAttribute("aria-pressed","false");
    const dateControls = Object.assign(node("div"),{className:"care-date-controls"});
    const dateStrip = Object.assign(node("div"),{className:"care-date-strip"});
    dateControls.setAttribute("role","group");
    dateControls.setAttribute("aria-label","เลือกวันที่");
    day.hidden = true;
    const calendar = Object.assign(node("input"),{type:"date",value:today,max:today});
    calendar.setAttribute("aria-label","เลือกวันที่");
    calendar.onchange = () => {
      if (!calendar.value) return;
      focusedEvent=null;
      if (![...day.options].some(option => option.value === calendar.value)) day.append(new Option(calendar.value,calendar.value));
      day.value = calendar.value;
      loadTimeline(true);
    };
    dateControls.append(dateStrip,calendar,day);
    toolbar.append(back,preview);
    function renderDates() {
      calendar.value = day.value || today;
      dateStrip.replaceChildren();
      for (const option of day.options) {
        const chip = Object.assign(node("button",option.value === "" ? "แสดงทั้งหมด" : option.textContent),{type:"button",className:"secondary"});
        chip.setAttribute("aria-pressed",String(option.value === day.value));
        chip.onclick = () => { focusedEvent=null;day.value = option.value; loadTimeline(true); };
        dateStrip.append(chip);
      }
    }
    const sharing = node("section");
    sharing.className = "intake-details";
    const feed = node("section");
    const more = Object.assign(node("button","โหลดกิจกรรมเพิ่มเติม"),{type:"button",hidden:true});
    const status = node("p","กำลังโหลด…");
    status.setAttribute("role","status");
    const record = Object.assign(node("button","บันทึกกิจกรรม"),{type:"button",hidden:true});
    const heading = Object.assign(node("div"),{className:"heading"});
    heading.append(title,record);
    const timelinePanel = Object.assign(node("section"),{className:"card care-timeline"});
    timelinePanel.append(heading,dateControls,status,feed,more);
    const reportActions=reportTools.mount(dateControls,endpoint,controller.signal);
    sharing.classList.add("card","care-sharing");
    bookingContent.replaceChildren(toolbar,timelinePanel,sharing);
    let exportController;
    controller.signal.addEventListener("abort",() => exportController?.abort(),{once:true});
    let showingPublic = false;
    let next;
    let pending = false;
    let requestNumber = 0;
    let familyPets=[],familyUrl=null;
    function timelineLineMessage(names,link,family=false){
      const lang=document.documentElement.lang;
      const pets=names.map(name=>lang==='en'||name.startsWith(`น้อง`)?name:`น้อง${name}`).join(' & ');
      const intro=lang==='en'?`🐾 Catch up with ${pets} here 🤎`:`🐾 แวะมาดูความน่ารักของ${pets}ได้ที่นี่เลยครับ 🤎`;
      const area=node('div');
      const label=node('label',family?'ข้อความ LINE สำหรับครอบครัว':'ข้อความสำหรับส่ง LINE');
      const preview=Object.assign(node('textarea'),{readOnly:true,rows:4,value:intro+'\n'+link});
      label.append(preview);
      const copy=Object.assign(node('button',family?'คัดลอกข้อความพร้อมลิงก์รวม':'คัดลอกข้อความพร้อมลิงก์'),{type:'button'});
      const feedback=node('div');
      feedback.setAttribute('role','status');
      copy.onclick=async()=>{
        try{
          await navigator.clipboard.writeText(preview.value);
          feedback.textContent='คัดลอกแล้ว วางใน LINE ได้เลย';
        }catch{
          preview.focus();
          preview.select();
          preview.setSelectionRange(0,preview.value.length);
          feedback.textContent='แตะข้อความค้างไว้เพื่อคัดลอก';
        }
      };
      area.append(label,copy,feedback);
      return area;
    }
    function familyLink(){
      const area=Object.assign(node('div'),{className:'care-family-link'});
      const copy=Object.assign(node('button','คัดลอกลิงก์รวม','link'),{type:'button'});
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(familyUrl);toast('คัดลอกลิงก์แล้ว');}
        catch{const field=Object.assign(node('input'),{readOnly:true,value:familyUrl});area.append(field);field.select();}
      };
      const view=Object.assign(node('a','ดูไทม์ไลน์รวม'),{href:familyUrl,target:'_blank',rel:'noopener noreferrer'});
      area.append(copy,view);
      return area;
    }
    function renderSharing(data) {
      sharing.replaceChildren(node("h4","แชร์ไทม์ไลน์ให้ลูกค้า"));
      if(familyUrl)sharing.append(node('strong',familyPets.map(p=>p.dog_name).join(' & ')),familyLink(),timelineLineMessage(familyPets.map(p=>p.dog_name),familyUrl,true));
      if(data.family_view_count!=null)sharing.append(timelineViewLine('ยอดเปิดไทม์ไลน์ครอบครัว',data.family_view_count));
      if(data.has_link)sharing.append(timelineViewLine(data.family_pets?.length>1?'ยอดเปิดเฉพาะตัว · '+dog.name:'จำนวนครั้งที่เปิดไทม์ไลน์',data.view_count));
      sharing.append(node("p",linkExpiryDisplay(data.expiry_hours,document.documentElement.lang)));
      const controls = node("div");
      controls.className = "photo-actions";
      if (data.share_url) {
        const url = Object.assign(node("input"),{type:"url",value:data.share_url,readOnly:true});
        const label = node("label",familyUrl?"ลิงก์เฉพาะตัว · "+dog.name:"ลิงก์สำหรับลูกค้า");
        label.append(url);
        sharing.append(label,timelineLineMessage([dog.name],data.share_url));
        const copy = Object.assign(node("button","คัดลอกลิงก์"),{type:"button"});
        copy.onclick = async () => {
          try {
            await navigator.clipboard.writeText(url.value);
            toast("คัดลอกลิงก์แล้ว");
        status.textContent = "คัดลอกลิงก์แล้ว";
          } catch {
            url.select();
            status.textContent = "เลือกข้อความลิงก์แล้ว แตะค้างเพื่อคัดลอก";
          }
        };
        controls.append(copy);
      } else if (!data.can_configure_link) {
        sharing.append(node("p","ยังไม่ได้ตั้งค่าที่อยู่ไทม์ไลน์ลูกค้า"));
      } else if (data.has_link && !data.can_share) sharing.append(node("p","ลิงก์หมดอายุหรือการเข้าพักถูกปิด"));
      function action(label,value,question,extra={}) {
        const button = Object.assign(node("button",label),{type:"button"});
        button.disabled = pending;
        button.onclick = async () => {
          if (pending || (question && !confirm(question))) return;
          pending = true;
          for (const item of controls.querySelectorAll("button")) item.disabled = true;
          try {
            const response = await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({action:value,...extra})});
            if (!response.ok) throw Error();
            await loadTimeline(true);
            status.textContent = value === "publish-day" ? "แชร์กิจกรรมของวันที่เลือกแล้ว" : "อัปเดตลิงก์แล้ว";
          } catch { status.textContent = "อัปเดตลิงก์ไม่ได้ กรุณาตรวจสถานะแล้วลองใหม่"; }
          finally {
            pending = false;
            for (const item of sharing.querySelectorAll("button")) item.disabled = false;
          }
        };
        return button;
      }
      if (!data.has_link && data.can_share && data.can_configure_link) controls.append(action("สร้างลิงก์","create"));
      if (data.has_link) controls.append(action("ยกเลิกลิงก์","revoke",familyUrl?"ยกเลิกลิงก์รายตัวนี้และลิงก์รวมของการเข้าพักนี้หรือไม่?":"ยกเลิกลิงก์นี้หรือไม่?"));
      if (data.share_url && data.status === "checked_in" && day.value) {
        controls.append(action("แชร์กิจกรรมทั้งหมดของวันที่เลือก","publish-day",
          "แชร์ข้อความและรูปทั้งหมดของวันที่เลือกให้ลูกค้าเห็นหรือไม่?",{day:day.value}));
      }
      const refresh = Object.assign(node("button","อัปเดตยอดเปิด"),{type:"button"});
      refresh.onclick = () => loadTimeline(true);
      controls.append(refresh);
      exportController?.abort();
      exportController = new AbortController();
      sharing.append(controls,documentActions("care",stayId,exportController,null,{dogId:dog.id,day:day.value,today}));
    }
    async function submitCare(body) {
      const response = await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(body)});
      if (!response.ok) throw Error(response.status === 409
        ? "รายการหรือสถานะเปลี่ยนแล้ว กรุณาโหลดข้อมูลใหม่" : "บันทึกไม่ได้ กรุณาตรวจวัน เวลา และรายละเอียด");
      return response.json();
    }
    const timelineDrafts=new Map();
    let returnToBoard=fromBoard;
    let frequent=[];
    function openEditor(options,event,templates={},englishTemplates={}) {
      const slot=event?.id||'new';
      if(timelineDrafts.has(slot)){timelineDrafts.get(slot)();return;}
    const editor = Object.assign(node("dialog"),{className:"care-dialog care-activity-dialog"});
    editor.setAttribute("aria-label","บันทึกกิจกรรม");
    document.body.append(editor);
    controller.signal.addEventListener("abort",() => {editor.close(); editor.remove();},{once:true});

      const timelineNodes=[...bookingContent.children],timelineScroll=bookingDialog.scrollTop;
      const restoreTimeline=()=>{
        bookingContent.replaceChildren(...timelineNodes);
        if(!bookingDialog.open)bookingDialog.showModal();
        bookingDialog.scrollTop=timelineScroll;
      };
      const resume=(board=returnToBoard)=>{
        uploadState.show();returnToBoard=board;bookingRequest=controller;
        suspendBooking();editor.showModal();
      };
      const leave=(keep)=>{
        if(keep&&directEntry)uploadState.park();
        else if(uploadState.pending()){
          if(!uploadState.discard())return;
          keep=false;
        }
        if(!keep)uploadState.stop();
        if(keep){
          if(directEntry)careDrafts.set(draftKey,resume);
          else timelineDrafts.set(slot,resume);
        }else{
          timelineDrafts.delete(slot);
          if(directEntry)careDrafts.delete(draftKey);
        }
        editor.close();
        if(!directEntry){restoreTimeline();return;}
        bookingRequest=null;
        if(!keep)controller.abort();
        if(returnToBoard)document.dispatchEvent(new Event('daily-care:open'));
      };
      const form = Object.assign(node("form"),{className:"form care-activity-form"});
      const selectedNames=node("p",dog.name);
      const recipientChecks=new Map();let recipients=[],recipientSelectionLocked=false;const copiedRecipients=new Set();
      const recipientsView=Object.assign(node('div'),{className:'care-recipients'});
      let primary=familyPets.find(p=>p.dog_id===dog.id)||{dog_name:dog.name,dog_id:dog.id,...dog};
      function recipientChip(item){
        const chip=node('span'),img=node('img');img.alt='';
        if(!item.has_photo){
          const paw=node('span','🐾');paw.setAttribute('aria-hidden','true');
          chip.append(paw,node('strong',item.dog_name));return chip;
        }
        img.onerror=()=>img.replaceWith(node('span','🐾'));
        img.src='/api/customers/'+item.customer_id+'/dogs/'+item.dog_id+'/photo';
        chip.append(img,node('strong',item.dog_name));return chip;
      }
      if(!event){
        const group=Object.assign(node('details'),{className:'intake-details care-bulk-recipients'}),summary=node('summary','โพสต์ให้น้องหลายตัว');
        const hint=node('p','เลือกน้องที่อยู่ในกิจกรรมเดียวกัน ระบบจะใช้ข้อความ เวลา รูปภาพ และวิดีโอชุดเดียวกัน'),list=node('div'),count=node('p');count.setAttribute('aria-live','polite');
        const own=node('label'),ownCheck=Object.assign(node('input'),{type:'checkbox',checked:true,disabled:true});own.className='lp-toggle-row';ownCheck.setAttribute('role','switch');own.append(ownCheck,node('span',dog.name));list.append(own);
        const controls=Object.assign(node('div'),{className:'actions'}),all=Object.assign(node('button','เลือกทั้งหมด'),{type:'button',className:'secondary'}),clear=Object.assign(node('button','เลือกเฉพาะน้องตัวนี้'),{type:'button',className:'secondary'}),loading=node('p'),retry=Object.assign(node('button','ลองอีกครั้ง'),{type:'button',className:'secondary',hidden:true});loading.setAttribute('role','status');
        let stayingCount=null;
        function updateCount(){
          const chosen=[primary,...[...recipientChecks].filter(([check])=>check.checked).map(([,item])=>item)];
          recipientsView.replaceChildren(...chosen.map(recipientChip));
          if(familyPets.length)selectedNames.textContent=chosen.length>3
            ? chosen.slice(0,2).map(p=>p.dog_name).join(' · ')+' +'+(chosen.length-2)
            : chosen.map(p=>p.dog_name).join(' · ');
          count.textContent='น้องที่เลือก '+chosen.length+(stayingCount===null?'':' / '+stayingCount);
          if(familyPets.length){
            const tabs=form.querySelector('.care-family-tabs');
            tabs.firstChild.setAttribute('aria-pressed',String(chosen.length===1));
            tabs.lastChild.setAttribute('aria-pressed',String(chosen.length===familyPets.length&&chosen.every(p=>p.stay_id===stayId)));
            summary.textContent='เพิ่มน้องต่างรายการ · '+chosen.filter(p=>p.stay_id!==stayId).length;
          }else summary.textContent='โพสต์ให้น้องหลายตัว · '+chosen.length;
        }
        all.onclick=()=>{if(recipientSelectionLocked)return;if(recipientChecks.size>19){loading.textContent='เลือกได้สูงสุด 20 ตัวต่อครั้ง';return;}for(const c of recipientChecks.keys())c.checked=true;updateCount();};clear.onclick=()=>{if(recipientSelectionLocked)return;for(const c of recipientChecks.keys())c.checked=false;updateCount();};
        let pending=false,loaded=false;
        function addRecipient(item,parent){
          // A new draft includes this stay only. Expanding the roster must not select other stays.
          const sameStay=parent!==list && item.stay_id===stayId;
          const label=node('label'),check=Object.assign(node('input'),{type:'checkbox',checked:sameStay});
          label.className='lp-toggle-row';check.setAttribute('role','switch');
          const identity=node('span');
          identity.append(node('strong',item.dog_name),node('small',item.family_name||''));
          identity.lastChild.style.cssText='display:block;opacity:.75';
          label.append(check,sameStay?recipientChip(item):identity);
          parent.append(label);
          recipientChecks.set(check,item);
          check.onchange=()=>{
            const checked=[...recipientChecks].filter(([c])=>c.checked);
            if(check.checked && checked.length>19 && checked.some(([,pet])=>pet.stay_id!==stayId)){
              check.checked=false;
              loading.textContent='เลือกได้สูงสุด 20 ตัวต่อครั้ง';
            }else loading.textContent='';
            updateCount();
          };
        }
        if(familyPets.length){
          const panel=Object.assign(node('section'),{className:'care-family-box'});
          const familyAll=Object.assign(node('button','ทั้งครอบครัว'),{type:'button'});
          const only=Object.assign(node('button','เฉพาะตัวนี้'),{type:'button'});
          const selectFamily=include=>{
            if(recipientSelectionLocked)return;
            for(const [check,item] of recipientChecks)check.checked=include && item.stay_id===stayId;
            updateCount();
          };
          familyAll.onclick=()=>selectFamily(true);only.onclick=()=>selectFamily(false);
          const tabs=Object.assign(node('div'),{className:'care-family-tabs'});
          tabs.append(only,familyAll);
          own.lastChild.replaceWith(recipientChip(primary));
          panel.append(node('strong','น้องที่เข้าพักด้วยกัน'),tabs,own);
          for(const pet of familyPets)if(pet.dog_id!==dog.id)addRecipient(pet,panel);
          if(familyUrl)panel.append(familyLink());
          else panel.append(node('p','ยังไม่มีลิงก์รวม กรุณาตรวจสอบลิงก์รายตัวของน้องทุกตัวก่อน'));
          panel.append(node('small','เลือกเฉพาะน้องที่ร่วมกิจกรรม ลิงก์รวมจะแสดงกิจกรรมที่เปิดให้ลูกค้าเห็นของทุกตัวในการเข้าพักนี้'));
          form.append(panel);
          all.textContent='เลือกทุกครอบครัว';
        }
        async function loadRecipients(){if(pending||loaded)return;pending=true;retry.hidden=true;loading.textContent='กำลังโหลดน้องที่กำลังเข้าพัก…';try{const r=await fetch('/api/care/batch-targets',{signal:controller.signal});if(!r.ok)throw Error();const result=await r.json();if(recipientSelectionLocked)return;for(const item of result.targets){if(item.stay_id===stayId&&item.dog_id===dog.id){primary=item;continue;}if(familyPets.length&&item.stay_id===stayId)continue;addRecipient(item,list);}stayingCount=result.total??result.targets.length;loaded=true;updateCount();loading.textContent=result.truncated?'รายชื่อมีจำนวนมาก กรุณาเปิดจากไทม์ไลน์ของน้องที่ต้องการ':recipientChecks.size?'':'ไม่มีน้องตัวอื่นที่กำลังเข้าพัก';}catch{loading.textContent='โหลดรายชื่อน้องไม่สำเร็จ กรุณาลองอีกครั้ง';retry.hidden=false;}finally{pending=false;}}
        group.ontoggle=()=>{if(group.open)loadRecipients();};retry.onclick=loadRecipients;controls.append(all,clear);group.append(summary,hint,controls,list,count,loading,retry);form.append(group);updateCount();
      }
      const activity = node("select");
      activity.required = true;
      activity.append(new Option("เลือกกิจกรรม",""));
      activity.append(...Object.entries(options).map(([id,label]) => new Option(translateLabel(label),id)));
      if (event) {
        const known = Object.keys(options).find((id) => options[id] === event.activity_label);
        if (!known && event.activity_label) activity.append(new Option(event.activity_label,"existing-activity"));
        activity.value = known || (event.activity_label ? "existing-activity" : event.kind);
      }
      const now = new Date();
      const recorded = event?.recorded_at;
      const date = Object.assign(node("input"),{type:"date",required:true,max:today,value:recorded?.slice(0,10) || today});
      const time = Object.assign(node("input"),{type:"time",required:true,value:recorded?.slice(11,16) || bangkokTime.format(now)});
      const note = Object.assign(node("textarea"),{rows:3,maxLength:500,value:event?.note || ""});
      const visible = Object.assign(node("input"),{type:"checkbox",checked:event ? Boolean(event.customer_visible) : true});
      const dateGrid = Object.assign(node("div"),{className:"formgrid"});
      for (const [caption,input] of [["วันที่กิจกรรม",date],["เวลากิจกรรม",time]]) {
        const label = node("label",caption); label.append(input); dateGrid.append(label);
      }
      const dateDetails=Object.assign(node('details'),{className:'care-record-time'}),dateSummary=node('summary');
      const updateDateSummary=()=>{dateSummary.textContent=(date.value===today?translateLabel('\u0e27\u0e31\u0e19\u0e19\u0e35\u0e49'):bookingDate.format(new Date(date.value+'T00:00:00Z')))+' · '+time.value;};updateDateSummary();date.addEventListener('change',updateDateSummary);time.addEventListener('change',updateDateSummary);dateDetails.append(dateSummary,dateGrid);
      form.addEventListener('invalid',event=>{if(dateGrid.contains(event.target))dateDetails.open=true;},true);
      form.append(dateDetails);
      for (const [caption,input] of [["ประเภทกิจกรรม",activity],["รายละเอียดเพิ่มเติม",note],
        ["แสดงกิจกรรม รูปภาพ และวิดีโอให้ลูกค้าเห็น",visible]]) {
        const label = node("label",caption);
        if(input === visible) {label.className="care-share-opt-in";label.prepend(input);} else label.append(input);
        form.append(label);
      }
      // Keep the original select as the single value for templates, validation and submission.
      const activityLabel=activity.parentElement;
      activityLabel.hidden=true;activity.required=false;
      const quick=Object.assign(node('div'),{className:'care-quick-activities'});
      const other=node('select'),otherLabel=node('label','กิจกรรมอื่น');
      const allOptions=[...activity.options].filter(option=>option.value);
      const ids=[...new Set([...frequent,...Object.keys(options)])].filter(id=>Object.hasOwn(options,id)).slice(0,4);
      other.append(new Option('เลือกกิจกรรม',''));
      for(const option of allOptions)if(!ids.includes(option.value))other.append(new Option(option.textContent,option.value));
      function choose(id){activity.value=id;activity.dispatchEvent(new Event('change',{bubbles:true}));}
      for(const id of ids){
        const chip=Object.assign(node('button',translateLabel(options[id])),{type:'button',className:'secondary'});
        chip.dataset.activity=id;chip.onclick=()=>choose(id);quick.append(chip);
      }
      const sync=()=>{other.value=ids.includes(activity.value)?'':activity.value;for(const chip of quick.children)chip.setAttribute('aria-pressed',String(chip.dataset.activity===activity.value));};
      sync();activity.addEventListener('change',sync);other.onchange=()=>choose(other.value);
      otherLabel.append(other);otherLabel.hidden=other.length===1;
      activityLabel.after(node('strong','ใช้บ่อย'),quick,otherLabel);
      const suggestions=Object.assign(node("details"),{className:"care-note-templates"});
      suggestions.append(node("summary","เลือกข้อความแนะนำ"));
      const search=Object.assign(node("input"),{type:"search",placeholder:"ค้นหาข้อความแนะนำ"});
      search.setAttribute("aria-label","ค้นหาข้อความแนะนำ");
      const choices=Object.assign(node("div"),{className:"care-template-choices"});
      const hint=node("small","เลือกแล้วแก้ไขข้อความให้ตรงกับการดูแลจริงได้ก่อนบันทึก");
      let templateLanguage=document.documentElement.lang === "en" ? "en" : "th";
      const languages=Object.assign(node("div"),{className:"service-segments"});languages.setAttribute("role","group");languages.setAttribute("aria-label","ภาษาข้อความแนะนำ");
      for(const [code,label] of [["th","TH"],["en","EN"]]){
        const button=Object.assign(node("button",label),{type:"button"});button.setAttribute("aria-pressed",String(code===templateLanguage));
        button.onclick=()=>{templateLanguage=code;for(const item of languages.children)item.setAttribute("aria-pressed",String(item===button));search.value="";showSuggestions(true);};languages.append(button);
      }
      suggestions.append(hint,languages,search,choices);
      // Thai has no word boundaries: match compact text and short fragments as well as words.
      const normalize=value=>value.normalize("NFKC").toLocaleLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
      function showSuggestions(ignoreNote=false){
        const query=normalize(search.value || (ignoreNote ? "" : note.value));
        const items=(templateLanguage === "en" ? englishTemplates : templates)[activity.value] || [];
        const rank=text=>{
          const value=normalize(text);
          if(!query)return 1;
          if(value.includes(query))return 100;
          let score=0;
          for(let i=0;i<query.length-1;i++)if(value.includes(query.slice(i,i+2)))score++;
          return score;
        };
        const matched=items.map(text=>({text,score:rank(text)})).filter(item=>item.score>0).sort((a,b)=>b.score-a.score);
        choices.replaceChildren();
        for(const {text} of matched.slice(0,30)){
          const choose=Object.assign(node("button",text),{type:"button",className:"secondary care-template-choice"});
          choose.onclick=()=>{
            if(note.value.trim() && note.value!==text && !confirm("แทนที่รายละเอียดเพิ่มเติมด้วยข้อความนี้หรือไม่?"))return;
            note.value=text;search.value="";suggestions.open=false;note.focus();
          };
          choices.append(choose);
        }
        if(!matched.length)choices.append(node("p","ไม่พบข้อความแนะนำ สามารถพิมพ์รายละเอียดเองได้"));
      }
      activity.addEventListener("change",()=>{search.value="";showSuggestions();});
      search.addEventListener("input",showSuggestions);
      note.addEventListener("input",()=>{showSuggestions();});
      suggestions.addEventListener("toggle",()=>{if(suggestions.open)showSuggestions();});
      note.parentElement.after(suggestions);showSuggestions();document.dispatchEvent(new CustomEvent('care-copy:mount',{detail:{form,activity,note}}));
      const attachments = node("fieldset");
      attachments.className = "intake-details";
      attachments.append(node("legend","รูปกิจกรรม · สูงสุด 4 รูป"));
      const removals = new Map();
      for (const photo of event?.photos || []) {
        const item = node("div");
        const image = Object.assign(node("img"),{src:endpoint+"/photos/"+photo.id,
          alt:"รูปกิจกรรมเดิม",loading:"lazy",className:"care-timeline-photo"});
        const check = Object.assign(node("input"),{type:"checkbox"});
        const remove = node("label","นำรูปนี้ออก");
        remove.prepend(check);
        item.append(image,remove);
        attachments.append(item);
        removals.set(check,photo);
      }
      const gallery = Object.assign(node("input"),{type:"file",accept:"image/*",multiple:true});
      const camera = Object.assign(node("input"),{type:"file",accept:"image/*"});
      camera.setAttribute("capture","environment");
      for (const [caption,input] of [["เลือกรูปจากเครื่อง",gallery],["📷 ถ่ายรูป",camera]]) {
        input.hidden = true;
        const choose = Object.assign(node("button",caption),{type:"button",className:"secondary care-file-action"});
        choose.onclick = () => input.click();
        const selected = node("small");
        selected.setAttribute("role","status");
        const thumbnails=Object.assign(node('div'),{className:'care-selected-photos'}),urls=[];
        const clear=()=>{for(const url of urls)URL.revokeObjectURL(url);urls.length=0;thumbnails.replaceChildren();};controller.signal.addEventListener('abort',clear,{once:true});
        input.onchange=()=>{
          clear();const files=Array.from(input.files);selected.textContent=files.length+' / 4';
          files.forEach((file,index)=>{
            const url=URL.createObjectURL(file);urls.push(url);
            const item=node('div'),remove=node('button','นำออก');remove.type='button';remove.className='secondary';
            remove.setAttribute('aria-label',remove.textContent+' · '+file.name);
            remove.onclick=()=>{const next=new DataTransfer();files.forEach((f,i)=>{if(i!==index)next.items.add(f);});input.files=next.files;input.onchange();};
            item.append(Object.assign(node('img'),{src:url,alt:file.name}),remove);thumbnails.append(item);
          });
        };
        attachments.append(input,choose,selected,thumbnails);
      }
      form.append(attachments);
      const videoAttachments=node("fieldset");videoAttachments.className="intake-details";
      videoAttachments.append(node("legend","วิดีโอกิจกรรม · สูงสุด 2 คลิป"),node("p","MP4 / MOV · ไม่เกิน 40 วินาทีต่อคลิป · ปรับขนาดอัตโนมัติก่อนอัปโหลด"));
      const videoRemovals=new Map();
      for(const video of event?.videos || []){
        const item=node("div"),player=Object.assign(node("video"),{controls:true,preload:"none"});player.setAttribute("playsinline","");
        player.src=endpoint+"/videos/"+video.id;if(video.has_poster)player.poster=player.src+"/poster.jpg";
        player.style.cssText="width:100%;max-height:16rem;border-radius:12px";
        const check=Object.assign(node("input"),{type:"checkbox"}),label=node("label","นำวิดีโอนี้ออก");label.prepend(check);item.append(player,label);videoAttachments.append(item);videoRemovals.set(check,video);
      }
      const videoGallery=Object.assign(node("input"),{type:"file",accept:"video/mp4,video/quicktime,.mp4,.mov,.m4v",multiple:true});
      const videoCamera=Object.assign(node("input"),{type:"file",accept:"video/*"});videoCamera.setAttribute("capture","environment");
      for(const [caption,input] of [["▶ เลือกวิดีโอ",videoGallery],["🎥 ถ่ายวิดีโอ",videoCamera]]){
        input.hidden=true;const choose=Object.assign(node("button",caption),{type:"button",className:"secondary care-file-action"});choose.onclick=()=>input.click();
        const selected=node("small");selected.setAttribute("role","status");input.onchange=()=>{
          selected.replaceChildren();const files=[...input.files];
          files.forEach((file,index)=>{const remove=node('button','นำออก');remove.type='button';remove.className='secondary';remove.setAttribute('aria-label',remove.textContent+' · '+file.name);
            remove.onclick=()=>{const next=new DataTransfer();files.forEach((f,i)=>{if(i!==index)next.items.add(f);});input.files=next.files;input.onchange();};
            const info=node('span',file.name+' · '+(file.size/1000000).toFixed(1)+' MB');
            selected.append(info,remove);
            if(files.length<=2)prepareActivityVideo(file,null,undefined,true).catch(error=>{
              info.append(' · '+error.message);
              info.style.color='var(--danger, #a32d24)';
            });
          });};videoAttachments.append(input,choose,selected);
      }
      const media=Object.assign(node('section'),{className:'care-record-media'});form.append(media);media.append(attachments,videoAttachments);
      mountSectionTabs(media,[{id:'photos',label:'รูปภาพ',nodes:[attachments]},{id:'videos',label:'วิดีโอ',nodes:[videoAttachments]}],{label:'สื่อกิจกรรม',selected:event?.videos?.length&&!event?.photos?.length?'videos':'photos'});

      const submit = node("button","บันทึกกิจกรรม");
      const cancel = Object.assign(node("button","ยกเลิก"),{type:"button",className:"secondary"});
      cancel.onclick = () => leave(false);
      async function reviewGroup(){
        const review=node('section'),list=recipientsView.cloneNode(true),back=node('button','กลับไปแก้ไข'),confirm=node('button','ยืนยันบันทึกกิจกรรม');
        review.className='care-group-review';back.type=confirm.type='button';back.className='secondary';
        const footer=Object.assign(node('div'),{className:'actions'});footer.append(back,confirm);
        review.append(node('h3','ตรวจสอบผู้รับ'),list,node('p',activity.selectedOptions[0].textContent+' · '+date.value+' · '+time.value),node('p',note.value),footer);
        form.hidden=true;editor.append(review);editor.scrollTop=0;back.focus();
        const accepted=await new Promise(resolve=>{back.onclick=()=>resolve(false);confirm.onclick=()=>resolve(true);});
        review.remove();form.hidden=false;return accepted;
      }
      const outcome = node("p","");
      outcome.setAttribute("role","status");
      const actions = Object.assign(node("div"),{className:"actions"});
      actions.append(cancel,submit);
      if(!event)form.append(recipientsView);
      form.append(outcome,actions);
      const uploadState=desk.uploads(dog.name,actions,controller.signal,resume);
      editor.setAttribute("aria-label",event ? "แก้ไขกิจกรรม" : "บันทึกกิจกรรม");
      const editorHeading=Object.assign(node('header'),{className:'care-editor-heading'}),editorIdentity=node('div'),closeEditor=Object.assign(node('button','กลับ'),{type:'button',className:'secondary'});closeEditor.onclick=()=>leave(true);editorIdentity.append(node("h2",event ? "แก้ไขกิจกรรม" : "บันทึกกิจกรรม"),selectedNames);editorHeading.append(editorIdentity,closeEditor);editor.replaceChildren(editorHeading,form);
      if(event && familyPets.length>1)form.prepend(node('p',document.documentElement.lang==='en'
        ? 'Editing a shared family post updates all pets included in that post. Individual posts stay separate.'
        : 'ถ้าเป็นโพสต์ครอบครัว การแก้ไขจะมีผลกับน้องทุกตัวในโพสต์นั้น ส่วนโพสต์รายตัวจะแก้เฉพาะน้องตัวนี้'));
      editor.oncancel=e=>{e.preventDefault();if(!submit.disabled)leave(true);};resume();
      editor.querySelector('h2').tabIndex=-1;editor.querySelector('h2').focus({preventScroll:true});
      const fit=()=>{if(window.visualViewport){editor.style.setProperty('--care-height',window.visualViewport.height+'px');editor.style.setProperty('--care-top',window.visualViewport.offsetTop+'px');}};
      for(const name of ['resize','scroll'])window.visualViewport?.addEventListener(name,fit,{signal:controller.signal});fit();
      const createKey = key();
      let savedEvent;
      let photoWork;
      let videoWork;
      let sourceMediaSaved=false;
      async function savePhotos() {
        const url = endpoint+"/events/"+savedEvent.eventId+"/photos";
        for (const photo of photoWork.remove) {
          if(photo.done)continue;
          const response = await fetch(url+"/"+photo.id,{method:"DELETE",headers:{"Content-Type":"application/json"},
            body:JSON.stringify({key:photo.key,revision:savedEvent.revision})});
          if (!response.ok) throw Error();
          photo.done=true;
        }
        for (const photo of photoWork.add) {
          if(photo.done)continue;
          const response = await fetch(url,{method:"POST",headers:{"Content-Type":"image/jpeg",
            "X-Event-Revision":savedEvent.revision,"X-Upload-Key":photo.key},body:photo.image});
          if (!response.ok) throw Error();
          photo.done=true;uploadState.update(photoWork,videoWork);
        }
      }
      async function saveVideos(){
        const url=endpoint+"/events/"+savedEvent.eventId+"/videos";
        for(const video of videoWork.remove){if(video.done)continue;const response=await fetch(url+"/"+video.id,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:video.key,revision:savedEvent.revision})});if(!response.ok)throw Error();video.done=true;}
        for(let i=0;i<videoWork.add.length;i++){
          const video=videoWork.add[i];
          if(!video.videoId){const result=await uploadActivityFile(url,video.file,{"Content-Type":video.file.type==="video/quicktime"?"video/quicktime":"video/mp4","X-Event-Revision":savedEvent.revision,"X-Upload-Key":video.key,"X-Video-Size":String(video.file.size)},percent=>{outcome.textContent="กำลังอัปโหลดวิดีโอ "+(i+1)+"/"+videoWork.add.length+" · "+percent+"%";});video.videoId=result.videoId;}
          if(!video.posterSaved){const response=await fetch(url+"/"+video.videoId+"/poster",{method:"POST",headers:{"Content-Type":"image/jpeg","X-Event-Revision":savedEvent.revision},body:video.poster});if(!response.ok)throw Error();video.posterSaved=true;uploadState.update(photoWork,videoWork);}
        }
      }
      form.onsubmit = async (action) => {
        action.preventDefault();
        if(submit.disabled)return;
        if(!activity.value){outcome.textContent=other.options[0].textContent;quick.querySelector("button")?.focus();return;}
        submit.disabled = true;cancel.disabled=true;closeEditor.disabled=true;
        try {
          if (!savedEvent) {
            recipients=[...recipientChecks].filter(([check])=>check.checked).map(([,item])=>item);
            if(recipients.length && !(await reviewGroup()))return;
            const files = [...gallery.files,...camera.files];
            const removed = [...removals].filter(([control]) => control.checked).map(([,photo]) => photo);
            if (files.length + removals.size - removed.length > 4) throw Error("แนบได้สูงสุด 4 รูปต่อกิจกรรม");
            const videoFiles=[...videoGallery.files,...videoCamera.files],removedVideos=[...videoRemovals].filter(([control])=>control.checked).map(([,video])=>({...video}));
            if(videoFiles.length+videoRemovals.size-removedVideos.length>2)throw Error("แนบได้สูงสุด 2 วิดีโอต่อกิจกรรม");
            const preparedVideos=[];
            for(const file of videoFiles){outcome.textContent="กำลังตรวจวิดีโอและเตรียมภาพปก…";preparedVideos.push(await prepareActivityVideo(file,key(),message=>{outcome.textContent=message;}));}
            videoWork={add:preparedVideos,remove:removedVideos};
            const add = [];
            for (const file of files) add.push({image:await resizedPhoto(file),key:key()});
            photoWork = {add,remove:removed};
            savedEvent = await submitCare({action:event ? "edit-event" : "add-event",eventId:event?.id,
              revision:event?.revision,activity:activity.value,note:note.value,day:date.value,time:time.value,
              visible:visible.checked,key:createKey});
            recipientSelectionLocked=true;
            for (const field of form.querySelectorAll("input,textarea,select,button")) field.disabled = true;
          }
          if(!sourceMediaSaved){uploadState.update(photoWork,videoWork);await savePhotos();await saveVideos();sourceMediaSaved=true;}
          if(recipients.length){
            outcome.style.whiteSpace='pre-line';
            const complete=await deliverCareBatch({
              recipients,copied:copiedRecipients,key:createKey,signal:controller.signal,
              source:{stayId,dogId:dog.id,eventId:savedEvent.eventId,revision:savedEvent.revision},
              en:document.documentElement.lang==='en',report:message=>{outcome.textContent=message;}
            });
            if(!complete){submit.textContent='ลองส่งรายการที่ค้าง';return;}
          }
          if (form.isConnected && !controller.signal.aborted) {
            toast("บันทึกกิจกรรมสำเร็จ");
            leave(false);
            editor.replaceChildren();
            if(directEntry){if(!returnToBoard && selected!=='care')await load(true);return;}
            if (day.value !== "" && day.value !== date.value) {
              if (![...day.options].some((entry) => entry.value === date.value)) {
                day.append(new Option(bookingDate.format(new Date(date.value)),date.value));
              }
              day.value = date.value;
            }
            await loadTimeline(true);
            status.textContent = recipients.length?'บันทึกกิจกรรมแล้ว · '+(1+recipients.length)+' ตัว':"บันทึกกิจกรรมแล้ว";
          }
        } catch (error) {
          const videoErrors={invalid_size:"วิดีโอต้องไม่เกิน 50 MB",too_long:"วิดีโอต้องไม่เกิน 40 วินาที",invalid_video:"รูปแบบวิดีโอไม่รองรับ กรุณาลองใช้ MP4 (H.264)"};
          outcome.textContent = (savedEvent ? "บันทึกกิจกรรมแล้ว แต่ไฟล์บางรายการยังไม่สำเร็จ กรุณาลองส่งไฟล์อีกครั้ง" : error.message)+(videoErrors[error.status] ? " · "+videoErrors[error.status] : "");
          if (savedEvent) {uploadState.update(photoWork,videoWork,true);submit.textContent = "ลองส่งไฟล์อีกครั้ง";}
        } finally { submit.disabled = false;cancel.disabled=false;closeEditor.disabled=false; }
      };
    }
    async function loadTimeline(reset) {
      const loading = ++requestNumber;
      const selectedDay = day.value;
      const query = new URLSearchParams();
      if (selectedDay) query.set("day",selectedDay);
      if(focusedEvent)query.set("event_id",focusedEvent);
      if (showingPublic) query.set("preview","1");
      else if (directEntry && initialAction) query.set("view","editor");
      if (!reset && next) {
        query.set("before_at",next.recordedAt);
        query.set("before_id",next.id);
      }
      if (reset) { feed.replaceChildren(); next = null; }
      more.disabled = true;
      status.textContent = "กำลังโหลด…";
      try {
        const response = await fetch(endpoint+"?"+query,{signal:controller.signal});
        if (!response.ok) throw Error();
        const data = await response.json();
        if (loading !== requestNumber || controller.signal.aborted) return;
        familyPets=data.family_pets||[];
        familyUrl=data.family_url||null;
        if (data.editor && directEntry && initialAction) {
          frequent=data.frequent;
          initialAction=null;
          openEditor(data.options,null,data.templates,data.templates_en);
          return;
        }
        renderSharing(data);
        record.hidden = showingPublic || data.status !== "checked_in";
        frequent=data.frequent||[];
        record.onclick = () => openEditor(data.options,null,data.templates,data.templates_en);
        if (initialAction && !record.hidden) {
          const event = typeof initialAction === "object" ? data.events.find(event=>event.id===initialAction.eventId) : null;
          if(initialAction === "record" || initialAction === "board-record" || event) {initialAction=null;openEditor(data.options,event,data.templates,data.templates_en);}
        }
        const extraDays = [...new Set([selectedDay,...data.days])].filter((value) => value && value !== today).sort().reverse();
        day.replaceChildren(new Option("วันนี้",today),new Option("ทุกวัน",""),
          ...extraDays.map((value) => new Option(bookingDate.format(new Date(value)),value)));
        day.value = selectedDay;
        renderDates();
        for (const event of data.events) {
          const card = Object.assign(node("article"),{className:"care-event"});
          const eventHeading = Object.assign(node("div"),{className:"care-event-heading"});
          const eventCopy = Object.assign(node("div"),{className:"care-event-copy"});
          const eventMeta = Object.assign(node("div"),{className:"care-event-meta"});
          eventHeading.append(eventCopy);
          card.append(eventHeading);
          const moment = new Date(event.recorded_at);
          const local = Number.isFinite(moment.valueOf()) ? bangkokTime.format(moment) : "";
          const label = translateLabel(event.activity_label || {food:"ให้อาหารแล้ว",medicine:"ให้ยาแล้ว",custom:"กิจกรรมอื่น"}[event.kind] || "กิจกรรม");
          eventMeta.append(Object.assign(node("span",local),{className:"care-event-clock"}),node("strong",label));
          eventCopy.append(eventMeta);
          if (!selectedDay) eventCopy.append(Object.assign(node("small",bookingDate.format(new Date(event.recorded_at.slice(0,10)))),{className:"muted"}));
          if (!showingPublic) eventCopy.append(Object.assign(node("small",event.customer_visible ? "แชร์ให้ลูกค้าเห็น" : "สำหรับพนักงาน"),{className:"muted"}));
          if (event.note) eventCopy.append(Object.assign(node("p",event.note),{className:"care-event-note"}));
          if (event.photos.length) {
            const gallery = Object.assign(node("div"),{className:"care-media-gallery"});
            for (const photo of event.photos) {
              const link = Object.assign(node("a"),{href:endpoint+"/photos/"+photo.id});
              link.dataset.carePhoto = "";
              link.setAttribute("aria-haspopup","dialog");
              link.append(Object.assign(node("img"),{src:link.href,alt:"รูปกิจกรรม",loading:"lazy"}));
              const tile=Object.assign(node("div"),{className:"care-photo-tile"});tile.append(link);
              if(photo.hearted)tile.append(Object.assign(node("span","❤️ ผู้ปกครองส่งหัวใจ"),{className:"care-heart-count"}));
              gallery.append(tile);
            }
            card.append(gallery);
          }
          if(event.videos?.length){
            const gallery=Object.assign(node("div"),{className:"care-video-gallery"});
            for(const video of event.videos){const tile=Object.assign(node("div"),{className:"care-video-tile"});
              const player=Object.assign(node("video"),{controls:true,preload:"none"});player.setAttribute("playsinline","");player.setAttribute("aria-label","วิดีโอกิจกรรม");
              const url=endpoint+"/videos/"+video.id;if(video.has_poster)player.poster=url+"/poster.jpg";
              const source=Object.assign(node("source"),{src:url,type:video.mime});player.append(source);
              const link=Object.assign(node("a","เปิดวิดีโอ หากอุปกรณ์นี้เล่นไม่ได้"),{href:url,target:"_blank",rel:"noopener noreferrer"});
              tile.append(player,node("p","▶ "+Math.ceil(video.duration_ms/1000)+" วินาที · "+(video.byte_size/1000000).toFixed(1)+" MB"),link);if(video.hearted)tile.append(Object.assign(node("span","❤️ ผู้ปกครองส่งหัวใจ"),{className:"care-heart-count"}));gallery.append(tile);
            }card.append(gallery);
          }
          card.append(careDiscussion(event,stayId,dog.id,showingPublic));
          if (!showingPublic && data.status === "checked_in") {
            const edit = Object.assign(node("button","แก้ไขกิจกรรม"),{type:"button"});
            const remove = Object.assign(node("button","ลบกิจกรรม"),{type:"button",className:"delete-deposit"});
            edit.onclick = () => openEditor(data.options,event,data.templates,data.templates_en);
            remove.onclick = async () => {
              if (!confirm("ลบกิจกรรมนี้หรือไม่?")) return;
              remove.disabled = true;
              try {
                await submitCare({action:"remove-event",eventId:event.id,revision:event.revision});
                if (card.isConnected && !controller.signal.aborted) await loadTimeline(true);
              } catch (error) { status.textContent = error.message; }
              finally { remove.disabled = false; }
            };
            const actions = Object.assign(node("div"),{className:"care-event-actions"});
            for (const [button,icon] of [[edit,"edit"],[remove,"delete"]]) {
              button.setAttribute("aria-label",button.textContent);
              button.title = button.textContent;
              button.className = "appointment-icon " + (icon === "delete" ? "danger" : "secondary");
              button.replaceChildren(careIcon(icon));
            }
            actions.append(edit,remove); eventHeading.append(actions);
          }
          feed.append(card);
        }
        status.textContent = feed.querySelector("article") ? "" : "ยังไม่มีกิจกรรมในช่วงนี้";
        if(!showingPublic && data.events.length)markDiscussionRead(stayId,dog.id,data.events.map(event=>event.id));
        if(focusedEvent)feed.querySelector(".care-discussion")?.scrollIntoView({block:"nearest",behavior:"smooth"});
        next = data.next;
        more.hidden = !next;
      } catch {
        if (loading === requestNumber && !controller.signal.aborted) status.textContent = "โหลดไทม์ไลน์ไม่ได้ กรุณาลองใหม่";
      } finally {
        if (loading === requestNumber) more.disabled = false;
      }
    }
    preview.onclick = () => {
      showingPublic = !showingPublic;
      reportActions.hidden=showingPublic;
      preview.setAttribute("aria-pressed",showingPublic);
      preview.textContent = showingPublic ? "กลับไปดูกิจกรรมทั้งหมด" : "ดูเฉพาะที่ลูกค้าเห็น";
      loadTimeline(true);
    };
    day.onchange = () => loadTimeline(true);
    more.onclick = () => loadTimeline(false);
    loadTimeline(true);
  }

  function documentActions(kind,id,controller,paymentId=null,care=null) {
    const group = node("section");
    group.className = "intake-details document-tools";
    const heading = {receipt:'ใบเสร็จรับเงิน',stay:"เอกสารสรุปการเข้าพัก",booking:"ใบยืนยันการจอง",deposit:"ใบรับมัดจำ",care:"ส่งสรุปกิจกรรมที่แชร์ให้ลูกค้า"}[kind];
    group.append(node("h4",heading));
    const language = node("select");
    language.append(new Option("ไทย","th"),new Option("English","en"));
    language.value=document.documentElement.lang;
    const languageLabel = node("label","ภาษาเอกสาร");
    languageLabel.append(language);
    const base = care ? "/api/stays/"+id+"/dogs/"+care.dogId+"/timeline/export"
      : "/api/documents/"+kind+"/"+id+(paymentId === null ? "" : "/"+paymentId);
    const period = care ? node("select") : null;
    if (period) {
      if (care.day && care.day !== care.today) period.append(new Option("วันที่เลือก · "+bookingDate.format(new Date(care.day)),care.day));
      period.append(new Option("วันนี้",care.today),new Option("ทุกวัน","all"));
      period.value = care.day || "all";
    }
    const formatUrl = (kind) => base+"."+kind+"?"+new URLSearchParams(period
      ? {lang:language.value,day:period.value} : {lang:language.value});
    const print = Object.assign(node("a","เปิดแบบพิมพ์"),{href:formatUrl("html"),target:"_blank",rel:"noopener"});
    const actions = node("div");
    actions.className = "photo-actions";
    actions.append(languageLabel);
    if (period) {
      const field = node("label","ช่วงกิจกรรม");
      field.append(period);
      actions.append(field);
    }
    actions.append(print);
    group.append(actions);
    const preview = node("div");
    const status = node("p","");
    status.setAttribute("role","status");
    group.append(status,preview);
    let imageUrl;
    let generation = 0;
    function clearImage() {
      generation++;
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = undefined;
      preview.replaceChildren();
    }
    controller.signal.addEventListener("abort",clearImage,{once:true});
    function refreshLinks() {
      print.href = formatUrl("html");
      status.textContent = "";
      clearImage();
    }
    language.addEventListener("change",refreshLinks);
    period?.addEventListener("change",refreshLinks);
    if (canExport) {
      const pdf = Object.assign(node("a","ดาวน์โหลด PDF"),{href:formatUrl("pdf"),target:"_blank",rel:"noopener"});
      const png = Object.assign(node("button","ดูรูป PNG"),{type:"button"});
      actions.append(pdf,png);
      const refreshPdf = () => { pdf.href = formatUrl("pdf"); };
      language.addEventListener("change",refreshPdf);
      period?.addEventListener("change",refreshPdf);
      png.onclick = async () => {
        clearImage();
        const attempt = generation;
        png.disabled = true;
        status.textContent = "กำลังสร้างรูป…";
        try {
          const response = await fetch(formatUrl("png"),{signal:controller.signal});
          if (response.status === 422) throw Error("รูปยาวหรือไฟล์แนบใหญ่เกินขนาด ลองเลือกวันเดียวหรือเปิดแบบพิมพ์");
          if (!response.ok || !response.headers.get("Content-Type")?.startsWith("image/png")) throw Error();
          const blob = await response.blob();
          if (attempt !== generation || controller.signal.aborted) return;
          imageUrl = URL.createObjectURL(blob);
          const img = Object.assign(node("img"),{src:imageUrl,alt:heading,className:"coupon-preview"});
          const documentRef = care ? id+"-"+care.dogId+"-"+period.value : id+(paymentId === null ? "" : "-"+paymentId);
          const fileName = "little-paws-"+kind+"-"+documentRef+"-"+language.value+".png";
          const download = Object.assign(node("a","ดาวน์โหลดรูป"),{href:imageUrl,download:fileName});
          preview.append(img,download,node("p","บนมือถือ แตะค้างที่รูปเพื่อบันทึกหรือแชร์"));
          status.textContent = "";
        } catch (error) {
          if (attempt === generation && !controller.signal.aborted) status.textContent =
            error.message || "สร้างรูปไม่ได้ กรุณาลองใหม่หรือเปิดแบบพิมพ์";
        } finally { png.disabled = false; }
      };
    }
    return group;
  }

  function stayPaymentDetails(stay,money,controller) {
    const view = Object.assign(node("section"),{className:"record-payment-history"});
    view.append(node("h4","ประวัติการชำระเงิน"));
    if (!stay.payments.length) view.append(node("p","ยังไม่มีรายการชำระ"));
    const locked = stay.status === "completed" || stay.status === "cancelled" || Boolean(stay.cancelled_at);
    const base = "/api/stays/" + stay.id;
    const day = (value) => bookingDate.format(new Date(value));
    const errors = {reward_review_required:document.documentElement.lang==='en'?'This booking uses free-night rewards. Manage changes in Rewards.':'รายการนี้ใช้สิทธิ์พักฟรี กรุณาจัดการการเปลี่ยนแปลงผ่าน Rewards',invalid:"กรุณาตรวจข้อมูลและระบุเหตุผล",forbidden:"บัญชีนี้ไม่มีสิทธิ์บันทึก",
      not_found:"ไม่พบรายการเข้าพัก",refund_exceeded:"ยอดคืนเกินยอดที่คืนได้",
      stay_closed:"แก้ไขได้เฉพาะการเข้าพักที่ยังไม่ได้เช็กเอาต์หรือยกเลิก",
      conflict:"รายการเปลี่ยนแล้ว กรุณาเปิดสรุปการเข้าพักใหม่"};

    async function mutate(path,method,body,control,status,success) {
      control.disabled = true;
      status.textContent = "กำลังบันทึก…";
      try {
        const response = await fetch(base+path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
        if (controller.signal.aborted) return "closed";
        if (!response.ok) {
          const result = await response.json();
          status.textContent = errors[result.status] || "ยังยืนยันผลการบันทึกไม่ได้ กรุณาตรวจรายการ";
          return response.status < 500 ? "rejected" : "uncertain";
        }
        toast(success);
        await Promise.all([showStay(stay.id),["current","outstanding","history"].includes(selected) && load(true)]);
        return "saved";
      } catch {
        if (!controller.signal.aborted) status.textContent = "ยังยืนยันผลไม่ได้ กรุณาลองบันทึกรายการเดิมอีกครั้ง";
        return "uncertain";
      } finally { control.disabled = false; }
    }

    function reasonForm(label,submitText) {
      const form = Object.assign(node("form"),{className:"payment-correction"});
      const name = node("label",label);
      const reason = Object.assign(node("textarea"),{required:true,maxLength:500,rows:2});
      const submit = Object.assign(node("button",submitText),{type:"submit",className:"delete-deposit"});
      const status = node("p");
      status.setAttribute("role","status");
      name.append(reason);
      form.append(name,submit,status);
      return {form,reason,submit,status};
    }

    for (const payment of stay.payments) {
      const row = Object.assign(node("div"),{className:"payment-entry"});
      const text = node("p",[day(payment.occurred_on),payment.received_time,
        payment.payment_method==='advance'?(document.documentElement.lang==='en'?'Customer deposit applied':'ใช้เงินฝากลูกค้า'):(paymentLabels[payment.payment_type] || payment.payment_type),money(payment.amount_cents)].filter(Boolean).join(" · "));
      const label = "ลบรายการชำระเงิน " + money(payment.amount_cents);
      const remove = Object.assign(node("button"),{type:"button",disabled:locked||payment.payment_method==='advance'||Boolean(stay.pricing?.stay_pass?.precheckin_cash_history?.length&&payment.payment_type==='deposit'),title:label,
        className:"delete-deposit payment-remove"});
      remove.setAttribute("aria-label",label);
      const ns = "http://www.w3.org/2000/svg";
      const icon = document.createElementNS(ns,"svg");
      for (const [name,value] of Object.entries({width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",
        stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"})) icon.setAttribute(name,value);
      const shape = document.createElementNS(ns,"path");
      shape.setAttribute("d","M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5");
      icon.append(shape);
      remove.append(icon);
      const {form,reason,submit,status} = reasonForm("เหตุผลที่ลบรายการ","ยืนยันลบรายการ");
      form.hidden = true;
      const requestKey = key();
      remove.onclick = () => { form.hidden = !form.hidden; if (!form.hidden) reason.focus(); };
      form.onsubmit = (event) => {
        event.preventDefault();
        if (submit.disabled) return;
        if (!reason.value.trim()) { status.textContent = "กรุณาระบุเหตุผล"; return; }
        mutate("/payments/"+payment.id,"DELETE",{requestKey,reason:reason.value,
          paymentKey:payment.payment_key,occurredOn:payment.occurred_on,receivedTime:payment.received_time,
          amountCents:payment.amount_cents,paymentType:payment.payment_type},submit,status,"ลบรายการชำระเงินแล้ว");
      };
      row.append(text,remove);
      view.append(row,form);
      if(payment.transaction_kind==='income' && payment.amount_cents>0 && payment.payment_method!=='advance' &&
         ['deposit','checkin','additional'].includes(payment.payment_type)){
        const receipt=node('details');
        receipt.className='stay-receipt';
        receipt.append(node('summary','ใบเสร็จรับเงินครั้งนี้'),
          documentActions('receipt',stay.id,controller,payment.id));
        view.append(receipt);
      }
    }

    if(stay.pricing?.stay_pass?.precheckin_cash_history?.length){
      view.append(node('h4',document.documentElement.lang==='en'?'Refunds before check-in':'เงินคืนก่อนเช็กอิน'));
      for(const entry of stay.pricing.stay_pass.precheckin_cash_history)view.append(node('p',day(entry.occurred_on)+' · '+entry.received_time+' · '+money(entry.amount_cents)));
    }
    if (stay.payment_deletions.length) {
      const audit = Object.assign(node("details"),{className:"payment-correction"});
      audit.append(node("summary","ประวัติรายการชำระที่ลบแล้ว · " + stay.payment_deletions.length));
      for (const entry of stay.payment_deletions) {
        audit.append(node("p",[day(entry.occurred_on),paymentLabels[entry.payment_type] || entry.payment_type,
          money(entry.amount_cents),entry.reason].join(" · ")));
      }
      view.append(audit);
    }

    if (stay.cancelled_at) {
      const moment = new Date(stay.cancelled_at);
      const cancelledAt = Number.isFinite(moment.valueOf())
        ? [day(parts.format(moment)),bangkokTime.format(moment)] : [];
      view.append(node("h4","ยกเลิกรายการเข้าพัก"),
        node("p",[...cancelledAt,stay.cancel_reason].filter(Boolean).join(" · ")));
      if (stay.refunds.length) {
        view.append(node("h4","ประวัติการคืนเงิน"));
        for (const refund of stay.refunds) view.append(node("p",[day(refund.date),refund.received_time,
          money(Math.round(refund.amount*100)),refund.note].filter(Boolean).join(" · ")));
      }
      if (stay.refundable_cents > 0) {
        const {form,reason,submit,status} = reasonForm("เหตุผลที่คืนเงิน","บันทึกคืนเงิน");
        const today = parts.format(new Date());
        const amount = Object.assign(node("input"),{type:"number",min:".01",max:(stay.refundable_cents/100).toFixed(2),step:".01",required:true});
        const date = Object.assign(node("input"),{type:"date",value:today,max:today,required:true});
        const amountLabel = node("label","ยอดคืนเงิน (บาท)");
        const dateLabel = node("label","วันที่คืนเงิน");
        amountLabel.append(amount);
        dateLabel.append(date);
        form.prepend(amountLabel,dateLabel);
        let pending = null;
        form.onsubmit = async (event) => {
          event.preventDefault();
          if (submit.disabled) return;
          if (!reason.value.trim()) { status.textContent = "กรุณาระบุเหตุผล"; return; }
          pending ||= {amountCents:Math.round(amount.valueAsNumber*100),paymentDate:date.value,key:key(),reason:reason.value};
          for (const input of [amount,date,reason]) input.readOnly = true;
          const result = await mutate("/refund","POST",pending,submit,status,"บันทึกคืนเงินแล้ว");
          if (result === "rejected") {
            pending = null;
            for (const input of [amount,date,reason]) input.readOnly = false;
          }
        };
        view.append(node("strong","ยอดที่คืนได้ " + money(stay.refundable_cents)),form);
      }
    } else if (locked || stay.pricing?.stay_pass) {
      view.append(Object.assign(node("button","ยกเลิกรายการเข้าพัก"),{type:"button",disabled:true}));
    } else {
      const section = Object.assign(node("details"),{className:"payment-correction"});
      const {form,reason,submit,status} = reasonForm("เหตุผลที่ยกเลิก","ยืนยันยกเลิกการเข้าพัก");
      form.onsubmit = (event) => {
        event.preventDefault();
        if (submit.disabled) return;
        if (!reason.value.trim()) { status.textContent = "กรุณาระบุเหตุผล"; return; }
        if (confirm("ยืนยันยกเลิกการเข้าพักและรายการชำระเงินที่เกี่ยวข้องหรือไม่?")) {
          mutate("/cancel","POST",{reason:reason.value},submit,status,"ยกเลิกการเข้าพักและรายการชำระแล้ว");
        }
      };
      section.append(node("summary","ยกเลิกรายการเข้าพัก"),form);
      view.append(section);
    }
    return view;
  }

  function recordHeading(title,subtitle,state,kind) {
    const heading=Object.assign(node("div"),{className:"record-heading"});
    const copy=node("div");copy.append(node("h3",title),node("p",subtitle));
    const badge=Object.assign(node("span",state || ""),{className:"record-badge"});badge.dataset.state=kind || "";
    heading.append(copy,badge);return heading;
  }
  function pricingBreakdown(record) {
    const pass=record.stay_pass||record.pricing?.stay_pass;
    if(pass){const section=Object.assign(node('section'),{className:'record-pricing'});const en=document.documentElement.lang==='en',label=(th,eng)=>en?eng:th;
     if(!Array.isArray(pass.settlement?.rows)){
       const lang=document.documentElement.lang;
       section.append(node('h4','Little Paws Stay Pass'),node('p',lang==='en'?'Review the original Stay Pass agreement.':'กรุณาตรวจข้อตกลง Stay Pass เดิม'));
       return section;
     }
     const vip=(record.pricing?.rewards?.vip_discount_cents||0)+(pass.settlement.vip_discount_cents||0);
     if(vip>0)section.append(recordAmounts([[en?'Before discount':'ค่าฝากก่อนลด',pass.settlement.cash_cents+vip],['Paws VIP',-vip],[en?'After discount':'ค่าฝากหลังลด',pass.settlement.cash_cents]]));
     section.append(node('h4','Little Paws Stay Pass'),node('p',pass.pass_number+' · '+(pass.credit_units/4)+' '+label('วัน','days')),node('p',label('รับกลับล่าช้ารวม: ','Total late-pickup units: ')+(pass.settlement.late_units/4)+' '+label('วัน','days')+' · '+label('หัก Pass: ','Covered by Pass: ')+(pass.settlement.rows.reduce((n,r)=>n+(r.late_covered_units||0),0)/4)+' '+label('วัน','days')),
      node('p',label('ส่วนเกินที่ชำระเป็นเงิน: ','Cash-covered portion: ')+(pass.settlement.cash_units/4)+' '+label('วัน','days')+' · '+baht.format(pass.settlement.cash_cents/100)));if(pass.pass_usage?.length>1)for(const card of pass.pass_usage)section.append(node('p',card.pass_number+' · '+(card.units/4)+' '+label('วัน','days')));if(Number.isSafeInteger(pass.settlement.late_cash_cents))section.append(node('p',label('ค่ารับกลับช้าส่วนที่เป็นเงิน: ','Late pickup cash: ')+baht.format(pass.settlement.late_cash_cents/100)));if(pass.cancellation_cash_fees_cents)section.append(node('p',label('ค่าบริการยกเลิกที่รวมมาจากการจอง: ','Cancellation fees carried from the booking: ')+baht.format(pass.cancellation_cash_fees_cents/100)));return section;}

    const p=record.pricing;const panel=Object.assign(node("section"),{className:"boarding-price-breakdown"});
    if(!p)return panel;
    if(p.service && p.service!=="overnight" && !p.grandfathered){panel.hidden=true;return panel;}
    panel.append(node("h4","รายละเอียดค่าบริการ"));
    if(p.rewards){
      const en=document.documentElement.lang==='en',vip=p.rewards.vip_discount_cents;
      if(Number.isSafeInteger(vip)&&vip>0){
        const base=p.base_cents,rate=vip*100/base;
        const net=record.boarding_cents??(record.total_cents-(record.extra_charges||[]).reduce((sum,r)=>sum+(r.voided_at?0:r.amount_cents),0));
        if(!p.stay_pass&&!p.extensions?.length&&Number.isSafeInteger(base)&&base>=vip&&base+(p.fee_cents||0)-vip===net){
          panel.append(recordAmounts([[en?'Before discount':'ค่าฝากก่อนลด',base],['Paws VIP'+(Number.isInteger(rate)?' ('+rate+'%)':''),-vip],[en?'After discount':'ค่าฝากหลังลด',base-vip]]));
        }else panel.append(node('strong',(en?'Paws VIP discount already applied ':'หักส่วนลด Paws VIP แล้ว ')+baht.format(vip/100)));
      }else panel.append(node('p','Paws '+(p.rewards.tier==='vip'?'VIP':'Member')));
      panel.append(node('small',en?'Points are awarded after checkout and full payment.':'ได้รับคะแนนหลังเช็กเอาต์และชำระครบแล้ว'));}
    if(p.extensions?.length){const latest=p.extensions.at(-1);panel.append(recordAmounts([[document.documentElement.lang==='en'?'Previous agreed total':'ยอดที่ตกลงก่อนต่อวันพัก',latest.before.total_cents],[document.documentElement.lang==='en'?'Added this time':'เพิ่มครั้งนี้',latest.added_cents],[document.documentElement.lang==='en'?'New agreed total':'ยอดที่ตกลงใหม่',latest.after.total_cents]]));return panel;}
    if(p.grandfathered){panel.append(node("p","รายการเดิม: ใช้ยอดที่ตกลงไว้ ไม่คิดค่ารับกลับล่าช้าเพิ่ม"));return panel;}
    panel.append(node("p","จำนวนวัน "+p.base_days+" · รอบละ 24 ชั่วโมง"));
    if(p.service === "overnight" || record.service_type === "overnight" || p.percent || p.extra_minutes){
      panel.append(node("p","เวลาส่วนเกิน "+Math.floor(p.extra_minutes/60)+" ชม. "+(p.extra_minutes%60)+" นาที · ผ่อนผันฟรี 2 ชั่วโมง"));
      panel.append(node("p",p.percent===100 ? "เกิน 12 ชั่วโมง: เพิ่ม 1 วัน" : p.percent ? "อัตรารับกลับล่าช้า "+p.percent+"% ของราคาต่อวัน" : "ไม่มีค่ารับกลับล่าช้า"));
    }
    for(const row of p.rows || []){
      const dog=record.dogs?.find(dog=>dog.id===row.dog_id);
      panel.append(node("p",(dog?.name || "")+" · ค่าฝาก "+baht.format(row.base_cents/100)+" · รับกลับล่าช้า "+baht.format(row.fee_cents/100)));
    }
    panel.append(recordAmounts([["ค่าฝากปกติ",p.base_cents],["ค่ารับกลับล่าช้ารวม",p.fee_cents]]));return panel;
  }
  function recordFacts(record,service,unit) {
    const facts=Object.assign(node("dl"),{className:"record-facts"});
    const refs=[record.stay_number,record.booking_number].filter(Boolean).join(" / ") || "—";
    for(const [label,value] of [["ลูกค้า",record.customer],["หมายเลขอ้างอิง",refs],
      ["วันเข้าพัก",bookingDate.format(new Date(record.checkin))+(record.pricing?.checkin_time ? " · "+record.pricing.checkin_time : "")],["วันรับกลับ",bookingDate.format(new Date(record.checkout))+(record.pricing?.checkout_time ? " · "+record.pricing.checkout_time : "")],
      ["ประเภทบริการ",service],[unit === "เดือน" ? "จำนวนเดือน" : "จำนวนวัน",record.charged_nights+" "+unit]]){
      const item=node("div");item.append(node("dt",label),node("dd",value));facts.append(item);
    }return facts;
  }
  function recordAmounts(entries,masked=false) {
    const totals=Object.assign(node("div"),{className:"record-amounts"});
    for(const [label,value] of entries){const item=node("div");
      item.append(node("small",label),node("strong",masked?"****":value === null || value === undefined ? "—" : baht.format(value/100)));totals.append(item);
    }return totals;
  }
  function recordDogs(record,unit,timeline) {
    const list=Object.assign(node("ul"),{className:"record-dogs"});
    for(const dog of record.dogs){
      const item=node("li");const photo=Object.assign(node("img"),{alt:dog.name,loading:"lazy",src:"/api/customers/"+record.customer_id+"/dogs/"+dog.id+"/photo"});
      photo.onerror=()=>{photo.onerror=null;photo.src="/static/little-paws-icon.png";};
      const profile=readProfile(dog),en=document.documentElement.lang==='en';
      const breed=profile.breed?.trim?.() || '—';
      const size=(en?{small:'Small',medium:'Medium',large:'Large',xl:'Extra large (XL)'}:sizes)[dog.size] || '—';
      const traits=node('small',(en?'Breed: ':'สายพันธุ์ ')+breed+' · '+(en?'Size: ':'ขนาด')+size);
      traits.className='record-dog-traits';
      const copy=node("div");
      copy.append(node("strong",dog.name),traits,node("small",dog.nightly_rate_cents === null ? "รอระบุราคา" : ((record.stay_pass||record.pricing?.stay_pass)?(document.documentElement.lang==="en"?"Regular reference: ":"ราคาอ้างอิง: "): "")+baht.format(dog.nightly_rate_cents/100)+" / "+unit));
      const gender=en?{male:'Male',female:'Female'}[profile.gender]:genders[profile.gender],neuter=en?{yes:'Neutered',no:'Not neutered'}[profile.neutered]:neutered[profile.neutered];
      const facts=[gender||translateLabel('ไม่ระบุเพศ'),neuter||translateLabel('ไม่ระบุสถานะทำหมัน'),profile.birth_date?dogAge(new Date(profile.birth_date)):translateLabel('ไม่ระบุอายุ'),profile.weight?profile.weight+' '+translateLabel('กก.'):translateLabel('ไม่ระบุน้ำหนัก')];copy.append(node('small',facts.join(' · ')));
      item.append(photo,copy);
      if(timeline){const button=Object.assign(node("button","จัดการไทม์ไลน์"),{type:"button",className:"secondary"});button.onclick=()=>showCareTimeline(record.id,dog);item.append(button);}
      list.append(item);
    }return list;
  }

  function stayExtensionEditor(stay) {
    const tx=(th,en)=>document.documentElement.lang==='en'?en:th;
    const form=Object.assign(node('form'),{className:'stay-extension-form'});
    const status=node('p');status.setAttribute('role','status');
    form.append(node('h3',tx('ต่อวันเข้าพัก','Extend stay')),node('p',tx('คงยอดเดิมและคิดเฉพาะส่วนต่าง โดยใช้ราคาของน้องในรายการนี้','Keep the agreed total and add only the difference at the saved dog rates.')));
    const fields=Object.assign(node('section'),{className:'extension-fields'});
    const input=(label,type,value)=>{const wrap=node('label',label),field=type==='textarea'?Object.assign(node('textarea'),{value,required:true,rows:2}):Object.assign(node('input'),{type,value,required:true});wrap.append(field);fields.append(wrap);return field;};
    const date=input(tx('วันรับกลับใหม่','New pickup date'),'date',stay.intake?.scheduled_pickup?.day||stay.checkout);date.min=date.value;
    const time=input(tx('เวลารับกลับใหม่','New pickup time'),'time',stay.intake?.scheduled_pickup?.time||stay.pricing?.checkout_time||stay.intake?.pickup_time||'');
    const reason=input(tx('เหตุผลการต่อวันพัก','Reason for extension'),'textarea','');reason.maxLength=500;reason.parentElement.className='extension-wide';
    const preview=node('section');preview.className='extension-wide';preview.setAttribute('aria-live','polite');
    const amount=input(tx('รับชำระเพิ่มครั้งนี้ (บาท)','Payment now (THB)'),'number','0');amount.min='0';amount.step='0.01';amount.parentElement.className='extension-wide';
    const day=input(tx('วันที่ชำระ','Payment date'),'date',parts.format(new Date()));day.max=parts.format(new Date());
    const clock=input(tx('เวลาชำระ','Payment time'),'time',bangkokTime.format(new Date()));
    const warningLabel=node('label',tx('ตรวจสอบปฏิทินแล้ว ยืนยันต่อวันพักในช่วงวันหยุด','Calendar reviewed: confirm the extension during a holiday'));warningLabel.className='extension-wide';const warningReviewed=Object.assign(node('input'),{type:'checkbox'});warningLabel.prepend(warningReviewed);warningLabel.hidden=true;fields.insertBefore(warningLabel,amount.parentElement);
    fields.insertBefore(preview,amount.parentElement);
    const actions=Object.assign(node('div'),{className:'record-actions extension-wide'});
    const save=Object.assign(node('button',tx('ยืนยันต่อวันพักและบันทึก','Confirm extension')),{type:'submit',disabled:true});
    const back=Object.assign(node('button',tx('กลับไปหน้าสรุป','Back to summary')),{type:'button',className:'secondary'});back.onclick=()=>showStay(stay.id);
    actions.append(save,back);form.append(fields,actions,status);bookingContent.replaceChildren(form);
    const messages={invalid:tx('กรุณาระบุวันและเวลาที่ช้ากว่ากำหนดเดิม','Choose a pickup time later than the current one.'),
      conflict:tx('ข้อมูลเปลี่ยนแล้ว กรุณาเปิดสรุปล่าสุด','The record changed. Reload the latest summary.'),
      missing_original_time:tx('รายการเดิมไม่มีเวลาครบ กรุณาตรวจเวลาเข้าพักและรับกลับก่อน','Original check-in/pickup times are missing. Review them first.'),
      capacity_review_required:tx('ช่วงต่อวันพักมีวันหยุดหรือที่ว่างต้องตรวจสอบ กรุณาตรวจปฏิทินก่อน','Review capacity, overlapping stays or shop holidays in the calendar first.'),
      payment_exceeds:tx('จำนวนเงินรับมากกว่ายอดค้าง','Payment exceeds the outstanding balance.'),
      reward_review_required:tx('รายการนี้ใช้สิทธิ์พักฟรี กรุณาตรวจการจัดสรรสิทธิ์ก่อนต่อวันพัก','This stay uses free-night rewards. Review allocation before extending.'),
      pass_review_required:tx('รายการ Stay Pass ต้องตรวจโควตาเพิ่มเติมก่อน ยังไม่เปิดการต่อวันพักในชุดนี้','Stay Pass extensions require quota reconciliation and are not enabled in this build.'),
      service_review_required:tx('ส่วนนี้รองรับฝากค้างคืน บริการอื่นให้ตรวจรายละเอียดก่อน','This extension flow supports overnight stays. Review other services separately.'),
      payment_review_required:tx('รายการเก่ายังไม่แยกยอดรับชำระ กรุณาตรวจประวัติเงินก่อน','Review historical payments before extending this legacy record.'),
      missing_rate:tx('กรุณาตรวจราคาของสุนัขทุกตัวก่อน','Review every dog’s saved rate first.')};
    let quote=null,serial=0,key=crypto.randomUUID().replaceAll('-',''),attempt=null;
    async function calculate(){const seq=++serial;quote=null;save.disabled=true;preview.replaceChildren(node('p',tx('กำลังคำนวณ…','Calculating…')));
      try{const response=await fetch('/api/stays/'+stay.id+'/extension/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({checkout:date.value,checkoutTime:time.value})}),data=await response.json();
        if(seq!==serial||!form.isConnected)return;
        if(data.status!=='ready'){preview.replaceChildren(node('p',messages[data.status]||tx('ยังคำนวณไม่ได้ กรุณาตรวจข้อมูล','Unable to quote. Review the details.')));return;}
        quote=data;preview.replaceChildren(recordAmounts([[tx('ยอดเดิม','Previous total'),data.old_total_cents+(data.extra_cents||0)],[tx('ค่าใช้จ่ายเพิ่ม','Additional charge'),data.added_cents],[tx('ยอดสุทธิใหม่','New total'),data.billing_total_cents??data.total_cents]]),node('p',tx('รับชำระแล้ว','Received')+' '+baht.format(data.paid_cents/100)+' · '+tx('ยอดค้างชำระ','Outstanding')+' '+baht.format(data.due_cents/100)));
        if(data.reward_change?.added_discount_cents>0)preview.append(node('strong',tx('ส่วนลด Paws VIP สำหรับวันพักเพิ่ม (หักแล้ว) ','Paws VIP extension discount already applied ')+baht.format(data.reward_change.added_discount_cents/100)));
        if(data.late_delta_cents<0)preview.append(node('p',tx('นำค่ารับกลับช้าเดิมมาหักจากส่วนต่างแล้ว','The previous late fee has been offset against the increase.')));
        if(data.warnings.length)preview.append(node('p',messages.capacity_review_required));
        if(data.schedule_only){amount.value='0';amount.disabled=true;}else amount.disabled=false;
        if(!data.schedule_only&&!amount.dataset.edited)amount.value=(data.due_cents/100).toFixed(2);
        warningLabel.hidden=!data.warnings.includes('holiday');save.disabled=data.warnings.some(w=>w!=='holiday')||(data.warnings.includes('holiday')&&!warningReviewed.checked);
      }catch{if(seq===serial)preview.replaceChildren(node('p',tx('เชื่อมต่อไม่สำเร็จ กรุณาลองอีกครั้ง','Connection failed. Try again.')));}}
    warningReviewed.onchange=()=>{if(quote)save.disabled=quote.warnings.some(w=>w!=='holiday')||(quote.warnings.includes('holiday')&&!warningReviewed.checked);};
    for(const field of [date,time])field.onchange=()=>{warningReviewed.checked=false;if(!attempt)calculate();};amount.oninput=()=>{amount.dataset.edited='1';};
    form.onsubmit=async event=>{event.preventDefault();if(save.disabled||!quote)return;
      const cents=Math.round(Number(amount.value)*100);if(!Number.isSafeInteger(cents)||cents<0||cents>quote.due_cents){status.textContent=messages.payment_exceeds;return;}
      if(!attempt){if(!confirm(tx('ยืนยันวันรับกลับใหม่และยอดค่าใช้จ่ายข้างต้น?','Confirm the new pickup time and charges shown?')))return;
        attempt={checkout:date.value,checkoutTime:time.value,reason:reason.value,warningReviewed:warningReviewed.checked,quoteHash:quote.quote_hash,key,payment:cents?{amountCents:cents,paymentDate:day.value,receivedTime:clock.value}:null};}
      for(const field of fields.querySelectorAll('input,textarea'))field.disabled=true;save.disabled=true;back.disabled=true;
      try{const response=await fetch('/api/stays/'+stay.id+'/extension',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(attempt)}),result=await response.json();
        if(result.status!=='saved'){status.textContent=messages[result.status]||tx('บันทึกไม่สำเร็จ กรุณาตรวจข้อมูลล่าสุด','Unable to save. Review the latest record.');
          if(response.status<500){attempt=null;back.disabled=false;for(const field of fields.querySelectorAll('input,textarea'))field.disabled=false;await calculate();}return;}
        await Promise.all([showStay(stay.id),load(true)]);document.getElementById('booking-status').textContent=tx('บันทึกต่อวันเข้าพักและยอดรับชำระแล้ว','Stay extension and payment saved.');
      }catch{status.textContent=tx('ยังยืนยันผลไม่ได้ กดยืนยันซ้ำเพื่อตรวจรายการเดิม','Result not confirmed. Retry to check the same request.');}
      finally{if(form.isConnected)save.disabled=attempt?false:!quote||quote.warnings.some(w=>w!=='holiday')||(quote.warnings.includes('holiday')&&!warningReviewed.checked);}};
    calculate();
  }

  async function showStay(id,focusCheckout=false) {
    bookingDialog.classList.remove("care-workspace","record-workspace");
    bookingDialog.classList.toggle("checkin-workspace",false);
    bookingDialog.classList.add("record-workspace");
    bookingRequest?.abort();
    const controller = bookingRequest = new AbortController();
    if (!bookingDialog.open) bookingDialog.showModal();
    bookingContent.replaceChildren(node("p","กำลังโหลด…"));
    document.getElementById("booking-status").textContent = "";
    try {
      const response = await fetch("/api/stays/" + id,{signal:controller.signal});
      if (!response.ok) throw Error();
      const stay = await response.json();
      if (controller.signal.aborted) return;
      const [service,unit] = services[stay.service_type] || [stay.service_type,"วัน"];
      const money = (cents) => baht.format(cents / 100);
      bookingContent.replaceChildren(recordHeading("สรุปการเข้าพัก",stay.customer,statuses[stay.status],stay.status),
        recordFacts(stay,service,unit),
        recordAmounts([["ยอดสุทธิ",stay.total_cents],["รับชำระแล้ว",stay.paid_cents ?? stay.payments.reduce((sum,payment)=>sum+payment.amount_cents,0)],
          ["ยอดคงเหลือ",stay.status === "cancelled" ? null : Math.max(0,stay.due_cents)]]));
      const lineEnglish=document.documentElement.lang==='en';
      bookingContent.append(linePreview(node,stayLineText(stay,lineEnglish),lineEnglish));
      if(stay.can_add_extra)bookingContent.append(bookingExtraPanel({node,record:stay,money,stayOnly:true,en:document.documentElement.lang==='en',
        reload:async message=>{toast(message);if(!controller.signal.aborted)await Promise.all([showStay(id),load(true)]);}}));
      if(stay.status==='checked_in'){const advance=Object.assign(node('button',document.documentElement.lang==='en'?'Use customer deposit':'ใช้เงินรับล่วงหน้าของลูกค้า'),{type:'button'});advance.dataset.customerAdvance=String(stay.customer_id);advance.dataset.advanceTarget='stay';advance.dataset.advanceId=String(id);bookingContent.append(advance);}
      if(stay.pricing)bookingContent.append(pricingBreakdown(stay));if(stay.extra_charges?.some(x=>!x.voided_at))bookingContent.append(bookingExtraPanel({node,record:stay,money,hideAdd:true,reload:async message=>{toast(message);if(!controller.signal.aborted)await Promise.all([showStay(id),load(true)]);},en:document.documentElement.lang==='en'}));
      const reconciled=stay.pricing?.stay_pass?.checkout_reconciliation;
      if(reconciled){
        const section=Object.assign(node('section'),{className:'staff-pass-checkout'});
        section.append(node('h4',translateLabel('สรุปสิทธิ์ ณ เช็กเอาต์')));
        const entries=[['โควตาก่อนปรับ',reconciled.remaining_before_units],['คืนโควตาครั้งนี้',reconciled.restored_units],['ใช้โควตาเพิ่มครั้งนี้',reconciled.extra_covered_units],['คงเหลือหลังปรับ',reconciled.remaining_after_units],['กันไว้รายการอื่น',reconciled.reserved_units],['จองเพิ่มได้ ณ เช็กเอาต์',reconciled.available_after_units]];
        const metrics=Object.assign(node('dl'),{className:'sp-read-metrics'});
        for(const [label,value] of entries)if(Number.isSafeInteger(value))metrics.append(node('dt',translateLabel(label)),node('dd',(value/4).toLocaleString(document.documentElement.lang==='en'?'en-GB':'th-TH')+' '+translateLabel('วัน')));
        section.append(metrics);
        if(reconciled.refund_review_cents)section.append(node('p',translateLabel('เงินรับเกิน ณ เช็กเอาต์ที่ต้องตรวจคืน: ')+money(reconciled.refund_review_cents)),node('p',translateLabel('ยังไม่ได้คืนเงินอัตโนมัติ กรุณาตรวจรายการคืนเงินแยกต่างหาก')));
        if(checkoutView)section.append(Object.assign(node('a',translateLabel('เปิด Stay Pass เพื่อสร้างภาพอัปเดตสิทธิ์')),{href:'/stay-pass?lang='+document.documentElement.lang}));
        bookingContent.append(section);
      }
      if(stay.pricing?.stay_pass && stay.status==='checked_in'){
        if(checkoutView){
          const review=node('section');review.className='staff-pass-checkout';
          review.setAttribute('aria-label',document.documentElement.lang==='en'?'Stay Pass checkout':'ตรวจยอดเช็กเอาต์ Stay Pass');
          bookingContent.append(review);
          checkoutView({root:review,node,money,en:document.documentElement.lang==='en',stayId:stay.id,writes:passCheckoutWrites,
            api:async(path,input)=>{const response=await fetch('/api/stay-pass'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});const data=await response.json();if(!response.ok)throw Object.assign(Error(data.error||data.status||'Unable to load checkout'),{code:data.error||data.status,httpStatus:response.status});return data;},
            onChanged:async()=>{toast("เช็กเอาต์สำเร็จ");await Promise.all([load(true),showStay(stay.id)]);document.getElementById('booking-status').textContent=translateLabel('เช็กเอาต์แล้ว');}});
          if(focusCheckout){review.scrollIntoView({block:'start',behavior:'smooth'});review.querySelector('input')?.focus({preventScroll:true});}
        }else bookingContent.append(node('p',document.documentElement.lang==='en'?'Stay Pass checkout is available to an administrator in the test environment.':'ตรวจยอดเช็กเอาต์ Stay Pass ได้โดยแอดมินในระบบทดสอบครับ'));
      }
      if(stay.pricing?.extensions?.length){const history=Object.assign(node('details'),{className:'extension-history'});history.append(node('summary',document.documentElement.lang==='en'?'Stay extension history':'ประวัติการต่อวันพัก'));
        for(const entry of stay.pricing.extensions)history.append(node('p',displayDate(entry.before.checkout)+' '+entry.before.time+' → '+displayDate(entry.after.checkout)+' '+entry.after.time+' · '+baht.format(entry.added_cents/100)));
        bookingContent.append(history);}

      if(stay.pricing?.adjustments?.length){const history=Object.assign(node('details'),{className:'extension-history'});history.append(node('summary',document.documentElement.lang==='en'?'Earlier pickup adjustment history':'ประวัติปรับรับกลับก่อนกำหนด'));for(const entry of stay.pricing.adjustments){history.append(node('p',displayDate(entry.before.checkout)+' '+entry.before.time+' → '+displayDate(entry.after.checkout)+' '+entry.after.time),node('p',(document.documentElement.lang==='en'?'Credits returned: ':'คืนโควตา: ')+(entry.restored_units/4)+' '+translateLabel('วัน')),node('p',entry.reason));if(entry.refund_review_cents)history.append(node('p',(document.documentElement.lang==='en'?'Overpayment for separate refund review: ':'เงินรับเกินที่ต้องตรวจคืนแยก: ')+money(entry.refund_review_cents)));}bookingContent.append(history);}
      if(stay.intake?.scheduled_pickup){
        const lang=document.documentElement.lang;
        bookingContent.append(recordAmounts([[lang==='en'?'Current appointment total':'ยอดตามนัดล่าสุด',stay.current_total_cents]]));
        bookingContent.append(node('strong',(lang==='en'?'Current pickup appointment':'นัดรับกลับล่าสุด')+' · '+displayDate(stay.intake.scheduled_pickup.day)+' '+stay.intake.scheduled_pickup.time));
      }
      if (stay.coupon_code) bookingContent.append(node("p","คูปอง " + stay.coupon_code +
        " · ส่วนลด " + money(stay.coupon_discount_cents)));
      for (const [label,value] of [["เช็กอินจริง",stay.actual_checkin_at],["เช็กเอาต์จริง",stay.actual_checkout_at]]) {
        if (!value) continue;
        const moment = new Date(value);
        if (!Number.isFinite(moment.valueOf())) continue;
        const display = value.length === 10 ? bookingDate.format(moment)
          : bookingDate.format(new Date(parts.format(moment))) + " · " + bangkokTime.format(moment);
        bookingContent.append(Object.assign(node("p",label + " " + display),{className:"record-actual-time"}));
      }
      bookingContent.append(node("h4","สุนัขที่เข้าพัก"),recordDogs(stay,unit,true));
      if(stay.note)bookingContent.append(node("p",stay.note));
      const intake = showIntake(stay.intake);
      if (intake) bookingContent.append(intake);
      if(!stay.cancelled_at&&['checked_in','completed'].includes(stay.status)){
        const exam=checkInDetails(stay.intake||{},'exam'),lang=document.documentElement.lang;
        exam.panel.classList.add('lp-exam');
        exam.panel.querySelector('summary').textContent=lang==='en'?'Physical examination · Record or edit':'ตรวจร่างกาย · บันทึกหรือแก้ไข';
        const save=Object.assign(node('button',lang==='en'?'Save examination':'บันทึกผลตรวจ'),{type:'button'});
        const result=node('p');result.setAttribute('role','status');
        save.onclick=async()=>{
          if(save.disabled)return;
          save.disabled=true;
          try{
            const res=await fetch('/api/stays/'+stay.id,{method:'PUT',headers:{'Content-Type':'application/json'},
              body:JSON.stringify({action:'save_exam',revision:stay.cloud_revision,exam:exam.values()})});
            if(!res.ok||(await res.json()).status!=='saved')throw Error();
            if(!controller.signal.aborted){toast(lang==='en'?'Examination saved':'บันทึกผลตรวจแล้ว');await showStay(stay.id);}
          }catch{result.textContent=lang==='en'?'Unable to save. Reopen the stay and check the latest details.':'บันทึกไม่ได้ กรุณาเปิดข้อมูลการเข้าพักใหม่เพื่อตรวจสอบข้อมูลล่าสุด';}
          finally{save.disabled=false;}
        };
        exam.panel.append(save,result);bookingContent.append(exam.panel);
      }
      bookingContent.append(stayPaymentDetails(stay,money,controller));
      if(stay.pricing?.extension_credits?.length){
        const lang=document.documentElement.lang;
        for(const entry of stay.pricing.extension_credits)bookingContent.append(node('p',
          (lang==='en'?'Extension covered by pass · ':'ใช้พาสแทนค่าพักส่วนต่อ · ')+entry.extra_credit_units/4+(lang==='en'?' days · ':' วัน · ')+money(entry.covered_cents)));
      }
      if(stay.status==='checked_in'&&!stay.cancelled_at&&stay.pricing?.stay_pass&&stay.due_cents>0&&
         stay.pricing.extensions?.some(entry=>entry.added_cents>0)&&passExtensionWrites&&extensionView){
        const lang=document.documentElement.lang;
        const apply=Object.assign(node('button',lang==='en'?'Apply pass to balance':'ใช้พาสกับยอดค้าง'),{type:'button'});
        apply.onclick=()=>openPassExtension(true);
        bookingContent.append(apply);
      }
      if (canReceiveStayPayment(stay)) {
        const payment = stayPaymentForm(stay,async () => {
          await Promise.all([
            ["current","outstanding","history"].includes(selected) && load(true),
            payment.isConnected && bookingDialog.open && showStay(stay.id)
          ]);
        });
        bookingContent.append(payment);
      }
      if(stay.timeline_views.length||stay.family_view_count>0){
        bookingContent.append(node("h4","จำนวนครั้งที่เปิดไทม์ไลน์"));
        if(stay.family_view_count!=null)bookingContent.append(timelineViewLine('ยอดเปิดไทม์ไลน์ครอบครัว',stay.family_view_count));
        for(const link of stay.timeline_views)bookingContent.append(timelineViewLine(link.dog_name,link.view_count));
      }
      if(!qr.hidden){
        const paymentQr=Object.assign(node("details"),{className:"record-qr",open:true});
        const image=Object.assign(node("img"),{src:qr.href,alt:"QR สำหรับชำระเงิน",loading:"lazy"});
        paymentQr.append(node("summary","QR สำหรับชำระเงิน"),image);bookingContent.append(paymentQr);
      }
      bookingContent.append(documentActions("stay",stay.id,controller));
      const edit=Object.assign(node('button','แก้ไขการเข้าพัก'),{type:'button'});
      edit.disabled=stay.status!=='checked_in' || !!stay.cancelled_at || Boolean(stay.pricing?.stay_pass);
      if(stay.pricing?.stay_pass)edit.title=document.documentElement.lang==='en'?'Review the Stay Pass allocation before changing dates or prices.':'กรุณาตรวจรายการใช้สิทธิ์ Stay Pass ก่อนแก้ไขวันและราคา';
      edit.onclick=()=>bookingEditor(stay,false,null,true);
      const extend=Object.assign(node('button',document.documentElement.lang==='en'?'Extend stay':'ต่อวันเข้าพัก'),{type:'button'});
      extend.disabled=!!stay.pricing?.stay_pass&&!passExtensionWrites||stay.status!=='checked_in'||!!stay.cancelled_at;
      extend.onclick=()=>{
        if(!stay.pricing?.stay_pass){stayExtensionEditor(stay);return;}
        openPassExtension();
      };
      function openPassExtension(applyToBalance=false){if(!extensionView||!passExtensionWrites)return;
        extensionView({root:bookingContent,node,stay,applyToBalance,onEarlier:shorteningView&&stay.service_type==="overnight"?openEarlierPickup:null,money,en:document.documentElement.lang==='en',writes:passExtensionWrites,onBack:()=>showStay(stay.id),
          api:async(path,input)=>{const response=await fetch('/api/stay-pass'+path,{method:input?'POST':'GET',headers:{'Content-Type':'application/json'},...(input?{body:JSON.stringify(input)}:{})});const data=await response.json();if(!response.ok)throw Object.assign(Error(data.error||data.status||'Unable to extend stay'),{code:data.error||data.status,httpStatus:response.status});return data;},
          onSaved:async saved=>{
            const lang=document.documentElement.lang;
            const message=(applyToBalance?(lang==='en'?'Pass applied':'ใช้พาสกับยอดค้างแล้ว'):(lang==='en'?'Stay extended':'เลื่อนวันรับกลับแล้ว'))+
              (saved.due_cents>0?(lang==='en'?' · Outstanding ':' · ค้างชำระ ')+money(saved.due_cents):'');
            toast(message);
            await Promise.all([showStay(stay.id),load(true)]);
            document.getElementById('booking-status').textContent=message;
          }});
      };
      const changes=Object.assign(node('div'),{className:'record-actions'});changes.append(extend,edit);if(!stay.pricing?.stay_pass&&stay.service_type==='overnight'&&passExtensionWrites){const passExtend=Object.assign(node('button',document.documentElement.lang==='en'?'Extend with Stay Pass':'ต่อวันพัก · ใช้ Stay Pass'),{type:'button',disabled:stay.status!=='checked_in'||!!stay.cancelled_at});passExtend.onclick=()=>openPassExtension();changes.append(passExtend);}
      function openEarlierPickup(initial){
        shorteningView({initial,root:bookingContent,node,stay,money,en:document.documentElement.lang==='en',writes:passExtensionWrites,onBack:()=>showStay(stay.id),api:async(path,input)=>{const response=await fetch('/api/stay-pass'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});const result=await response.json();if(!response.ok)throw Object.assign(Error(result.error||result.status||'Unable to adjust pickup'),{code:result.error||result.status,httpStatus:response.status});return result;},onSaved:async()=>{await Promise.all([showStay(stay.id),load(true)]);document.getElementById('booking-status').textContent=document.documentElement.lang==='en'?'Pickup updated. Stay remains checked in.':'ปรับกำหนดรับกลับแล้ว น้องยังเข้าพักอยู่';}});
      }
      if(stay.pricing?.stay_pass&&stay.service_type==='overnight'&&shorteningView){const earlier=Object.assign(node('button',document.documentElement.lang==='en'?'Earlier pickup':'รับกลับก่อนกำหนด'),{type:'button',disabled:!passExtensionWrites||stay.status!=='checked_in'||!!stay.cancelled_at});earlier.onclick=()=>openEarlierPickup();changes.append(earlier);}
      bookingContent.insertBefore(changes,bookingContent.children[3]||null);
      const reopen=Object.assign(node('button','เช็กอินอีกครั้ง'),{type:'button'});
      reopen.disabled=stay.status!=='completed' || !!stay.cancelled_at;
      reopen.onclick=()=>{
        const form=node('form');form.className='payment-correction';
        form.append(node('h3','ยกเลิกเช็กเอาต์ · ยืนยันด้วยรหัสผ่านแอดมิน'));
        const username=Object.assign(node('input'),{required:true,maxLength:32,autocomplete:'username'});
        const password=Object.assign(node('input'),{type:'password',required:true,maxLength:128,autocomplete:'current-password'});
        for(const [label,input] of [['ชื่อผู้ใช้แอดมิน',username],['รหัสผ่านแอดมิน',password]]){
          const caption=node('label',label);caption.append(input);form.append(caption);
        }
        const save=node('button','ยืนยันเช็กอินอีกครั้ง');
        const cancel=Object.assign(node('button','กลับไปหน้าสรุป'),{type:'button'});cancel.onclick=()=>showStay(stay.id);
        const status=node('p');status.setAttribute('role','status');form.append(save,cancel,status);
        form.onsubmit=async event=>{event.preventDefault();if(save.disabled)return;save.disabled=true;
          try{const response=await fetch('/api/stays/'+stay.id+'/recheck-in',{method:'POST',
            headers:{'Content-Type':'application/json'},body:JSON.stringify({username:username.value,password:password.value})});
            password.value='';
            if(!response.ok){status.textContent=response.status===429?'ลองหลายครั้ง กรุณารอ 1 นาที':
              response.status===401?'ชื่อผู้ใช้หรือรหัสผ่านแอดมินไม่ถูกต้อง':'ข้อมูลเปลี่ยนแล้ว กรุณาเปิดสรุปล่าสุด';return;}
            await Promise.all([showStay(stay.id),load(true)]);
          }catch{status.textContent='ยังยืนยันผลไม่ได้ กรุณาเปิดสรุปการเข้าพักล่าสุด';}finally{save.disabled=false;}};
        bookingContent.replaceChildren(form);username.focus();
      };
      if(stay.status==='completed')bookingContent.append(reopen);
      if (stay.consent) {
        bookingContent.append(node("h4","ลายเซ็นลูกค้า"),node("p",stay.consent.customer_name));
        const canvas = signatureCanvas();
        try { paintSignature(canvas,JSON.parse(stay.consent.signature)); bookingContent.append(canvas); } catch {}
      }
    } catch {
      if (!controller.signal.aborted) bookingContent.replaceChildren(node("p","โหลดสรุปการเข้าพักไม่ได้"));
    }
  }

  document.addEventListener('customer-advance-saved',event=>{const c=event.detail.context;if(c&&bookingDialog.open)void(c.kind==='booking'?showBooking(c.id,'payment'):showStay(c.id));});
  async function pickupRefundButton(host,booking,signal){
    const lang=document.documentElement.lang;
    const title=lang==='en'?'Record refund':'บันทึกคืนเงิน';
    const path='/api/stays/'+booking.stay_id+'/pickup-estimate?booking='+booking.id;
    async function quote(){
      const response=await fetch(path,{cache:'no-store',signal});
      if(!response.ok)throw Error();
      return response.json();
    }
    try{
      const initial=await quote();if(signal.aborted||initial.status!=='ready'||initial.difference<=0)return;
      const open=node('button',title);open.type='button';host.append(open);
      open.onclick=async()=>{
        open.disabled=true;
        const back=node('button',lang==='en'?'Back to booking':'กลับไปที่การจอง');back.type='button';back.onclick=()=>showBooking(booking.id);
        try{
          const q=await quote();if(signal.aborted)return;
          if(q.status!=='ready'||q.difference<=0){await showBooking(booking.id);return;}
          const form=node('form'),amount=node('input'),method=node('select');
          Object.assign(amount,{type:'number',min:'0.01',step:'0.01',max:String(q.difference/100),value:(q.difference/100).toFixed(2),required:true});
          method.append(new Option(lang==='en'?'Cash':'เงินสด','cash'),new Option(lang==='en'?'Transfer':'โอนเงิน','transfer'));
          const field=(name,input)=>{const label=node('label',name);label.append(input);form.append(label);};
          form.append(node('h3',title),node('p',[booking.booking_number,booking.customer,...booking.dogs.map(d=>d.name)].join(' · ')),
            recordAmounts([[lang==='en'?'Original agreement':'ราคาตามข้อตกลงเดิม',q.agreed],[lang==='en'?'Current appointment total':'ยอดตามนัดล่าสุด',q.estimate],
              [lang==='en'?'Net received':'เงินที่รับสุทธิ',q.net],[lang==='en'?'Refunded to date':'คืนแล้ว',q.refunded],[lang==='en'?'Available to record':'ยอดที่บันทึกคืนได้',q.difference]]));
          field(lang==='en'?'Amount actually refunded (THB)':'จำนวนเงินที่คืนจริง (บาท)',amount);
          field(lang==='en'?'Refund method':'วิธีคืนเงิน',method);
          const save=node('button',lang==='en'?'Confirm refund record':'ยืนยันบันทึกคืนเงิน'),status=node('p');
          save.type='submit';status.setAttribute('role','status');
          form.append(node('p',lang==='en'?'Record money already returned to this customer. The app does not transfer money.':'บันทึกเฉพาะเงินที่คืนให้ลูกค้าแล้ว ระบบไม่โอนเงิน'),save,back,status);
          bookingContent.replaceChildren(form);
          const key=crypto.randomUUID().replaceAll('-','');
          form.onsubmit=async e=>{
            e.preventDefault();if(save.disabled)return;
            if(!confirm(lang==='en'?'Confirm this amount has already been returned to this customer?':'ยืนยันว่าคืนเงินจำนวนนี้ให้ลูกค้ารายนี้แล้วหรือไม่'))return;
            save.disabled=amount.disabled=method.disabled=true;
            try{
              const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,token:q.token,amount:Math.round(Number(amount.value)*100),method:method.value,confirmed:true})});
              if(!r.ok)throw Error();await showBooking(booking.id);
            }catch{status.textContent=lang==='en'?'Reopen the booking and review the latest refund history.':'เปิดการจองอีกครั้งเพื่อตรวจประวัติคืนเงินล่าสุด';}
          };
        }catch{if(!signal.aborted)open.disabled=false;}
      };
    }catch{/* An unavailable quote cannot authorize a refund. */}
  }

  async function showBooking(id,selectedTab=null) {
    bookingDialog.classList.remove("care-workspace","checkin-workspace");
    bookingDialog.classList.add("record-workspace");
    document.getElementById("booking-status").textContent = "";
    bookingContent.replaceChildren(node("p", "กำลังโหลด…"));
    if (!bookingDialog.open) bookingDialog.showModal();
    bookingRequest?.abort();
    const controller = bookingRequest = new AbortController();
    try {
      const response = await fetch("/api/bookings/" + id, {signal:controller.signal});
      if (!response.ok) throw Error();
      const data = await response.json();
      if (controller.signal.aborted) return;
      const [service, unit] = services[data.service_type] || [data.service_type, "วัน"];
      const state = data.stay_id ? "เช็กอินแล้ว" : data.status === "cancelled" ? "ยกเลิกแล้ว" : "รอเช็กอิน";
      const money = (cents) => baht.format(cents / 100);
      bookingContent.replaceChildren(recordHeading("รายละเอียดการจอง",data.customer,state,data.stay_id ? "checked_in" : data.status),
        recordFacts(data,service,unit),recordAmounts([["ยอดรวม",data.total_cents],["รับชำระแล้ว",data.paid_cents],["ยอดคงเหลือ",data.balance_cents]]));
      const lineEnglish=document.documentElement.lang==='en';
      bookingContent.append(linePreview(node,stayLineText(data,lineEnglish,true),lineEnglish,true));
      if(data.contact)bookingContent.append(Object.assign(contactNode("p",data.contact),{className:"record-contact"}));
      if(data.pricing||data.stay_pass)bookingContent.append(pricingBreakdown(data));
      if (!data.stay_id && data.status === "pending") bookingContent.append(bookingActions(data));
      if (data.stay_id) {
        const stay = Object.assign(node("button","ดูสรุปการเข้าพัก",'list'),{type:"button"});
        stay.addEventListener("click",() => showStay(data.stay_id));
        bookingContent.append(stay);
        if(data.pickup_tracked){
          const slot=node('section');bookingContent.append(slot);
          const lang=document.documentElement.lang;
          slot.append(recordAmounts([[lang==='en'?'Current appointment total':'ยอดตามนัดล่าสุด',data.current_total_cents],[lang==='en'?'Refunded to date':'คืนแล้ว',data.pickup_refunded_cents]]));
          void pickupRefundButton(slot,data,controller.signal);
        }
      }

      if (data.note) bookingContent.append(node("p", data.note));
      bookingContent.append(node("h3", "สุนัขที่จอง"));
      bookingContent.append(recordDogs(data,unit,false), bookingExtraPanel({node,record:data,money,reload:async message=>{if(message)toast(message);if(!controller.signal.aborted)await Promise.all([showBooking(id,'payment'),...(message?[load(true)]:[])]);},en:document.documentElement.lang==='en'}), node("h3", "การชำระเงิน"));
      if(!data.stay_id&&data.status==='pending'){const advance=Object.assign(node('button',document.documentElement.lang==='en'?'Use customer deposit':'ใช้เงินรับล่วงหน้าของลูกค้า'),{type:'button'});advance.dataset.customerAdvance=String(data.customer_id);advance.dataset.advanceTarget='booking';advance.dataset.advanceId=String(id);bookingContent.append(advance);}
      if (!data.payments.length) bookingContent.append(node("p", "ยังไม่มีรายการชำระ"));
      for (const payment of data.payments) {
        const date = bookingDate.format(new Date(payment.occurred_on));
        const row = node("p", [date, payment.received_time, payment.payment_method==='advance'?(document.documentElement.lang==='en'?'Customer deposit applied':'ใช้เงินฝากลูกค้า'):(paymentLabels[payment.payment_type] || payment.payment_type),
          money(payment.amount_cents)].filter(Boolean).join(" · "));
        row.className="payment-entry";
        if (!data.stay_id && payment.payment_method!=="advance" && payment.payment_type === "deposit" && payment.payment_key && !data.refunds?.length) {
          row.append(depositDeleteButton(data.id, payment));
        }
        bookingContent.append(row);
        if (payment.payment_type === "deposit") bookingContent.append(documentActions("deposit",data.id,controller,payment.id));
      }
      if(data.refunds?.length){bookingContent.append(node('h4',document.documentElement.lang==='en'?'Refunds before check-in':'เงินคืนก่อนเช็กอิน'));for(const refund of data.refunds)bookingContent.append(node('p',displayDate(refund.date)+' · '+refund.received_time+' · '+money(Math.round(refund.amount*100))));}
      if (pendingDeposits.has(data.id) || (!data.stay_id && data.status === "pending" && data.balance_cents !== 0)) {
        bookingContent.append(depositForm(data));
      }
      bookingContent.append(documentActions("booking",data.id,controller));
      const nodes=[...bookingContent.children],dogs=bookingContent.querySelector('.record-dogs'),dogHeading=dogs?.previousElementSibling;
      if(dogs){const start=nodes.indexOf(dogs),head=nodes.indexOf(dogHeading),paymentNodes=nodes.slice(start+1),summaryNodes=nodes.slice(1,head);
        mountSectionTabs(bookingContent,[{id:'summary',icon:'list',label:document.documentElement.lang==='en'?'Summary':'สรุป',nodes:summaryNodes},{id:'dogs',icon:'current',label:document.documentElement.lang==='en'?'Dogs':'สุนัข',nodes:[dogHeading,dogs]},{id:'payment',icon:'pass',label:document.documentElement.lang==='en'?'Payment & docs':'เงินและเอกสาร',nodes:paymentNodes}],{label:translateLabel('รายละเอียดการจอง'),selected:selectedTab});}

    } catch {
      if (!controller.signal.aborted) bookingContent.replaceChildren(node("p", "โหลดข้อมูลการจองไม่ได้ กรุณาลองใหม่"));
    }
  }

  function bookingForecastView(summary) {
    const view=Object.assign(node("section"),{className:"card booking-forecast"});
    view.setAttribute("aria-label","รายได้คาดการณ์จากการจอง");
    if(!summary)return view;
    view.append(node("h2","รายได้คาดการณ์จากการจอง"),node("p","การจองที่รอเช็กอินทั้งหมด · "+summary.booking_count+" รายการ"),
      recordAmounts([["ยอดจองรวม",summary.total_cents],["รับมัดจำแล้ว",summary.deposit_cents],["ยอดรอรับชำระ",summary.balance_cents]]),
      node("small","ยอดประมาณการหลังส่วนลด ไม่รวมรายการที่เช็กอินหรือยกเลิกแล้ว"));
    if(summary.unpriced_count) view.append(node("p","ยังไม่กำหนดราคา · "+summary.unpriced_count+" รายการ (ยังไม่รวมในยอดประมาณการ)"));
    return view;
  }
  function compactCardHeader(record,state,label,reference) {
    const header=recordHeading(record.customer,"",label,state);
    const copy=header.firstElementChild;
    copy.append(Object.assign(node("small",reference || "#"+record.id),{className:"record-reference"}));
    const content=Object.assign(node("div"),{className:"reservation-identity"});
    content.append(cardDogPhotos(record),header);
    return content;
  }

  function bookingCard(booking) {
    const article = Object.assign(node("article"),{className:"card reservation-card"});
    article.append(compactCardHeader(booking,"pending","รอเช็กอิน",booking.booking_number),
      Object.assign(node("p",[booking.checkin,booking.checkout].map(day=>bookingDate.format(new Date(day))).join(" – ")),{className:"reservation-period"}));
    const days=booking.days_until;article.append(Object.assign(node('p',document.documentElement.lang==='en'?(days>0?'Check-in in '+days+' days':days===0?'Check-in today':'Check-in overdue by '+(-days)+' days'):(days>0?'อีก '+days+' วันจะเข้าพัก':days===0?'เข้าพักวันนี้':'เลยวันเข้าพัก '+(-days)+' วัน')),{className:'boarding-duration'}));
    if(booking.stay_pass_badge)article.append(Object.assign(node("p","★ Stay Pass · "+booking.stay_pass_badge),{className:"reservation-reference"}));
    article.append(recordAmounts([["ยอดรวม",booking.quote_pending ? null : booking.total_cents],
      ["รับมัดจำ",booking.deposit_cents],["ยอดคงเหลือ",booking.quote_pending ? null : Math.max(0,booking.total_cents-booking.deposit_cents)]],!showFinance));
    const details=Object.assign(node("button","ดูการจอง",'calendar'),{type:"button"});
    details.onclick=()=>showBooking(booking.id);
    const actions=Object.assign(node("div"),{className:"record-actions"});actions.append(details);article.append(actions);
    return article;
  }

  async function checkoutStay(id,button){
    const en=document.documentElement.lang==='en';
    await checkoutAction({id,button,en,openReview:()=>showStay(id,true),
      api:async(path,options)=>{const response=await fetch(path,options);if(!response.ok)throw Error('checkout_failed');return response.json();},
      confirm:()=>confirm(translateLabel('ยืนยันเช็กเอาต์สุนัขทุกตัวในรายการนี้หรือไม่?')),
      onSaved:async()=>{toast("เช็กเอาต์สำเร็จ");message.textContent='';await load(true);},
      onError:()=>{message.textContent=translateLabel('เช็กเอาต์ไม่สำเร็จ กรุณาตรวจสถานะแล้วลองใหม่');toast(message.textContent,true);}});
  }

  function stayDates(arrival,arrivalTime,pickup,pickupTime) {
    const lang=document.documentElement.lang;
    const period=Object.assign(node('div'),{className:'current-stay-dates'});
    const fmt=new Intl.DateTimeFormat(lang==='en'?'en-GB':'th-TH',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Bangkok'});
    function schedule(label,day,time){
      const block=node('div');
      block.append(node('small',label),node('strong',day?fmt.format(new Date(day)):'—'),
        node('span',time?String(time).slice(0,5):(lang==='en'?'Time not set':'ยังไม่ระบุเวลา')));
      return block;
    }
    period.append(schedule(lang==='en'?'Check-in':'เข้าพัก',arrival,arrivalTime),
      schedule(lang==='en'?'Pickup':'รับกลับ',pickup,pickupTime));
    return period;
  }

  function currentStayContent(article,stay,pets) {
    const lang=document.documentElement.lang;
    const arrival=stay.arrival_day || stay.checkin;
    // Compare calendar dates, including the latest scheduled pickup, in Bangkok.
    const daysFrom=day=>(Date.parse(stay.checkout)-Date.parse(day))/86400000;
    const left=daysFrom(parts.format(new Date()));
    const nights=daysFrom(arrival);
    const heading=Object.assign(node('div'),{className:'current-stay-heading'});
    const info=node('div');
    const meta=[stay.stay_number || '#'+stay.id];
    if(pets.length)meta.push(lang==='en'?pets.length+(pets.length===1?' dog':' dogs'):'สุนัข '+pets.length+' ตัว');
    if(nights>0)meta.push(lang==='en'?nights+(nights===1?' night':' nights'):nights+' คืน');
    if(nights===0)meta.push(lang==='en'?'Same day':'รับกลับวันเดียวกัน');
    info.append(node('h3',stay.customer),node('small',meta.join(' · ')));
    const badge=Object.assign(node('strong'),{className:'stay-countdown'});
    const days=Math.abs(left);
    const duration=lang==='en'?days+(days===1?' day':' days'):days+' วัน';
    if(left<0)badge.textContent=lang==='en'?'Overdue by '+duration:'เลยกำหนด '+duration;
    else if(left===0)badge.textContent=lang==='en'?'Pickup today':'กลับบ้านวันนี้';
    else badge.textContent=lang==='en'?duration+' left':'เหลือ '+duration;
    badge.dataset.urgency=left<0?'overdue':left===0?'today':left<=2?'soon':'later';
    heading.append(info,badge);
    const period=stayDates(arrival,stay.arrival_time,stay.checkout,stay.pickup_time);
    article.append(heading,period);
    if(!pets.length&&stay.dogs)article.append(node('strong',stay.dogs));
    for(const dog of pets){
      const row=Object.assign(node('div'),{className:'current-stay-pet'});
      const photo=cardPetPhoto(dog);
      photo.alt='';
      const profile=Object.assign(node('button'),{type:'button',className:'text-button'});
      const caption=node('span');
      caption.append(node('strong',dog.name),node('small',lang==='en'?'View timeline ›':'ดูไทม์ไลน์ ›'));
      profile.append(photo,caption);
      profile.onclick=()=>showCareTimeline(stay.id,dog);
      const record=Object.assign(node('button','บันทึกกิจกรรม','edit'),{type:'button'});
      record.setAttribute('aria-label',record.textContent+' · '+dog.name);
      record.onclick=()=>showCareTimeline(stay.id,dog,'record');
      row.append(profile,record);
      article.append(row);
    }
  }

  function card(stay) {
    const article = Object.assign(node("article"),{className:"card reservation-card"});
    const current=selected==="current"&&stay.status==="checked_in"&&stay.checkin&&stay.checkout;
    if(current){
      article.classList.add("current-stay-card");
      currentStayContent(article,stay,cardDogs(stay));
    }else article.append(compactCardHeader(stay,stay.status,statuses[stay.status] || stay.status,stay.stay_number));
    if (!current && stay.checkin && stay.checkout) {
      const date = (value) => bookingDate.format(new Date(value+"T00:00:00Z"));
      article.append(Object.assign(node("p",date(stay.checkin) + " – " + date(stay.checkout)),{className:"reservation-period"}));
    }
    if (stay.due_cents > 0) article.append(Object.assign(node("strong","ค้างชำระ " + baht.format(stay.due_cents/100)),
      {className:"stay-due"}));
    const summary = Object.assign(node("button","ดูสรุปการเข้าพัก",'list'),{type:"button"});
    summary.addEventListener("click",() => showStay(stay.id));
    const actions=Object.assign(node("div"),{className:"record-actions"});
    actions.append(summary);article.append(actions);
    if (stay.status === "checked_in") {
      if(!current)for(const dog of cardDogs(stay)){const record=Object.assign(node('button','บันทึกกิจกรรม · '+dog.name,'edit'),{type:'button'});record.onclick=()=>showCareTimeline(stay.id,dog,'record');actions.append(record);}
      const checkout = node("button", "เช็กเอาต์",'logout');
      checkout.type = "button";
      checkout.addEventListener("click",()=>checkoutStay(stay.id,checkout));
      checkout.className="secondary";
      actions.append(checkout);
    }
    if (canReceiveStayPayment(stay)) article.append(stayPaymentForm(stay,async result => {
      if (Number.isSafeInteger(result.due_cents) && (selected === "current" || (selected === "outstanding" && result.due_cents > 0))) {
        article.replaceWith(card({...stay,due_cents:result.due_cents}));
      } else {
        await load(true);
      }
    }));
    return article;
  }

  const pendingStayPayments = new Map();
  function canReceiveStayPayment(stay) {
    return stay.status !== "cancelled" && !stay.cancelled_at && (stay.due_cents > 0 || pendingStayPayments.has(stay.id));
  }

  function stayPaymentForm(stay, onSaved) {
    const form = Object.assign(node("form"),{className:"record-payment-form"});
    form.append(node("h4","รับชำระยอดคงเหลือ"));
    const pending = pendingStayPayments.get(stay.id);
    const now = new Date();
    const today = parts.format(now);
    const amount = Object.assign(node("input"), {type:"number",step:"0.01",min:"0.01",required:true,
      value:((pending?.amountCents ?? stay.due_cents)/100).toFixed(2)});
    if (!pending) amount.max = (stay.due_cents/100).toFixed(2);
    const date = Object.assign(node("input"),{type:"date",value:pending?.paymentDate || today,max:today,required:true});
    const time = Object.assign(node("input"),{type:"time",value:pending?.receivedTime || bangkokTime.format(now),required:true});
    for (const [label,input] of [["ยอดรับชำระ (บาท)",amount],["วันที่รับชำระ",date],["เวลารับชำระ",time]]) {
      const wrapper = node("label",label);
      wrapper.append(input);
      form.append(wrapper);
    }
    const status = node("p",pending ? "ส่งรายการเดิมอีกครั้งเพื่อยืนยันผล" : "");
    status.setAttribute("role","status");
    const button = node("button","บันทึกรับชำระ");
    form.append(button,status);
    form.addEventListener("submit",async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      const submitted = {amountCents:Math.round(Number(amount.value)*100),paymentDate:date.value,receivedTime:time.value};
      const stored = pendingStayPayments.get(stay.id);
      if (stored && Object.keys(submitted).some((field) => submitted[field] !== stored[field])) {
        status.textContent = "กรุณาส่งยอด วันที่ และเวลาเดิมเพื่อยืนยันผลครั้งก่อน";
        return;
      }
      const attempt = stored || {...submitted,key:key()};
      pendingStayPayments.set(stay.id,attempt);
      button.disabled = true;
      button.textContent = "กำลังบันทึก…";
      let confirmed = false;
      try {
        const response = await fetch("/api/stays/" + stay.id + "/payments",{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(attempt),
        });
        const data = await response.json();
        if (response.ok) {
          confirmed = true;
          button.textContent = "บันทึกรับชำระแล้ว";
          toast("บันทึกรับชำระแล้ว");
          pendingStayPayments.delete(stay.id);
          if (form.isConnected) await onSaved(data);
        } else {
          if (response.status < 500) pendingStayPayments.delete(stay.id);
          status.textContent = errors[data.status] || "บันทึกไม่ได้ กรุณาตรวจสอบและลองใหม่";
        }
      } catch {
        status.textContent = confirmed ? "รับชำระแล้ว กรุณาโหลดหน้าใหม่เพื่อดูยอดล่าสุด" : "ยังยืนยันผลไม่ได้ กรุณาลองส่งรายการเดิมอีกครั้ง";
      } finally {
        if (!confirmed) {
          button.disabled = false;
          button.textContent = "บันทึกรับชำระ";
        }
      }
    });
    return form;
  }

  const couponAdmin = couponScreen({node,key,baht,results,message,thaiDate:bookingDate,
    reload:() => { message.textContent = ""; return load(true); },isActive:() => selected === "coupons"});
  const accounts = accountScreen({node,resizedPhoto});
  const requestedAccount=new URLSearchParams(location.search).get('account');if(requestedAccount==='profile')accounts.profile().catch(()=>{});if(requestedAccount==='users'&&document.querySelector('.nav-settings-icon'))accounts.directory().catch(()=>{});
  const backups=backupScreen({node,results,message,storedArchive,back:()=>setMode('settings')});
  const settingsAdmin = settingsScreen({node,results,message,themeLabels,thaiDate:bookingDate,openUsers:accounts.directory,
    reload:() => load(true),isActive:() => selected === "settings",openLedger:() => setMode("ledger"),
    applyTheme,openCoupons:() => setMode("coupons"),openReports:() => setMode("reports"),openBackup:()=>setMode('backup')});
  const ledger = ledgerScreen({translateLabel,node,results,message,reload:() => load(true),isActive:() => selected === "ledger",
    today:() => parts.format(new Date()),dateLabel:(day) => bookingDate.format(new Date(day)),key,baht,
    openStay:showStay,openBooking:showBooking,labels:ledgerKinds,categories:ledgerCategories});
  const reports = reportScreen({translateLabel,node,results,message,today:() => parts.format(new Date()),
    reload:() => load(true),isActive:() => selected === "reports",canExport,back:() => setMode("settings"),
    openRecord:({type,id}) => ({stay:showStay,booking:showBooking,customer:showCustomer,transaction:ledger.open})[type](id)});
  async function receiveDashboardPayment(id,panel){
    panel.replaceChildren(node("p","กำลังโหลด…"));
    try{
      const response=await fetch("/api/stays/"+id,{cache:"no-store"});
      if(!response.ok)throw Error();
      const stay=await response.json();
      if(!panel.isConnected)return;
      if(stay.id!==id)throw Error();
      if(!canReceiveStayPayment(stay)){
        toast("ไม่มีรายการค้างชำระแล้ว");
        await load();
        return;
      }
      const form=stayPaymentForm(stay,async()=>{
        const group=panel.closest(".stay-due-group").dataset.balance;
        await load();
        const remaining=results.querySelector('details[data-balance="'+group+'"]');
        if(remaining)remaining.open=true;
      });
      panel.replaceChildren(node("b",stay.customer),node("p","ยอดคงเหลือ "+baht.format(stay.due_cents/100)),form);
    }catch{
      panel.replaceChildren(node("p","โหลดข้อมูลการเข้าพักไม่ได้ กรุณาลองใหม่"));
    }
  }
  const dashboard = dashboardScreen({receivePayment:receiveDashboardPayment,contactNode,stayDates,mountSectionTabs,translateLabel,node,results,baht,today:() => parts.format(new Date()),
    dateLabel:(day,weekday) => displayDate(day,weekday),
    monthLabel:(month) => calendarMonth.format(new Date(month+"-01T00:00:00Z")),
    openStay:showStay,openCustomer:showCustomer,openTimeline:showCareTimeline,discussionView:careDiscussion,markDiscussionRead,viewBooking:showBooking,setMode,activityIcon:careIcon,onCareChange:()=>load(true),onRendered:()=>desk.dashboard(results),
    checkInBooking:async (id) => {
      try {
        const response = await fetch("/api/bookings/"+id);
        if (!response.ok) throw Error();
        const booking = await response.json();
        if (booking.balance_cents === null) { await showBooking(id); return; }
        bookingRequest?.abort();
        bookingRequest = new AbortController();
        beginBookedCheckIn(booking);
      } catch { message.textContent = "โหลดข้อมูลการจองไม่ได้ กรุณาลองใหม่"; }
    },
    checkout:checkoutStay,

  });
  const screenTitles = {dashboard:["ภาพรวมธุรกิจ","รายรับ รายจ่าย และการเข้าพักของ Little Paws"],
    requests:['การจองที่รอยืนยัน','ตรวจข้อมูลที่ลูกค้าส่งก่อนยืนยัน'],
    current:["ฝากเลี้ยง","บันทึกการเข้าพักและดูแลน้องหมา"],history:["ประวัติการเข้าพัก","ค้นหาการเข้าพักและตรวจยอดชำระ"],
    calendar:["การจอง","ปฏิทินการจองและข้อมูลรอเช็กอิน"],bookings:["การจอง","รายการจองทั้งหมดที่รอเช็กอิน"],
    customers:["ลูกค้า","ข้อมูลเจ้าของ น้องหมา และประวัติการเข้าพัก"],settings:["ตั้งค่าระบบ","ราคา วันหยุด ธีม และการตั้งค่าร้าน"],
    ledger:["รายรับ–รายจ่าย","รายการรับและจ่ายตามวันที่เงินจริง"],coupons:["คูปอง","สร้างและจัดการคูปองส่วนลด"],
    reports:["รายงาน","สรุปข้อมูลร้านและส่งออกรายงาน"],backup:['สำรองข้อมูล','ดาวน์โหลดข้อมูลและรูปสำหรับกู้คืน'],
    outstanding:["ยอดค้างชำระ","การเข้าพักที่รอรับชำระเพิ่มเติม"],finance:["ภาพรวมการเงิน","รายรับคงเหลือและรายจ่ายรายเดือน"]};
  function setMode(mode) {
    if(!showFinance && ["finance","settings"].includes(mode))return;
    if(document.body.dataset.staffCareOnly==='1')return;
    if (selected === mode) return;
    selected = mode;
    if (location.hash !== "#"+mode) history.pushState(null,"","#"+mode);
    couponAdmin.visible(selected === "coupons");
    ledger.visible(selected === "ledger");
    financeToolbar.hidden = !showFinance || !["finance","dashboard"].includes(selected);
    historyToolbar.hidden = selected !== "history";
    addBooking.hidden = selected !== "bookings" && selected !== "calendar";
    document.getElementById('copy-public-booking').hidden=!['calendar','bookings','requests'].includes(selected);
    calendarToolbar.hidden = selected !== "calendar";
    addCustomer.hidden = selected !== "customers";
    document.getElementById("direct-checkin").hidden = selected !== "current";
    bookingSearch.hidden = selected !== "bookings" && selected !== "customers";
    document.getElementById("customer-filters").hidden=selected!=="customers";
    searchLabel.textContent = selected === "customers" ? "ชื่อลูกค้าหรือชื่อสุนัข" : "เลขจอง ชื่อลูกค้า หรือชื่อสุนัข";
    bookingQuery.value = queries[selected] || "";
    const activeMode = ({requests:'calendar',backup:'settings',ledger:"settings",coupons:"settings",reports:"settings",bookings:"calendar",outstanding:"current",finance:"dashboard"})[mode] || mode;
    desk.setActive(activeMode);
    for (const option of modes) {
      option.setAttribute("aria-pressed",String(option.dataset.mode === mode));
      if (option.matches(".primary-nav a")) {
        if (option.dataset.mode === activeMode) option.setAttribute("aria-current","page");
        else option.removeAttribute("aria-current");
      }
    }
    const [title,subtitle] = screenTitles[mode];
    document.getElementById("screen-title").textContent = title;
    document.getElementById("screen-subtitle").textContent = subtitle;
    document.getElementById("stay-actions").hidden = !["current","history","outstanding"].includes(mode);
    document.getElementById("booking-tabs").hidden = !["calendar","bookings","requests"].includes(mode);
    document.title = title+" · Little Paws Homestay Phuket";
    message.textContent = "";
    load(true);
  }
  for (const mode of modes) mode.addEventListener("click",(event) => {event.preventDefault();setMode(mode.dataset.mode);mode.closest(".account-menu")?.removeAttribute("open");});
  document.getElementById("ledger-back").onclick = () => setMode("settings");
  const openStaffLedger = document.getElementById("open-staff-ledger");
  if (openStaffLedger) openStaffLedger.onclick = () => setMode("ledger");
  bookingDialog.addEventListener("close", () => {
    if(suspendedCloses){suspendedCloses--;return;}
    bookingRequest?.abort();
    if (["dashboard","reports"].includes(selected)) load(true);
  });
  customerDialog.addEventListener("close", () => {
    if (["dashboard","reports"].includes(selected)) load(true);
  });
  document.getElementById("ledger-editor").addEventListener("close",() => {
    if (selected === "reports") load(true);
  });
  document.getElementById("close-booking").addEventListener("click", () => bookingDialog.close());
  bookingSearch.addEventListener("submit", (event) => {
    event.preventDefault();
    queries[selected] = bookingQuery.value;
    message.textContent = "";
    load(true);
  });
  more.addEventListener("click", () => load());
  document.getElementById('copy-public-booking').onclick=async()=>{try{const r=await fetch('/api/booking-requests'),d=await r.json();if(!r.ok||!d.public_booking_url)throw Error();await navigator.clipboard.writeText(d.public_booking_url);toast("คัดลอกลิงก์แล้ว");message.textContent=translateLabel("\u0e04\u0e31\u0e14\u0e25\u0e2d\u0e01\u0e25\u0e34\u0e07\u0e01\u0e4c\u0e08\u0e2d\u0e07\u0e01\u0e25\u0e32\u0e07\u0e41\u0e25\u0e49\u0e27");}catch{message.textContent=translateLabel("\u0e04\u0e31\u0e14\u0e25\u0e2d\u0e01\u0e44\u0e21\u0e48\u0e2a\u0e33\u0e40\u0e23\u0e47\u0e08 \u0e01\u0e23\u0e38\u0e13\u0e32\u0e25\u0e2d\u0e07\u0e43\u0e2b\u0e21\u0e48");}};
  const careBell=document.getElementById("care-notification-bell");
  const careBadge=document.getElementById("care-notification-count");
  const notifications=Object.assign(node("dialog"),{className:"care-notifications"});notifications.setAttribute("aria-label","การแจ้งเตือน");
  const closeNotifications=Object.assign(node("button","ปิด"),{type:"button",className:"secondary"});closeNotifications.onclick=()=>notifications.close();
  const notificationHeader=Object.assign(node("div"),{className:"heading"});notificationHeader.append(node("h3","การแจ้งเตือน"),closeNotifications);
  const notificationList=Object.assign(node("div"),{className:"care-notification-list"});
  const notificationStatus=node("p");notificationStatus.setAttribute("role","status");
  notifications.append(notificationHeader,notificationList,notificationStatus);document.body.append(notifications);
  const removeAll=Object.assign(node('button','ลบทั้งหมด','trash'),{type:'button',className:'secondary bell-clear',hidden:true});
  notificationHeader.insertBefore(removeAll,closeNotifications);
  let notificationLoading=false,notificationRefreshQueued=false,removing=false,noticeTotal=0;
  function updateBadge(total){
    noticeTotal=total;
    careBadge.hidden=!total;careBadge.textContent=total>99?"99+":String(total);
    careBell.setAttribute("aria-label","การแจ้งเตือน · "+total);
    removeAll.hidden=!total;
  }
  async function dismissNotice(key){
    if(removing)return;
    if(!key&&!confirm('ลบการแจ้งเตือนทั้งหมด'+' '+noticeTotal+' '+'รายการออกจากบัญชีนี้? ข้อความและงานที่รอดำเนินการจะยังอยู่'))return;
    removing=true;
    const buttons=notifications.querySelectorAll('.bell-delete,.bell-clear');
    buttons.forEach(b=>b.disabled=true);
    try{
      const response=await fetch('/api/care/notifications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(key?{action:'one',key}:{action:'all'})});
      if(!response.ok||(await response.json()).status!=='saved')throw Error();
      updateBadge(key?Math.max(0,noticeTotal-1):0);
      if(key)notificationList.querySelectorAll('[data-notice]').forEach(row=>{if(row.dataset.notice===key)row.remove();});
      else notificationList.replaceChildren();
      removing=false;
      await refreshCareNotifications();
    }catch{notificationStatus.textContent='ลบไม่ได้ กรุณาลองอีกครั้ง';}
    finally{removing=false;buttons.forEach(b=>b.disabled=false);}
  }
  removeAll.onclick=()=>dismissNotice(null);
  async function refreshCareNotifications(){
    if(notificationLoading){notificationRefreshQueued=true;return;}
    if(removing||document.visibilityState==="hidden")return;
    notificationLoading=true;
    try{
      const details=notifications.open;
      const response=await fetch(details?"/api/care/notifications":"/api/care/notifications?summary=1");
      if(!response.ok)throw Error();
      const data=await response.json();
      if(removing)return;
      updateBadge(data.total);
      if(!details)return;
      notificationList.replaceChildren();
      const labels={care:'สมุดดูแล',pickup:'แจ้งรับกลับ',special:'คำขอพิเศษ',feedback:'ความคิดเห็นหลังเข้าพัก'};
      for(const item of data.items){
        const row=Object.assign(node('div'),{className:'bell-row'});
        row.dataset.notice=item.k;
        const open=Object.assign(node("button"),{type:"button",className:"care-notification-item"});
        if(item.kind==='comment'){
          open.append(node("strong",item.dog_name+" · "+item.customer),node("p",item.body),
            node("small",bookingDate.format(new Date(parts.format(new Date(item.created_at))))+" · "+bangkokTime.format(new Date(item.created_at))));
          open.onclick=()=>{notifications.close();showCareTimeline(item.stay_id,{id:item.dog_id,name:item.dog_name},{commentEventId:item.event_id,eventDay:item.recorded_at.slice(0,10)});};
        }else if(item.kind==='booking'||item.kind==='intake'){
          open.textContent=['รอยืนยัน',item.customer,item.checkin&&displayDate(item.checkin)].filter(Boolean).join(' · ');
          open.onclick=()=>{notifications.close();showCustomerRequest(item.kind==='intake'?'new-'+item.ref:item.ref);};
        }else{
          open.textContent=[labels[item.kind],item.customer].filter(Boolean).join(' · ');
          open.onclick=()=>{notifications.close();document.dispatchEvent(new Event('open-family-experience'));};
        }
        const del=Object.assign(node('button','ลบ'),{type:'button',className:'secondary bell-delete'});
        del.setAttribute('aria-label','ลบการแจ้งเตือน'+' '+(item.dog_name||item.customer||labels[item.kind]||''));
        del.onclick=()=>dismissNotice(item.k);
        row.append(open,del);notificationList.append(row);
      }
      if(!data.total)notificationList.append(node('p','ไม่มีการแจ้งเตือน'));
      notificationStatus.textContent=data.total>data.items.length?'แสดง'+' '+data.items.length+' / '+data.total:'';
    }catch{if(notifications.open)notificationStatus.textContent="โหลดการแจ้งเตือนไม่ได้ กรุณาลองใหม่";}
    finally{notificationLoading=false;if(notificationRefreshQueued){notificationRefreshQueued=false;refreshCareNotifications();}}
  }
  async function markDiscussionRead(stayId,dogId,eventIds){
    try{
      const response=await fetch("/api/stays/"+stayId+"/dogs/"+dogId+"/timeline",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"read-comments",eventIds})});
      if(response.ok)refreshCareNotifications();
    }catch{}
  }
  careBell.onclick=()=>{notifications.showModal();refreshCareNotifications();};
  setInterval(refreshCareNotifications,30000);
  let resumeTimer;
  function refreshOnResume(){
    clearTimeout(resumeTimer);
    if(document.visibilityState==="visible")resumeTimer=setTimeout(refreshCareNotifications,150);
  }
  document.addEventListener("visibilitychange",refreshOnResume);
  addEventListener("focus",refreshOnResume);refreshCareNotifications();

  function restoreNavigation() {
    if(location.hash.startsWith('#check-in/')){
      if(document.body.dataset.staffCareOnly==='1')return;
      const page=mobileCheckIn;
      if(page && history.state?.bookingPage===page.id){
        const step=location.hash===page.prefix?'form':location.hash.slice(page.prefix.length+1);
        if(page.fromDetail && bookingDialog.open)suspendBooking();
        if(step==='confirm' && !page.admission.childElementCount){
          history.replaceState(history.state,'',page.prefix);page.show('form');
        }else page.show(['pet','confirm'].includes(step)?step:'form');
      }else{
        const origin=history.state?.origin;
        const mode=Object.hasOwn(screenTitles,origin)?origin:'current';
        history.replaceState(null,'','#'+mode);setMode(mode);
      }
      return;
    }
    if(mobileCheckIn?.step){
      const page=mobileCheckIn;page.show('');
      if(page.fromDetail && (location.hash==='#'+page.origin || !location.hash) && !bookingDialog.open)bookingDialog.showModal();
    }
    if(location.hash===pagePrefix || location.hash.startsWith(pagePrefix+'/')){
      if(document.body.dataset.staffCareOnly==='1')return;
      if(mobileBooking && history.state?.bookingPage===mobileBooking.id){
        const step=location.hash.slice(pagePrefix.length+1)||'form';
        if(step==='review' && !mobileBooking.cancelReview){
          if(mobileBooking.step!=='review'){
            history.replaceState({bookingPage:mobileBooking.id,origin:mobileBooking.origin,rebuildReview:true},'',pagePrefix);
            mobileBooking.show('form');
            mobileBooking.form.querySelector('form')?.requestSubmit();
          }
        }else mobileBooking.show(['pet','review'].includes(step)?step:'form');
        return;
      }
      const origin=history.state?.origin==='bookings'?'bookings':'calendar';
      history.replaceState(null,'','#'+origin);setMode(origin);
      if(!mobileBooking && !restoreNavigation.initialized)openBookingPage();
      return;
    }
    mobileBooking?.show('');
    const mode = location.hash.slice(1);
    if (Object.hasOwn(screenTitles,mode) &&
      (!["settings","coupons","reports","backup"].includes(mode) || document.querySelector(".nav-settings-icon"))) setMode(mode);
  }
  addEventListener("popstate",restoreNavigation);
  addEventListener("hashchange",restoreNavigation);
  desk.install(setMode);
  restoreNavigation();restoreNavigation.initialized=true;
  if (selected === "dashboard") load();
}

export function outstandingPage(isAdmin = false,canExport = false,theme = "classic",displayName = "",language="th",stayPassPreview=false,passCheckoutWrites=false,passExtensionWrites=false,rewardsPreview=false,rewardsServiceWrites=false,passBookingWrites=false,careOnly=false) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const tool=(icon,th,en,iconOnly=false)=>{
    const label=language==='en'?en:th;
    return shellIcon(icon)+(iconOnly?'<span class="tool-name">'+label+'</span>':'<span>'+label+'</span>');
  };
  return new Response(uiMarkup(`<!doctype html><html lang="${language}" data-theme="${themeName(theme)}"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>ภาพรวมธุรกิจ · Little Paws Homestay Phuket</title>
    <link rel="icon" href="/static/little-paws-icon.png">
    <style nonce="${nonce}">${css}${familyViewCss}${careParityCss}${boardingBookingCss}${workspaceCss}${staffCheckoutCss}${businessReportsCss}</style>
    <link rel="stylesheet" href="/static/style.css?v=readable-surfaces-20261212">
    <style nonce="${nonce}">${staffGoogleAdminCss}${customerDirectoryCss}${customerAdvancesCss}${dailyPlanCss}${dailyCareCss}${staffFamilyExperienceCss}${macStyleBridge}${sectionTabsCss}\n${careGalleryCss}\n${videoCss}\n${compactBoardingCss}${extensionLayoutCss}\n${interactionCss}\n${notificationCss}\n${checkinTouchCss}${socialCss}</style>
    <body data-staff-admin="${isAdmin?'1':'0'}" data-staff-care-only="${careOnly?'1':'0'}" class="staff-app" data-theme="${themeName(theme)}"${rewardsServiceWrites?' data-rewards-enabled="true"':''}>
    ${['close','current','plus','calendar','edit','trash','enter','logout','history','user','filter','list','download','search','link','rewards','pass','customers','ticket','archive'].map(icon=>'<template id="tool-'+icon+'">'+shellIcon(icon)+'</template>').join('')}
    ${staffHeader(theme,isAdmin,displayName,language,rewardsPreview,stayPassPreview)}
    <main>
    ${careOnly?`<section class="staff-care-home">
      <h1>${language==='en'?'Dogs staying now':'น้องที่กำลังเข้าพัก'} <span id="care-count"></span></h1>
      <button type="button" id="staff-open-care" class="secondary">${language==='en'?'Open today’s care':'เปิดงานดูแลวันนี้'}</button>
      <div id="care-roster" aria-live="polite"></div></section>`:''}
    <div id="stay-actions" class="staff-subnav" hidden>
      <button type="button" data-mode="current" aria-pressed="false" data-tool="current">${tool('current','กำลังพัก','Staying')}</button>
      <button type="button" data-mode="outstanding" aria-pressed="false" data-tool="pass">${tool('pass','ค้างชำระ','Unpaid')}</button>
    </div>
    <div id="booking-tabs" class="staff-subnav" role="group" aria-label="มุมมองการจอง" hidden>
      <button type="button" data-mode="requests" aria-pressed="false" data-tool="pending">${tool('pending','รอยืนยัน','Pending')}</button>
      <button type="button" data-mode="calendar" aria-pressed="false" data-tool="calendar">${tool('calendar','ปฏิทิน','Calendar')}</button>
      <button type="button" data-mode="bookings" aria-pressed="false" data-tool="list">${tool('list','รอเช็กอิน','Arrivals')}</button>
    </div>
    <form id="booking-search" hidden>
      <label><span id="directory-search-label">เลขจอง ชื่อลูกค้า หรือชื่อสุนัข</span><input type="search" maxlength="100" id="booking-query"></label>
      <button type="submit" data-tool="search" data-icon-only>${tool('search','ค้นหา','Search',true)}</button>
    </form>
    <section id="customer-filters" hidden aria-label="Customer filters"></section>
    <p id="page-actions"><button id="copy-public-booking" type="button" hidden data-tool="link">${tool('link','คัดลอกลิงก์จอง','Copy link')}</button><button id="direct-checkin" type="button" hidden data-tool="enter">${tool('enter','เช็กอินใหม่','New check-in')}</button><button id="add-booking" type="button" hidden data-tool="plus">${tool('plus','สร้างการจอง','New booking')}</button><button id="add-customer" type="button" hidden data-tool="plus">${tool('plus','เพิ่มลูกค้า','Add customer')}</button></p>
    <div id="calendar-toolbar" class="calendar-toolbar" hidden>
      <button type="button" id="calendar-prev" aria-label="ก่อนหน้า" data-tool="prev" data-icon-only>${tool('prev','ก่อนหน้า','Previous',true)}</button>
      <button type="button" id="calendar-today" data-tool="calendar">${tool('calendar','วันนี้','Today')}</button>
      <button type="button" id="calendar-next" aria-label="ถัดไป" data-tool="next" data-icon-only>${tool('next','ถัดไป','Next',true)}</button>
      <label>เลือกวันที่<input id="calendar-date" type="date"></label>
      <label>มุมมอง<select id="calendar-view"><option value="month">รายเดือน</option>
        <option value="week">รายสัปดาห์</option><option value="day">รายวัน</option></select></label>
      <strong id="calendar-title" aria-live="polite"></strong>
    </div>
    <div id="finance-home"><form id="finance-toolbar" hidden>
      <label>ตั้งแต่เดือน<input id="finance-from" type="month" required></label>
      <label>ถึงเดือน<input id="finance-to" type="month" required></label>
      <button data-tool="filter">${tool('filter','แสดงผล','Apply')}</button>
      ${isAdmin ? "" : '<button type="button" id="open-staff-ledger">รายรับ–รายจ่าย</button>'}
    </form></div>
    <section id="ledger-toolbar" hidden>
      <h2>รายรับ–รายจ่าย</h2>
      <div class="workspace-menu">
        <button type="button" id="ledger-back" ${isAdmin ? "" : "hidden"} data-tool="prev">${tool('prev','ตั้งค่า','Settings')}</button>
        <button type="button" id="ledger-add" data-tool="plus">${tool('plus','เพิ่มรายการ','Add entry')}</button>
        <button type="button" id="ledger-export" data-tool="download">${tool('download','ส่งออก CSV','Export CSV')}</button>
      </div>
      <form id="ledger-filters">
        <label>ประเภท<select id="ledger-kind"><option value="all">ทั้งหมด</option><option value="income">รายรับ</option>
          <option value="expense">รายจ่าย</option><option value="refund">คืนเงิน</option></select></label>
        <label>ตั้งแต่<input id="ledger-start" type="date" required></label>
        <label>ถึง<input id="ledger-end" type="date" required></label>
        <button data-tool="filter">${tool('filter','แสดงผล','Apply')}</button>
        <button type="button" id="ledger-reset" data-tool="calendar">${tool('calendar','เดือนนี้','This month')}</button>
      </form>
    </section>
    <form id="history-toolbar" hidden>
      <div class="history-status workspace-menu" role="group" aria-label="สถานะการเข้าพัก">
        <button type="button" data-status="all" aria-pressed="true" data-tool="list">${tool('list','ทั้งหมด','All')}</button>
        <button type="button" data-status="checked_in" aria-pressed="false" data-tool="current">${tool('current','กำลังพัก','Staying')}</button>
        <button type="button" data-status="completed" aria-pressed="false" data-tool="home">${tool('home','กลับบ้าน','Home')}</button>
      </div>
      <label>ตั้งแต่<input type="date" id="history-start" required></label>
      <label>ถึง<input type="date" id="history-end" required></label>
      <label>เลขเข้าพัก ชื่อลูกค้า หรือชื่อสุนัข<input type="search" id="history-search" maxlength="120"></label>
      <button data-tool="search" data-icon-only>${tool('search','ค้นหา','Search',true)}</button>
    </form>
    <div id="coupon-toolbar" class="calendar-toolbar" hidden>
      <label>สถานะคูปอง<select id="coupon-group"><option value="active">ใช้งานอยู่</option>
        <option value="used">ใช้แล้ว</option><option value="expired">หมดอายุ</option></select></label>
      <button id="coupon-add" type="button" disabled data-tool="plus">${tool('plus','สร้างคูปอง','New coupon')}</button>
    </div>
    <p id="message" role="status"></p><div id="stays"></div>
    <button id="more" type="button" hidden>โหลดเพิ่มเติม</button></main>
    <dialog id="booking-detail" aria-labelledby="booking-title">
      <h2 id="booking-title">การจองและการเข้าพัก</h2><button type="button" id="close-booking" autofocus data-tool="close" data-icon-only>${tool('close','ปิด','Close',true)}</button>
      <p id="booking-status" role="status"></p>
      <div id="booking-content" aria-live="polite"></div>
    </dialog>
    <dialog id="customer-detail" aria-labelledby="customer-title">
      <h2 id="customer-title">ข้อมูลลูกค้า</h2><button type="button" id="close-customer" autofocus data-tool="close" data-icon-only>${tool('close','ปิด','Close',true)}</button>
      <p id="customer-status" role="status"></p>
      <div id="customer-content" aria-live="polite"></div>
    </dialog>
    <dialog id="coupon-dialog" aria-labelledby="coupon-title">
      <h2 id="coupon-title">จัดการคูปอง</h2><button type="button" id="coupon-close" autofocus data-tool="close" data-icon-only>${tool('close','ปิด','Close',true)}</button>
      <p id="coupon-status" role="status"></p><div id="coupon-content"></div>
    </dialog>
    <dialog id="ledger-editor" aria-labelledby="ledger-title">
      <h2 id="ledger-title">รายรับ–รายจ่าย</h2><button type="button" id="ledger-close" autofocus data-tool="close" data-icon-only>${tool('close','ปิด','Close',true)}</button>
      <div id="ledger-content" aria-live="polite"></div>
    </dialog>
    ${staffFooter(language)}
    <style nonce="${nonce}">${bookingExtraCss}${settingsRecordsCss}.stay-receipt>summary{color:#255c45;font-weight:600;cursor:pointer;padding:10px 0}.stay-receipt[open]>summary{border-bottom:1px solid #dec6a5}.extension-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.extension-fields>label{min-width:0;max-width:100%}.extension-fields input,.extension-fields textarea{box-sizing:border-box;max-width:100%;min-width:0;width:100%}.extension-fields input[type=checkbox]{width:24px;height:24px;margin-right:10px}.extension-wide{grid-column:1/-1}.stay-extension-form{min-width:0;overflow-wrap:anywhere}.sp-pass-metrics{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;padding:16px;background:var(--card,#FFF8EF);border:1px solid var(--border,#E6C6A0);border-radius:16px}.sp-pass-metrics dt{font-size:.875rem;color:var(--text,#4A2915);min-width:0}.sp-pass-metrics dd{margin:0;text-align:right;font-weight:650;min-width:0;overflow-wrap:anywhere}.sp-pass-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:12px;margin:16px 0}.sp-pass-choices>h4,.sp-pass-choices>p,.sp-pass-choices>button{grid-column:1/-1}.sp-pass-choices article.card{margin:0;padding:16px;border:1px solid var(--border,#E6C6A0);border-radius:18px;background:var(--card,#FFF8EF);box-shadow:0 4px 12px #4a29150b}.sp-pass-choice,.sp-pass-choices article>label:first-child{display:flex;align-items:center;gap:10px;font-weight:650}.sp-pass-choices input[type=checkbox]{width:22px!important;height:22px;flex:0 0 22px;accent-color:#80502D}.sp-pass-choices article>label+label{display:grid;gap:6px;margin-top:12px;font-size:.875rem}.sp-pass-choices input[type=number]{width:100%;box-sizing:border-box;min-height:44px}${careReportCss}${staffReportCss}${staffDeskCss}${guestCss}</style>
    <script nonce="${nonce}">const contactHtml=${contactHtml.toString()},socialMark=${socialMark.toString()},parseSocial=${parseSocial.toString()},socialPicker=${socialPicker.toString()};const stayLineText=${stayLineText.toString()};const linePreview=${linePreview.toString()};const cancellationButton=${cancellationButton.toString()};const selfCheckin=${selfCheckin.toString()};const reportDateText=${reportDateText.toString()};const displayDate=(${createDisplayDate.toString()})(document.documentElement.lang);(${installStaffNavigation.toString()})();(${installCustomerDirectory.toString()})();(${uiFunction("main",main,language)})(${JSON.stringify(uiValues(intakeGroups,language))},${uiFunction("couponScreen",couponScreen,language)},${uiFunction("settingsScreen",settingsScreen,language)},${uiFunction("ledgerScreen",ledgerScreen,language)},${uiFunction("dashboardScreen",dashboardScreen,language)},${uiFunction("reportScreen",reportScreen,language)},${applyStaffTheme.toString()},${JSON.stringify(uiValues(themes,language))},${JSON.stringify(uiValues(ledgerKinds,language))},${JSON.stringify(ledgerCategories)},${canExport},${installCarePhotoViewer.toString()},${uiFunction("accountScreen",accountScreen,language)},${uiFunction("backupScreen",backupScreen,language)},${storedArchive.toString()},${JSON.stringify(language==="en" ? fixedUiLabels : {})},${overnightPricing.toString()},${prepareActivityVideo.toString()},${uploadActivityFile.toString()},${staffCheckoutAction.toString()},
    ${stayPassPreview && isAdmin ? passCheckoutUi.toString() : "null"},${stayPassPreview && isAdmin && passCheckoutWrites},
    ${stayPassPreview && isAdmin ? passExtensionUi.toString() : "null"},${stayPassPreview && isAdmin && passExtensionWrites},${renderFamilySummary.toString()},${mountSectionTabs.toString()},${bookingExtraPanel.toString()},${linkExpiryDisplay.toString()},${stayPassPreview && isAdmin ? bookingPassControls.toString() : "null"},${stayPassPreview && isAdmin && passBookingWrites},${stayPassPreview && isAdmin ? passShorteningUi.toString() : "null"},${stayPassPreview && isAdmin ? pendingPassChangeUi.toString() : "null"},${isAdmin ? familyLinkControls.toString() : "null"},${deliverCareBatch.toString()},(${staffCareReports.toString()})(${careReportCard.toString()}),(${staffDesk.toString()})())</script><script nonce="${nonce}">(${installStaffGoogleAdmin.toString()})();(${installCustomerAdvances.toString()})();(${staffFamilyExperienceUi.toString()})();(${installDailyCare.toString()})(${mountDailyPlanEditor.toString()},${mountDailyCareBoard.toString()});(${installCareCopyAssistant.toString()})();</script>${requiredFieldsMarkup(nonce)}</body></html>`,language), {
    headers: {
      "Content-Type":"text/html; charset=utf-8", "Cache-Control":"private, no-store",
      "X-Content-Type-Options":"nosniff",
      "Content-Security-Policy":`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'self' 'nonce-${nonce}'; style-src-attr 'unsafe-inline'; connect-src 'self'; media-src 'self' blob:; img-src 'self' blob: data:; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
    },
  });
}
