import {releaseHistory} from './staff_releases.mjs';
import {staffRevision} from './staff_build.mjs';
import {staffDepthCss} from './staff_depth.mjs';
import {languageSwitch,languageSwitchCss} from './language_switch.mjs';
import {staffBrandCss} from './brand_identity.mjs';
import {presentationThemeCss} from './presentation_theme.mjs';
import {themeName} from "./system_settings.mjs";

const escape = (value) => String(value ?? "").replace(/[&<>"']/g,(letter) =>
  ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[letter]);

export function shellIcon(name) {
  const paths = {
    plus:'<path d="M5 12h14M12 5v14"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    prev:'<path d="m15 5-7 7 7 7"/>',
    next:'<path d="m9 5 7 7-7 7"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
    pending:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
    link:'<path d="m10 13 4-4m-5 1 4-5a5 5 0 0 1 7 7l-3 3m-2-1-4 5a5 5 0 0 1-7-7l3-3"/>',
    home:'<path d="m2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9"/>',
    enter:'<path d="M14 4h6v16h-6M3 12h12m-5-5 5 5-5 5"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    ticket:'<path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 5v3m0 3v2m0 3v3"/>',
    edit:'<path d="m4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>',
    archive:'<path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
    filter:'<path d="M3 6h6m4 0h8M3 18h9m4 0h5"/><circle cx="11" cy="6" r="2"/><circle cx="14" cy="18" r="2"/>',
    logout:'<path d="M9 4H4v16h5m6-4 4-4-4-4m-7 4h11"/>',
    user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/>',
    dashboard:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    current:'<path d="M3 17h18M4 17V9m16 8V9M6 9h12v8H6Z"/><path d="M8 9V6h8v3M4 21v-4m16 4v-4"/>',
    history:'<path d="M3 11a9 9 0 1 1 2.7 7M3 5v6h6"/><path d="M12 7v5l3 2"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>',
    customers:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v2"/>',
    rewards:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
    pass:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-13 5h3"/>',
    settings:'<path d="m10 3-.6 2.3-1.8 1-2.3-.6-2 3.5L5 11v2l-1.7 1.8 2 3.5 2.3-.6 1.8 1L10 21h4l.6-2.3 1.8-1 2.3.6 2-3.5L19 13v-2l1.7-1.8-2-3.5-2.3.6-1.8-1L14 3Z"/><circle cx="12" cy="12" r="3"/>',
  };
  return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}

export function staffHeader(theme,isAdmin,displayName,language='th',rewards=false,stayPass=false) {
  theme = themeName(theme);
  const particles = '<div class="season-motion" aria-hidden="true">'+Array.from({length:25},() => "<span></span>").join("")+"</div>";
  const nav = [["dashboard","ภาพรวม"],["current","ฝากเลี้ยง"],["history","ประวัติการเข้าพัก"],["calendar","การจอง"],["customers","ลูกค้า"]];
  return `<header class="app-header">
    <a class="brand" href="#dashboard" data-mode="dashboard" aria-label="Little Paws Homestay Phuket">
      <img src="/static/little-paws-logo.png?v=royal-chocolate-20261210" width="94" height="88" alt="">
      <span class="brand-title"><strong>Little Paws Homestay Phuket</strong><small>Management System</small></span>
    </a>
    <nav class="primary-nav" aria-label="เมนูหลัก">${nav.map(([id,label]) =>
      `<a href="#${id}" data-mode="${id}" ${id === "dashboard" ? 'aria-current="page"' : ""}${id === "settings" ? ' class="nav-settings-icon" aria-label="ตั้งค่าระบบ" title="ตั้งค่าระบบ"' : ""}>${shellIcon(id)}<span>${label}</span></a>`).join("")}${rewards&&isAdmin?'<a href="/rewards?lang='+language+'">'+shellIcon('rewards')+'<span>Rewards</span></a>':''}${stayPass&&isAdmin?'<a href="/stay-pass?lang='+language+'">'+shellIcon('pass')+'<span>Stay Pass</span></a>':''}</nav>
    <div class="header-controls"><nav class="language-switch" aria-label="Language">${languageSwitch(language,`/?lang=${language==='en'?'th':'en'}`,{staff:true})}</nav><button type="button" id="care-notification-bell" class="care-notification-bell" aria-label="ความคิดเห็นใหม่จากผู้ปกครอง" title="ความคิดเห็นใหม่จากผู้ปกครอง" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6"/></svg><span id="care-notification-count" hidden>0</span></button><details class="account-menu"><summary class="account-avatar" aria-label="เมนูบัญชี" title="เมนูบัญชี">${shellIcon("user")}</summary>
      <div class="account-menu-panel"><strong id="account-name">${escape(displayName)}</strong><p id="account-signin-method">เข้าสู่ระบบด้วย Cloudflare Access</p>
      <button type="button" id="open-account">${shellIcon("user")}<span>แก้ไขข้อมูลผู้ใช้ / รหัสผ่าน</span></button>
      ${isAdmin ? '<a href="#settings" data-mode="settings" class="nav-settings-icon">'+shellIcon('settings')+'<span>'+(language==='en'?'System settings':'ตั้งค่าระบบ')+'</span></a><button type="button" id="open-users">'+shellIcon('customers')+'<span>จัดการผู้ใช้งาน</span></button>' : ''}
      <a href="/auth/logout" class="account-logout">${shellIcon("logout")}<span>ออกจากระบบ</span></a></div>
    </details></div>
  </header>
  <section id="staff-banner" class="season-decoration season-with-heading" aria-label="หัวข้อหน้าจอ">
    <img id="staff-landscape" class="season-landscape" src="/static/theme-${theme === "classic" ? "japan" : theme}.webp" alt="" width="1440" height="480" ${theme === "classic" ? "hidden" : ""}>
    ${particles}<div class="screen-heading"><h1 id="screen-title">ภาพรวมธุรกิจ</h1><p id="screen-subtitle">รายรับ รายจ่าย และการเข้าพักของ Little Paws</p></div>
    <img id="staff-mascot" class="season-mascot" src="/static/${theme === "classic" ? "balen-gucci-relax" : "mascot-"+theme}.webp" alt="บาเลนและกุชชี่" width="640" height="320">
  </section>`;
}

export const staffFooter = (language) => `<footer class="site-footer"><div class="site-slogan">
  <strong lang="en">🐾 Little Paws, Big Love.</strong>
  <p lang="th">เพราะทุกอุ้งเท้าเล็ก ๆ สมควรได้รับความรักที่ยิ่งใหญ่ ❤️</p>
  </div><small>Little Paws Homestay Phuket · Cloudflare<br></small><br>${releaseHistory(language,staffRevision)}</footer>`;


const accountMenuCss=`
/* Keep account controls usable even if the shared asset stylesheet is unavailable. */
body.staff-app[data-theme] .app-header .account-menu{position:relative;flex:0 0 auto;padding:0;border:0;background:none;box-shadow:none;min-width:0}
body.staff-app[data-theme] .account-menu>summary{cursor:pointer;list-style:none;overflow:hidden;border:1px solid #d9bea0;background:#fff7ea;color:#684327}
body.staff-app[data-theme] .account-menu>summary::-webkit-details-marker{display:none}
body.staff-app[data-theme] .account-avatar>img{display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit}
body.staff-app[data-theme] .account-menu:not([open])>.account-menu-panel{display:none}
body.staff-app[data-theme] .account-menu[open]>.account-menu-panel{display:flex}
body.staff-app[data-theme] .app-header .account-menu-panel{position:absolute;z-index:100;right:0;top:calc(100% + 12px);width:320px;max-width:calc(100vw - 32px);box-sizing:border-box;flex-direction:column;gap:5px;padding:16px;margin:0;background:#fffaf3;border:1px solid #d9bea0;border-radius:20px;box-shadow:0 16px 48px #4a29152b,0 3px 8px #4a291512;color:#493020;max-height:calc(100dvh - 130px);overflow-y:auto;overflow-x:hidden;white-space:normal}
body.staff-app[data-theme] .account-menu-panel>#account-name{display:block;padding:2px 10px 0;font-size:17px;line-height:1.5;overflow-wrap:anywhere}
body.staff-app[data-theme] .account-menu-panel>#account-signin-method{margin:0 0 8px;padding:0 10px 14px;border-bottom:1px solid #ead9c3;font-size:12px;line-height:1.6;color:#79634f;overflow-wrap:anywhere}
body.staff-app[data-theme] .app-header .account-menu-panel>:is(a,button){display:flex;align-items:center;justify-content:flex-start;gap:12px;width:100%;box-sizing:border-box;min-height:48px;margin:0;padding:12px 10px;border:0;border-radius:11px;background:transparent;color:#543922;font-weight:500;font-family:inherit;font-size:14px;line-height:1.55;text-align:start;text-decoration:none;box-shadow:none;white-space:normal;cursor:pointer}
body.staff-app[data-theme] .account-menu-panel>:is(a,button)>svg{width:21px;height:21px;flex:0 0 21px}
body.staff-app[data-theme] .account-menu-panel>:is(a,button)>span{min-width:0;overflow-wrap:anywhere}
body.staff-app[data-theme] .app-header .account-menu-panel>:is(a,button):hover{background:#f3e7d7}
body.staff-app[data-theme] .account-menu-panel>:is(a,button):focus-visible,body.staff-app[data-theme] .account-avatar:focus-visible{outline:2px solid #9e7045;outline-offset:2px}
body.staff-app[data-theme] .app-header .account-menu-panel>.account-logout{margin-top:7px;border-top:1px solid #ead9c3;border-radius:0 0 11px 11px;color:#91483d}
@media(max-width:600px){body.staff-app[data-theme] .app-header .account-menu-panel{position:fixed;top:90px;right:16px;left:auto;width:calc(100vw - 32px);max-width:360px;max-height:calc(100dvh - 112px)}}
`;

export const macStyleBridge = `${languageSwitchCss}
  .staff-app .care-discussion{background:var(--season-card,#f5eddf);border-color:var(--season-border,#dfcfb5)}.staff-app .care-comment{border-color:var(--season-border,#dfcfb5)}.staff-app .care-comment[data-author=staff]{background:var(--season-card,#f5eddf);border-inline-start-color:var(--brand-teal,#73583d)}.staff-app .care-comment-actions button{background:var(--season-card,#f5eddf);color:var(--brand-teal,#73583d)}.staff-app .care-comment-form textarea{color:inherit;border-color:var(--season-border,#dfcfb5)}
  body.staff-app[data-theme=classic]{--brand-teal:#785a3d;--accent:#785a3d;--season-card:#f5ead8;--season-border:#dfcfb5;--brand-soft:#f5ead8;--line:#dfcfb5;--ink:#493a2e;--page:#fbf8f1;--wash:#f5ead8;background:#fbf8f1;color:#493a2e}.staff-app .care-heart{background:var(--season-card);color:var(--brand-teal);border-color:var(--season-border)}
  body.staff-app{color:#362b22;font-family:"Little Paws Sukhumvit","Sukhumvit Set",system-ui,sans-serif}
  .staff-app main{max-width:1220px;padding:0 18px;margin:22px auto 30px;min-height:65vh}
  .staff-app header.app-header{position:relative;z-index:30;gap:14px;padding-block:4px}
  .staff-app .header-controls{max-width:100%;min-width:0;flex-wrap:wrap}
  .staff-app .header-controls .language-switch{order:0;width:auto;flex-basis:auto;max-width:100%;margin-inline:0}
  .staff-app .primary-nav{gap:3px;flex:none}
  .staff-app .app-header .primary-nav a,.staff-app .app-header .primary-nav a:hover,.staff-app .app-header .primary-nav a:focus-visible,.staff-app .app-header .primary-nav a[aria-current="page"]{text-decoration:none}.staff-app .primary-nav a{font-size:14px;white-space:nowrap}
  .staff-app #staff-banner{min-height:clamp(130px,15vw,220px)}
  .staff-app[data-theme=classic] #staff-banner{background:linear-gradient(110deg,#f1f6ef,#fff8ee,#ffede8);border-color:#eee1d1}
  .staff-app[data-theme=classic] #staff-banner .screen-heading{color:var(--brand-brown);text-shadow:none}
  .staff-app[data-theme=classic] #staff-banner .screen-heading p{color:#654e39}
  .staff-app .season-landscape{object-fit:cover;width:100%;height:100%}
  .staff-app .season-mascot{width:clamp(110px,24vw,290px)}
  .staff-app h2{margin:0 0 18px}
  .staff-app h3{margin:.4rem 0 .65rem}
  .staff-app button{box-shadow:0 3px 7px #264b3c18;min-height:42px}
  .staff-app :is(button,input,select,textarea){font-family:inherit}
  .staff-app .text-button{display:block;padding:0;min-height:0;box-shadow:none;border:0;text-align:start;background:transparent;color:var(--brand-teal)}
  .staff-app button.secondary,.staff-app button[aria-pressed=false]{background:var(--season-card);color:var(--brand-teal);border:1px solid var(--season-border)}
  .staff-app button[aria-pressed=true]{background:var(--brand-teal);color:white}
  .staff-app button.delete-deposit{background:#fff1ef;color:#9f4236}
  .staff-app :is(input[type=checkbox],input[type=radio]){width:18px;height:18px;min-height:18px;accent-color:var(--brand-teal)}
  .staff-app .card{border-radius:22px;margin-bottom:20px;padding:24px}
  .staff-app #stays>article,.staff-app #calendar-toolbar,.staff-app #history-toolbar,.staff-app #booking-search,
  .staff-app #ledger-toolbar,.staff-app #coupon-toolbar{background:linear-gradient(155deg,var(--season-card,#fff),#fff 65%);border:1px solid var(--season-border,#eddfce);border-radius:18px;padding:20px;margin:0 0 20px}
  .staff-app .boarding-list article{margin:0;padding:13px;display:grid;align-content:start;box-shadow:0 4px 12px #27463813}
  .staff-app .current-boarding{grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))}
  .staff-app .boarding-list article .current-dog-heading{display:grid!important;grid-template-columns:minmax(0,1fr);gap:8px}
  .staff-app .boarding-list article .stay-countdown-row{display:grid;grid-template-columns:minmax(0,1fr) fit-content(55%);align-items:start;gap:8px;width:100%;min-width:0}
  .staff-app .boarding-list article .stay-countdown{justify-self:end;max-width:100%;box-sizing:border-box;text-align:center;white-space:normal;overflow-wrap:anywhere;line-height:1.45;font-size:13px!important;padding:6px 11px;border:1px solid #d8b993;border-radius:18px;color:#603918!important}
  .staff-app .boarding-list article .stay-countdown[data-urgency=soon]{background:#ffe2a2;border-color:#e4b962;color:#56300c!important}
  .staff-app .boarding-list article .stay-countdown[data-urgency=today]{background:#804524;border-color:#804524;color:#fff!important}
  /* Clip only the photo so the VIP crown and keyboard focus remain visible. */
  .staff-app :is(.upcoming-dog-heading,.current-dog-identity) .dog-avatar{
    display:inline-grid;place-items:center;box-sizing:border-box;width:64px;height:64px;flex:none;
    overflow:hidden;border-radius:19px;background:#f7ebdb;border:2px solid #fffaf1;
    box-shadow:0 0 0 1px #80563230,0 3px 7px #58361718
  }
  .staff-app :is(.upcoming-dog-heading,.current-dog-identity) .dog-avatar>img{
    display:block;width:100%;height:100%;min-width:0;min-height:0;object-fit:cover;border-radius:17px
  }
  .staff-app .boarding-list .current-dog-identity .dog-avatar{margin:0}
  .staff-app .boarding-list .overview-family{display:flex;align-items:center;gap:3px 10px;flex-wrap:wrap;min-width:0}
  .staff-app .boarding-list .overview-family small{font-size:13px;color:#795b44}
  .staff-app .boarding-list .current-stay-dates{margin-block:6px;min-width:0}
  .staff-app .boarding-list .care-latest{display:block;font-weight:400;margin-top:3px}
  .staff-app .boarding-list:not(.current-boarding){grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}
  .staff-app .boarding-list article .upcoming-dog-heading{margin-bottom:12px;grid-template-columns:minmax(64px,1fr) auto}
  .staff-app .upcoming-portraits{display:flex;flex-wrap:wrap;align-items:start;gap:12px;min-width:0}
  .staff-app .upcoming-portraits>div{display:grid;justify-items:center;gap:5px;min-width:64px;max-width:100%;overflow-wrap:anywhere}
  .staff-app .upcoming-price{display:grid;gap:7px;margin:0 0 16px;padding:12px 14px;border:1px solid #e0c6a7;border-radius:14px;background:#f7ecd9;color:#543922;font-size:14px}
  .staff-app .upcoming-price>div{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:2px 12px}
  .staff-app .upcoming-price strong{font-size:16px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
  .staff-app .upcoming-price>div:nth-child(2) strong{color:#236554}
  .staff-app .upcoming-price>div:last-child{border-top:1px solid #dfc7ab;padding-top:7px;font-weight:700}
  .staff-app .upcoming-price>div:last-child strong{font-size:19px}
  .staff-app .boarding-checkout-actions button{padding:7px 10px;font-size:14px}
  .staff-app .dog-care button{margin-top:.65rem}
  .staff-app .boarding-list article>span,.staff-app .boarding-list article>small{display:block}
  .staff-app .dashboard-trend{display:flex;gap:12px;overflow-x:auto;min-height:225px;padding:10px 0}
  .staff-app .dashboard-month{flex:1;min-width:45px;text-align:center}
  .staff-app .dashboard-month small{font-size:11px;white-space:nowrap}
  .staff-app .dashboard-bars{height:180px;display:flex;gap:5px;align-items:end;justify-content:center;border-bottom:1px solid #dbe3dc}
  .staff-app .dashboard-bar{width:30%;max-width:40px;border-radius:6px 6px 0 0}
  .staff-app .finance-chart{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:10px;margin-top:16px;min-width:0}
  .staff-app .finance-y-axis{position:relative;height:220px;margin-top:30px;min-width:66px;color:var(--brand-muted);font-size:11px;font-variant-numeric:tabular-nums}
  .staff-app .finance-y-axis span{position:absolute;right:0;transform:translateY(50%);white-space:nowrap}
  .staff-app .finance-chart-scroll{min-width:0;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin}
  .staff-app .finance-labelled{padding:30px 0 8px;gap:14px;overflow:visible;width:max-content;min-width:100%;min-height:278px}
  .staff-app .finance-labelled .dashboard-month{flex:1;min-width:190px}
  .staff-app .finance-labelled .dashboard-bars{position:relative;height:220px;gap:10px;border:0}
  .staff-app .finance-series{position:relative;width:50%;height:100%;min-width:0}
  .staff-app .finance-labelled .dashboard-bar{position:absolute;width:44px;max-width:54%;left:50%;transform:translateX(-50%);border-radius:6px 6px 0 0;min-height:0}
  .staff-app .finance-bar-value{position:absolute;left:0;right:0;white-space:nowrap;font:600 11px/1.3 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:var(--brand-espresso);text-align:center}
  .staff-app .finance-grid-line{position:absolute;left:0;right:0;border-top:1px solid color-mix(in srgb,var(--brand-caramel) 45%,transparent);pointer-events:none}
  .staff-app .finance-grid-line.is-zero{border-top-color:var(--brand-caramel)}

  .staff-app .category .track>div{min-width:0;border-radius:8px}
  .staff-app .dashboard-recent{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:.65rem;border-bottom:1px solid #edf1ed;padding:.65rem 0;align-items:center}
  .staff-app #finance-toolbar{padding:0;margin:0 0 20px;display:flex;flex-wrap:wrap;align-items:end;gap:12px}
  .staff-app #finance-toolbar[hidden]{display:none}
  .staff-app .staff-subnav{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
  .staff-app .staff-subnav[hidden]{display:none}
  .staff-app .settings-menu{gap:6px;margin-bottom:18px}
  .staff-app .settings-menu button{border-radius:999px;padding:7px 14px}
  .staff-app #ledger-toolbar h2{margin-bottom:15px}
  .staff-app #ledger-filters{margin-top:18px}
  .staff-app #booking-search input{min-width:min(26rem,70vw)}
  .staff-app .calendar-grid{min-width:0;overflow:visible;border:0;background:transparent}
  .staff-app .calendar-day{background:var(--season-card,#fffaf3);border-color:var(--season-border,#e8dccc)}
  .staff-app .calendar-day button{min-height:0;color:var(--brand-teal);background:#ffffffb8}
  .staff-app .calendar-date{display:flex;flex-direction:column;gap:2px;line-height:1.3;padding:3px}
  .staff-app .calendar-date small{font-size:11px;color:#6a766e}
  .staff-app .calendar-date strong{font-size:18px}
  .staff-app :is(#ledger-editor,dialog){border-color:var(--season-border,#ead9c0);background:#fffcf8;box-shadow:0 18px 64px #362b2240}
  .staff-app dialog::backdrop{background:#30261d66}
  .staff-app .intake-details,.staff-app .checkin-terms{background:#fff;border-color:#eddfce}
  .staff-app .intake-choice label{min-height:44px}
  .staff-app .site-footer{font-size:14px;text-align:center}
  .staff-app button.staff-build-version{background:transparent;color:#305d49;text-decoration:underline;text-underline-offset:4px;border:0;box-shadow:none;min-height:44px;width:auto;font-size:14px}
  #staff-history{width:min(92vw,520px);max-height:80vh;overflow:auto;overscroll-behavior:contain;text-align:left;background:#fffaf2;color:#482f20;border:1px solid #decbb4;border-radius:20px;padding:0;font-size:16px;line-height:1.6}
  #staff-history .history-head{display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;padding:12px 18px;background:#fffaf2;border-bottom:1px solid #decbb4}
  #staff-history h2,#staff-history h3,#staff-history form{margin:0;font-size:19px}
  #staff-history section{padding:18px}
  #staff-history section+section{border-top:1px solid #decbb4}
  #staff-history small{background:#e2efe5;color:#285640;padding:4px 10px;border-radius:20px;font-size:13px}
  #staff-history h4{color:#305d49;margin:10px 0 4px}
  #staff-history ul{padding-left:20px;margin:0}
  .staff-app .site-footer p{margin-top:.5rem}
  .staff-app .account-menu-panel p{font-size:12px;padding:0 .65rem;color:#718077}
  .staff-app .account-menu-panel a{color:var(--brand-teal)}
  .staff-app #workspace-status:empty{display:none}
  @media(max-width:800px){
    .staff-app main{padding:0 16px}.staff-app .card{padding:18px}
    .staff-app .primary-nav{width:100%;justify-content:center;flex-wrap:wrap;gap:2px}
    .staff-app .primary-nav a{font-size:13px;padding:8px 10px}
    .staff-app .dashboard-recent{grid-template-columns:1fr auto}
    .staff-app .dashboard-recent small{grid-column:1/-1}
  }
  @media(max-width:480px){
    .staff-app .calendar-day button{font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .staff-app .calendar-holiday{font-size:10px}
    .staff-app .brand img{width:68px;height:65px}
    .staff-app .brand-title{padding-left:8px}
    .staff-app .brand-title strong{font-size:14px}
    .staff-app .brand-title small{font-size:10px}
    .staff-app .season-mascot{width:105px}
  }
  .staff-app .report-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin:20px 0}
  .staff-app .report-stat{background:var(--season-card,#f4faf6);border:1px solid var(--season-border,#dce7df);border-radius:16px;padding:16px}
  .staff-app .report-stat small,.staff-app .report-stat strong{display:block}
  .staff-app .report-stat strong{font-size:24px;color:var(--brand-teal);margin-top:8px}
  .staff-app .report-filters{margin-top:18px}
  .staff-app .report-filters .formgrid,.staff-app .report-filters .actions{flex-basis:100%}
${presentationThemeCss}${staffBrandCss}${staffDepthCss}${accountMenuCss}`;

export function applyStaffTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.body.dataset.theme = theme;
  const landscape = document.getElementById("staff-landscape");
  landscape.hidden = theme === "classic";
  if (!landscape.hidden) landscape.src = "/static/theme-"+theme+".webp";
  document.getElementById("staff-mascot").src = "/static/balen-gucci-relax.webp";
}

// Keep the selected tab visible inside the mobile rail without moving the page.
export function installStaffNavigation(){
 const historyButton=document.querySelector('.staff-build-version');
 if(historyButton)historyButton.onclick=()=>{
   const panel=document.getElementById('staff-history');
   panel.showModal();
   panel.scrollTop=0;
 };
 const account=document.querySelector('.account-menu');
 if(account&&!account.dataset.dismissReady){account.dataset.dismissReady='1';document.addEventListener('click',event=>{if(account.open&&!account.contains(event.target))account.open=false;});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&account.open){account.open=false;account.querySelector('summary')?.focus();}});}
 const nav=document.querySelector('.app-header .primary-nav');if(!nav||nav.dataset.railReady)return;nav.dataset.railReady='1';
 const align=()=>{const current=nav.querySelector('[aria-current="page"]');if(!current||nav.scrollWidth<=nav.clientWidth)return;const a=current.getBoundingClientRect(),r=nav.getBoundingClientRect();nav.scrollLeft+=a.left-r.left-(nav.clientWidth-a.width)/2;};
 new MutationObserver(align).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']});
 addEventListener('resize',align);requestAnimationFrame(align);
}
