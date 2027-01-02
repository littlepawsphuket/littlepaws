import {familyInvite,showFamilyInvite} from './family_invite.mjs';
import {timelineSignupAccount} from './customer_portal_auth.mjs';
import {publishedReports,careReportCss,careReportCard} from './care_report_card.mjs';
import {familyFeed,familyNavigation,familyCss,familyPath,stayFamilySql} from './family_timeline.mjs';
import {mountMedals,medalCss} from './medal_ui.mjs';
import {petMilestones,journeyPanel,medalShortcut,routeCss} from './stay_journey.mjs';
import {installTimelineVideos,timelineVideoCss} from './timeline_video.mjs';
import {timelineClicks} from './business_tracking.mjs';
import {missingLevels,missingReactionButton} from './missing_reaction.mjs';
import {installMissingReaction} from './missing_reaction_ui.mjs';
import {activityShareButton,installActivityShare} from './activity_share.mjs';
import {timelinePersonalContext,timelineMemoryPhoto,timelineMilestones,timelineReadStamp} from './timeline_personal.mjs';
import {activityIcon,timelineFootprint} from './activity_icons.mjs';
import {installRequiredIndicators} from './required_fields.mjs';
import {installCustomerReveal} from './customer_scroll_reveal.mjs';
import {familyGuestRoute} from './rewards/family_guest.mjs';
import {linkExpiryDisplay} from './link_expiry_display.mjs';
import {installTimelineJourney} from './timeline_journey.mjs';
import {diaryHeadlines,nextDiaryHeadline,installDiaryHeadline} from './diary_headlines.mjs';
import {installTimelineDelight} from './timeline_delight_ui.mjs';
import {journalParts,journalCss} from './timeline_journal.mjs';
import {installTimelineJournal} from './timeline_journal_ui.mjs';
import {storedArchive} from './portable_archive.mjs';
import {customerBrandTheme,customerBrandCss} from './customer_brand.mjs';
import {publicBookingRoute} from './public_booking_routes.mjs';
import {customerSiteRoute} from './customer_site.mjs';
import {offerRoute,offerTemplate,selectOffer} from './promotions.mjs';
import {demoTimelineRoute} from './demo_timeline.mjs';
import {timelineHeader,timelineHeaderCss} from './timeline_header.mjs';
import {profileEnabled} from './rewards/profile_auth.mjs';
import {familyProfileRoute} from './rewards/profile_routes.mjs';
import {rewardsEnabled,timelineRewards,timelineRewardsMarkup,rewardsTimelineCss,compactTimelineCss} from './rewards/timeline.mjs';
import {videoQr} from './care_video_documents.mjs';
import {eventVideos,videoResponse,videoCss} from './care_videos.mjs';
import {customerThemeCss,customerThemeAsset} from "./customer_theme.mjs";
import {eventInteractions,guardianInteraction} from "./care_interactions.mjs";
import {discussionMarkup,guardianInteractions} from "./guardian_interactions_ui.mjs";
import {interactionCss} from "./care_interactions.mjs";
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const thaiToday = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit",
});

import {installCarePhotoViewer} from "../app/static/care-gallery.js";
import {careGalleryCss} from "./care_gallery_styles.mjs";

const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; connect-src 'self'; media-src 'self' blob:; img-src 'self' blob:; font-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
};

function respond(body, status, moreHeaders = {}) {
  return new Response(body, { status, headers: { ...headers, ...moreHeaders } });
}

const missing = () => respond("Not found", 404);
import {shareExpiryHours,shareActive,activeLink,activeCondition} from './timeline_scope.mjs';
export {shareExpiryHours,shareActive};
const profileJoin = "LEFT JOIN dog_photos dp ON dp.dog_id=d.id";

const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));

const labels = {
  "ให้อาหารแล้ว": "Fed", "ให้ยาแล้ว": "Medication given", "กิจกรรมอื่น": "Other activity",
  "ทานอาหาร": "Meal", "ให้ยา": "Medication", "เดินเล่น": "Walk", "เล่น": "Play", "พักผ่อน": "Rest",
};
const defaultLabels = {food: "ให้อาหารแล้ว", medicine: "ให้ยาแล้ว", custom: "กิจกรรมอื่น"};

export function careActivityName(event,lang) {
  const label = event.activity_label || defaultLabels[event.kind] || defaultLabels.custom;
  return lang === "en" ? labels[label] || label : label;
}

export function validDogPhotoKey(key, id) {
  return typeof key === "string" && new RegExp(`^dogs/${id}(?:/[a-f0-9-]{36})?\\.jpg$`).test(key);
}

async function recordTimelineView(request,env,ctx,token,feed=null){
  if(['Purpose','Sec-Purpose'].some(name=>request.headers.get(name)?.toLowerCase().includes('prefetch')))return;
  const db=env.DB;
  let updated;
  if(feed){
    // Recheck the live roster and all tokens at write time, including on filtered family pages.
    try{
      updated=await db.prepare(`INSERT INTO care_family_views(stay_id,view_count)
        SELECT s.id,1 ${activeLink} WHERE ${activeCondition} AND s.id=?
          AND (SELECT json_group_array(json_array(dog_id,token)) FROM (${stayFamilySql}))=?
        ON CONFLICT(stay_id) DO UPDATE SET view_count=view_count+1`)
        .bind(token,feed.stayId,feed.stayId,JSON.stringify(feed.pets.map(p=>[p.dog_id,p.token]))).run();
    }catch{
      // Tracking failures should not block an authorized family from reading updates.
      console.warn('family_timeline_view_unrecorded');
      return;
    }
  }else{
    updated=await db.prepare(`UPDATE care_share_links SET view_count=view_count+1
      WHERE token IN (SELECT l.token ${activeLink} WHERE ${activeCondition})`).bind(token).run();
  }
  if(updated?.meta?.changes!==1)return;
  const log=Promise.resolve().then(()=>db.prepare(`INSERT INTO business_timeline_daily VALUES(date('now','+7 hours'),'view',1)
    ON CONFLICT(day,kind) DO UPDATE SET n=n+1`).bind().run()).catch(()=>{});
  if(ctx?.waitUntil)ctx.waitUntil(log);else await log;
}

async function timeline(env, token, url, printable = false, feed = null) {
  const today = thaiToday.format(new Date());
  const day = url.searchParams.get("day") || (printable?today:"all");
  if (day !== "all" && !datePattern.test(day)) return respond("Invalid date", 400);
  const lang = url.searchParams.get("lang") === "en" ? "en" : "th";
  const en = lang === "en";
  const owner=feed?.selected[0];
  const [links, days, activities] = await env.DB.batch([
    env.DB.prepare(`SELECT s.id AS stay_id,s.customer_id,s.checkin,s.checkout,s.actual_checkout_at,s.status,d.customer_id AS dog_customer_id,d.id AS dog_id,d.name,dp.object_key,cfg.value AS expiry_hours,
        (SELECT value FROM system_settings WHERE key='theme') AS theme_value
      ${activeLink} ${profileJoin} WHERE ${activeCondition}`).bind(owner?.token||token),
    ...(feed?[]:[
    env.DB.prepare(`SELECT DISTINCT substr(e.recorded_at,1,10) AS day ${activeLink}
      JOIN care_events e ON e.stay_id=l.stay_id AND e.dog_id=l.dog_id
      WHERE ${activeCondition} AND e.customer_visible=1 ORDER BY day DESC`).bind(token),
    env.DB.prepare(`SELECT e.id,e.kind,e.activity_label,e.recorded_at,e.note,
        (SELECT group_concat(p.id) FROM care_photos p WHERE p.event_id=e.id) AS photos
      ${activeLink} JOIN care_events e ON e.stay_id=l.stay_id AND e.dog_id=l.dog_id
      WHERE ${activeCondition} AND e.customer_visible=1
      ORDER BY e.recorded_at DESC,e.id DESC`).bind(token)]),
  ]);
  const link = links.results[0];
  if(feed){
    if(!link||link.stay_id!==feed.stayId||link.dog_id!==owner.dog_id||link.customer_id!==owner.customer_id||link.dog_customer_id!==owner.customer_id)return missing();
    link.name=feed.selected.map(p=>p.dog_name).join(' & ');
  }
  const events=feed?.events||activities.results;
  const visibleDays=feed?events.map(e=>e.recorded_at.slice(0,10)):days.results.map(row=>row.day);
  if(!link)return missing();
  const roster=feed?.selected||[{dog_id:link.dog_id,token}];
  const reports=await publishedReports(env.DB,link,roster).catch(error=>{
    if(/no such table: (?:main\.)?care_home_reports/i.test(String(error)))return [];
    throw error;
  });
  const reportGroups=new Map();
  for(const report of reports){
    const key=report.end;
    visibleDays.push(key);
    const path=(printable?url.origin:'')+'/updates/'+roster.find(p=>p.dog_id===report.dogId).token;
    const markup=careReportCard(report,path,en,printable);
    reportGroups.set(key,(reportGroups.get(key)||'')+markup);
  }
  if(day!=='all'&&day!==today&&!visibleDays.includes(day))return missing();

  const ids=events.map(e=>e.id);
  const discussionIds=feed?events.flatMap(e=>e.members.map(m=>m.id)):ids;
  const combined=feed&&!feed.chosen;
  const eventRoutes=new Map(events.map(e=>[e.id,e.route]));
  const family=!printable&&link.dog_customer_id===link.customer_id;
  // Only fan out after the scoped, unexpired link and requested day are verified.
  const [rewards,access,feedback,videos,favorites,personal,achievements]=await Promise.all([
    family&&rewardsEnabled(env)?timelineRewards(env.DB,link.customer_id).catch(()=>null):null,
    family&&profileEnabled(env)?env.DB.prepare('SELECT link_token,settings FROM family_profile_access WHERE customer_id=? AND enabled=1').bind(link.customer_id).first().catch(()=>null):null,
    printable?{comments:[],hearts:[]}:eventInteractions(env.DB,discussionIds),
    eventVideos(env.DB,ids),
    family&&ids.length?loadFavorites():[],
    printable||combined?null:timelinePersonalContext(env.DB,link,today).catch(()=>null),
    family&&!combined?petMilestones(env.DB,link.customer_id,link.dog_id).catch(()=>[]):[]
  ]);
  async function loadFavorites(){
    try{return (await env.DB.prepare(`SELECT f.photo_id FROM family_photo_favorites f JOIN care_photos p ON p.id=f.photo_id WHERE f.customer_id=? AND p.event_id IN (SELECT value FROM json_each(?))`).bind(link.customer_id,JSON.stringify(ids)).all()).results.map(r=>r.photo_id);}
    catch(error){if(!/no such table/i.test(String(error)))throw error;return [];}
  }
  let familyEntry='',pickupEntry='';
  try{if(/^[A-Za-z0-9_-]{43}$/.test(access?.link_token||'')){familyEntry=`<a class="family-entry" aria-label="My Family Profile" href="/family/${access.link_token}?from=${token}&amp;lang=${lang}">${en?'My Family Profile':'โปรไฟล์ครอบครัว'}</a>`;if(link.status==='checked_in'&&link.checkout===today&&JSON.parse(access.settings||'{}').current===true)pickupEntry=`<a class="timeline-pickup-entry" href="/family/${access.link_token}?from=${token}&amp;lang=${lang}#experience-pickup">${en?'On my way to pick up':'กำลังไปรับน้อง'} →</a>`;}}catch{ /* An unavailable profile never hides the pet timeline. */ }
  let welcome='';
  if(familyEntry&&await timelineSignupAccount(env,access.link_token,token).catch(()=>null)){
    welcome=familyInvite(`/family/${access.link_token}?from=${token}&amp;lang=${lang}`,en);
  }
  const route = `/updates/${owner?.token||token}`;
  const pageRoute=feed?.path||route;
  const petQuery=feed?.chosen?'&amp;pet='+feed.chosen:'';
  const theme=customerBrandTheme;
  const photoPath = printable ? url.origin + route : route;
  const dateLabel = (value) => new Intl.DateTimeFormat(en ? "en-GB" : "th-TH", {
    dateStyle: "medium", timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
  const dayLink = (value, label) => `<a href="${pageRoute}?day=${encodeURIComponent(value)}${petQuery}&amp;lang=${lang}"
    ${value === day ? 'aria-current="page"' : ""}>${escape(label)}</a>`;
  const availableDays = [...new Set([today, ...visibleDays])].sort().reverse();
  let lastDay = "";
  const milestones=printable?new Map():timelineMilestones(events,lang);
  const journal=printable?null:journalParts({events:events.map(e=>({...e,activity_label:(e.members?e.members.map(m=>m.name).join(' & ')+' · ':'')+careActivityName(e,lang),video_count:videos.filter(v=>v.event_id===e.id).length})),link,route,lang,day,favorites,personal,photoRoute:p=>eventRoutes.get(p.eventId)||route,profile:!combined&&validDogPhotoKey(link.object_key,link.dog_id),hearts:feedback.hearts.map(h=>h.photo_id)});
  const promotion=family&&events.length>=2?await selectOffer(env.DB,link.customer_id,rewards?.tier).catch(()=>null):null;
  const entries=[...events,...Array.from(reportGroups,([key,html])=>({recorded_at:key,html}))];
  if(reports.length)entries.sort((a,b)=>b.recorded_at.slice(0,10).localeCompare(a.recorded_at.slice(0,10))||Number(!!b.html)-Number(!!a.html));
  const cards = entries.filter(e=>!printable||day==='all'||e.recorded_at.slice(0,10)===day).map((event) => {
    const eventDay = event.recorded_at.slice(0, 10);
    const heading = eventDay !== lastDay ? (printable?`<h2>${escape(dateLabel(eventDay))}</h2>`:journal.daily.get(eventDay)||"") : "";
    lastDay = eventDay;
    if(event.html)return heading+(printable?event.html:`<section class="lp-report-day" data-journal-entry-day="${event.recorded_at}"${day!=='all'&&day!==event.recorded_at?' hidden':''}>${event.html}</section>`);
    const eventRoute=event.route||route;
    const mediaPath=feed?(printable?url.origin:'')+eventRoute:photoPath;
    const names=event.members?.map(m=>escape(m.name)).join(' &amp; ');
    const label = careActivityName(event,lang);
    const photos = (event.photos || "").split(",").filter((id) => /^\d+$/.test(id));
    return `${heading}<article${printable?'':' class="journal-event" data-journal-entry-day="'+eventDay+'"'+(day!=='all'&&day!==eventDay?' hidden':'') } id="event-${event.id}"${printable?'':' data-reading-stamp="'+timelineReadStamp(event,videos.filter(v=>v.event_id===event.id))+'"'}>${printable?'':timelineFootprint()}<h3><time>${escape(event.recorded_at.slice(11, 16))}</time>
      ${printable?escape(label):'<span class="journal-event-title">'+activityIcon(event)+'<span>'+escape(label)+'</span></span>'}</h3>${names?'<strong class="family-names">'+names+'</strong>':''}${milestones.get(event.id)||''}<p>${escape(event.note)}</p>
      <div class="photos${printable ? "" : " care-media-gallery"}" data-count="${photos.length}">${photos.map((id) => {
        const image = `<img loading="${printable ? "eager" : "lazy"}" src="${mediaPath}/photos/${id}" alt="${en ? "Activity photo" : "รูปกิจกรรม"}">`;
        const liked=feedback.hearts.some(heart=>heart.photo_id===Number(id));
        return printable ? image : `<div class="care-photo-tile"><a href="${mediaPath}/photos/${id}" data-care-photo data-label="${escape(label)}" data-caption="${escape(event.recorded_at.slice(11,16)+' · '+event.note)}" aria-haspopup="dialog">${image}</a><button type="button" class="care-heart" data-photo="${id}" aria-pressed="${liked}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg><span>${liked?(en?'Loved · 1':'ส่งหัวใจแล้ว · 1'):(en?'Send love':'ส่งหัวใจ')}</span></button></div>`;
      }).join("")}</div>${videos.filter(video=>video.event_id===event.id).length ? `<div class="care-video-gallery">${videos.filter(video=>video.event_id===event.id).map(video=>{
        const videoUrl=mediaPath+'/videos/'+video.id,poster=video.poster_key?videoUrl+'/poster.jpg':null;
        const label=(en?'Activity video':'วิดีโอกิจกรรม')+' · '+Math.ceil(video.duration_ms/1000)+(en?' sec':' วินาที');
        return printable ? `<div class="care-video-tile">${poster?`<img src="${poster}" alt="${label}" style="max-width:100%;max-height:65mm;border-radius:12px">`:''}<p>▶ ${label}</p><a href="${url.origin+eventRoute}?day=all&amp;lang=${lang}#event-${event.id}">${videoQr(url.origin+eventRoute+'?day=all&lang='+lang+'#event-'+event.id)}${en?'Open timeline to watch':'เปิดไทม์ไลน์เพื่อดูวิดีโอ'}</a></div>`
          : `<div class="care-video-tile"><video controls playsinline preload="none" aria-label="${label}" ${poster?`data-poster="${poster}"`:''}><source src="${videoUrl}" type="${video.mime}"></video><div class="clip-info"><p>▶ ${label}</p><button type="button" class="care-heart care-video-heart" data-video="${video.id}" aria-pressed="${!!video.hearted}" aria-label="${en?'Send love to this video':'ส่งหัวใจให้วิดีโอนี้'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg><span>${video.hearted?(en?'Loved · 1':'ส่งหัวใจแล้ว · 1'):(en?'Send love':'ส่งหัวใจ')}</span></button></div><a href="${videoUrl}" target="_blank" rel="noopener noreferrer">${en?'Open video if it does not play':'เปิดวิดีโอ หากอุปกรณ์นี้เล่นไม่ได้'}</a></div>`;
      }).join('')}</div>`:''}${printable ? "" : `<div class="journal-social-actions">${missingReactionButton(event.id,feedback.comments.filter(c=>c.event_id===event.id),en)}${activityShareButton().replace('SHARE_LABEL',en?'Share':'แชร์').replace('SHARE_OPTIONS',en?'Sharing options':'ตัวเลือกการแชร์')}</div><p class="journal-social-status" data-social-status role="status"></p><details class="journal-discussion"><summary>${en?'Comments':'ความคิดเห็น'}${event.members?.length>1?' · '+escape(event.members.find(m=>m.id===event.id).name):''} · ${feedback.comments.filter(c=>c.event_id===event.id&&!c.parent_id).length}</summary>${discussionMarkup(feedback.comments.filter(comment=>comment.event_id===event.id),event.id,eventRoute,lang)}</details>${(event.members||[]).filter(m=>m.id!==event.id).map(m=>`<details class="journal-discussion"><summary>${en?'Comments':'ความคิดเห็น'} · ${escape(m.name)}</summary>${discussionMarkup(feedback.comments.filter(c=>c.event_id===m.id),m.id,m.route,lang)}</details>`).join('')}`}</article>`;
  }).join("");
  const expiryHours = link.expiry_hours === null ? 48 : Number(link.expiry_hours);
  const hours = Number.isInteger(expiryHours) ? expiryHours : 48;
  const title = combined?(en?"Family timeline":"ไทม์ไลน์ครอบครัว"):en ? "Activity timeline" : "ไทม์ไลน์กิจกรรม";
  const profile = !combined&&validDogPhotoKey(link.object_key,link.dog_id)
    ? `<img class="profile" src="${photoPath}/profile.jpg" alt="" width="80" height="80">` : "";
  const pdf = env.BROWSER && env.PUBLIC_ORIGIN === url.origin
    ? `<a href="${pageRoute}/timeline.pdf?day=${encodeURIComponent(day)}${petQuery}&amp;lang=${lang}">${en ? "Download PDF" : "ดาวน์โหลด PDF"}</a>` : "";
  const controls = printable ? "" : `<nav id="journal-days" class="journal-days" aria-label="${en ? "Choose a day" : "เลือกวัน"}">
    ${dayLink("all", en ? "All days" : "ทั้งหมด")}
    ${availableDays.map((value) => dayLink(value, value === today ? (en ? "Today" : "วันนี้") : dateLabel(value))).join("")}</nav>`;
  const html = `<!doctype html><html lang="${lang}"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>${printable ? "" : escape(link.name)+" - "}${title} · Little Paws</title>
    <style>
    @font-face{font-family:"Little Paws Sukhumvit";src:url("${photoPath}/font.woff2") format("woff2");font-display:swap}
    ${videoCss}
    body{margin:0;background:#f2f7f3;color:#203c30;font:1rem/1.5 "Little Paws Sukhumvit","Sukhumvit Set",system-ui,sans-serif}
    main{max-width:52rem;margin:auto;padding:1.15rem}header,article{background:#fff;border:1px solid #c9ded2;border-radius:1rem;padding:1rem}
    .profile-heading{display:flex;align-items:center;gap:.85rem;margin-top:.65rem}
    .profile{flex:none;width:5rem;height:5rem;object-fit:cover;border-radius:50%}
    h1,h3{margin:.25rem 0;overflow-wrap:anywhere}nav{display:flex;gap:.4rem;overflow:auto;padding:.65rem 0}
    h1{font-size:clamp(1.5rem,5vw,2rem);line-height:1.25}.section-label{color:#155747}
    a{color:#155747}nav a{flex:none;padding:.45rem .75rem;border-radius:2rem;background:#fff;text-decoration:none}
    a[aria-current]{color:#fff;background:#155747}article{margin-bottom:.6rem}
    time{background:#e3f2e9;padding:.2rem .5rem;border-radius:.75rem}
    article p{white-space:pre-wrap;overflow-wrap:anywhere}.photos{display:flex;gap:.5rem;flex-wrap:wrap}
    .photos img{width:min(100%,22rem);height:auto;border-radius:.9rem;object-fit:contain}footer{padding:1rem 0}
    .viewer-links{display:flex;flex-wrap:wrap;gap:1rem;margin-top:.6rem}
    @page{size:A4;margin:10mm}
    @media print{
      body{font-size:16pt;print-color-adjust:exact}
      main{padding:0}header,article{break-inside:avoid-page}
      h2{break-after:avoid-page}h1{font-size:26pt}
      .photos img{width:auto;max-width:100%;height:auto;max-height:115mm}
    }
    ${printable ? "" : careGalleryCss+interactionCss+customerThemeCss(theme)+(rewards?rewardsTimelineCss:"")+compactTimelineCss+timelineHeaderCss+customerBrandCss+journalCss+timelineVideoCss+routeCss+medalCss}
    ${feed?familyCss:""}${reports.length?careReportCss:""}</style><body${printable?'':' data-journal data-customer-brand data-theme="'+theme+'"'}${rewards?.theme?' class="rewards-'+(rewards.tier==='vip'?'vip':'member')+'-timeline"':''}><main>${printable ? `<header><strong>Little Paws Homestay Phuket</strong><div class="profile-heading">${profile}<div><span class="section-label">${title}</span><h1>${escape(link.name)}</h1></div></div></header>` : timelineHeader({name:link.name,profile,route,pageRoute,petQuery,language:lang,day,pdf:pdf?`<a href="#journal-keepsake">${en?"Save memories":"เก็บความทรงจำ"}</a>`:"",familyEntry,pickupEntry,rewards,medalEntry:family?medalShortcut(lang,achievements[0]?.medals):''})+(feed?familyNavigation(feed,escape,en):"")+journal.reading+journal.review+timelineRewardsMarkup(rewards?{...rewards,badge:false,welcome:false}:null,lang)}${printable?"":journal.cover+journeyPanel(link,today,lang,achievements[0]?.medals)+journal.story}${controls}
    ${cards}${offerTemplate(promotion,en)}${printable?(cards?"":`<p>${en?"No activities yet.":"ยังไม่มีกิจกรรม"}</p>`):`<p data-journal-empty${entries.some(e=>day==='all'||e.recorded_at.slice(0,10)===day)?' hidden':''}>${en?"No activities yet.":"ยังไม่มีกิจกรรม"}</p>`}
    ${printable?"":journal.end.replace('<div class="journal-actions">','<div class="journal-actions">'+pdf)+journal.manifest}
    ${hours === 0 ? '' : `<footer>${linkExpiryDisplay(hours,en ? "en" : "th")}</footer>`}
    </main>${welcome}${printable ? "" : `<script src="${route}/gallery.js?v=family-v14" defer></script>`}</body></html>`;
  return respond(html, 200, {"Content-Type": "text/html; charset=utf-8", "Content-Language": lang});
}

async function timelinePdf(env, token, url, feed=null) {
  if (!env.BROWSER || env.PUBLIC_ORIGIN !== url.origin || url.protocol !== "https:") return missing();
  const view = await timeline(env, token, url, true, feed);
  if (view.status !== 200) return view;
  const pdf = await env.BROWSER.quickAction("pdf", {
    html: await view.text(),
    pdfOptions: {format:"a4", printBackground:true, preferCSSPageSize:true, displayHeaderFooter:false},
  });
  if (!pdf.ok || !pdf.headers.get("Content-Type")?.toLowerCase().startsWith("application/pdf")) {
    await pdf.body?.cancel();
    return respond("PDF temporarily unavailable", 503);
  }
  const active = await env.DB.prepare(`SELECT 1 ${activeLink} WHERE ${activeCondition}`).bind(token).first();
  if (!active || (feed&&await familyPath((await env.DB.prepare(stayFamilySql).bind(feed.stayId).all()).results)!==feed.path)) {
    await pdf.body?.cancel();
    return missing();
  }
  return respond(pdf.body, 200, {
    "Content-Type":"application/pdf",
    "Content-Disposition":'attachment; filename="little-paws-timeline.pdf"',
    "Content-Language": view.headers.get("Content-Language"),
  });
}

export function validCarePhotoKey(key, id) {
  return typeof key === "string" && (/^care\/[1-9]\d*\.jpg$/.test(key) ||
    /^care\/uploads\/[a-f0-9-]{36}\.jpg$/.test(key));
}

async function photo(env, token, id) {
  const row = await env.DB.prepare(`SELECT p.object_key ${activeLink}
    JOIN care_events e ON e.stay_id=l.stay_id AND e.dog_id=l.dog_id
    JOIN care_photos p ON p.event_id=e.id
    WHERE ${activeCondition} AND e.customer_visible=1 AND p.id=?`).bind(token, id).first();
  if (!validCarePhotoKey(row?.object_key,id)) return missing();
  const object = await env.MEDIA.get(row.object_key);
  return object ? respond(object.body, 200, {"Content-Type": "image/jpeg"}) : missing();
}

async function profilePhoto(env, token) {
  const row = await env.DB.prepare(`SELECT d.id AS dog_id,dp.object_key
    ${activeLink} ${profileJoin} WHERE ${activeCondition}`).bind(token).first();
  if (!validDogPhotoKey(row?.object_key,row?.dog_id)) return missing();
  const object = await env.MEDIA.get(row.object_key);
  return object ? respond(object.body, 200, {"Content-Type": "image/jpeg"}) : missing();
}

async function documentFont(env, token) {
  const active = await env.DB.prepare(`SELECT 1 ${activeLink} WHERE ${activeCondition}`).bind(token).first();
  if (!active) return missing();
  const object = await env.MEDIA.get("brand/sukhumvit-set.woff2");
  if (!object) return missing();
  if (object.size > 512*1024) {
    await object.body?.cancel?.();
    return missing();
  }
  return respond(object.body,200,{"Content-Type":"font/woff2"});
}

async function galleryScript(env, token) {
  const active = await env.DB.prepare(`SELECT 1 ${activeLink} WHERE ${activeCondition}`).bind(token).first();
  return active ? respond(`(${showFamilyInvite.toString()})();(${timelineClicks.toString()})();(${installTimelineVideos.toString()})();(${installDiaryHeadline.toString()})(${JSON.stringify(diaryHeadlines)},${nextDiaryHeadline.toString()});(${installTimelineJourney.toString()})();(()=>{const host=document.querySelector('.paw-medals'),source=document.querySelector('#journal-sources');if(!host||!source){
 const b=document.querySelector('.timeline-medals');
 if(b)b.onclick=()=>{
  const d=document.createElement('dialog'),msg=document.createElement('p'),close=document.createElement('button'),en=document.documentElement.lang==='en';
  d.className='lp-collection';msg.textContent=en?'Medals unavailable. Please refresh and try again.':'ยังโหลดเหรียญไม่ได้ กรุณารีเฟรชแล้วลองอีกครั้ง';
  close.textContent=en?'Close':'ปิด';close.onclick=()=>d.close();d.onclose=()=>d.remove();d.append(msg,close);document.body.append(d);d.showModal();
 };
}else (${mountMedals.toString()})(host,{name:source.dataset.name,medals:JSON.parse(host.dataset.medals)},document.querySelector('img.profile')?.src||(source.dataset.demo?source.dataset.cover:''));})();(${installCustomerReveal.toString()})();(${installCarePhotoViewer.toString()})();(${guardianInteractions.toString()})(${JSON.stringify(missingLevels)});(${installTimelineJournal.toString()})(${storedArchive.toString()});(${installTimelineDelight.toString()})();(${installRequiredIndicators.toString()})();(${installMissingReaction.toString()})(${JSON.stringify(missingLevels)});(${installActivityShare.toString()})();`,200,{"Content-Type":"text/javascript; charset=utf-8"}) : missing();
}

export default {
  async fetch(request, env, ctx) {

    const url = new URL(request.url);
    if(url.hostname==='www.littlepawsphuket.com')return new Response(null,{status:['GET','HEAD'].includes(request.method)?308:405,headers:{Location:'https://littlepawsphuket.com'+url.pathname+url.search,'Cache-Control':'private, no-store'}});
    if(url.pathname.startsWith('/offers/'))return offerRoute(request,env);
    if(url.pathname==='/demo/timeline'||url.pathname.startsWith('/demo/timeline/'))return demoTimelineRoute(request,env);
    if(url.pathname==='/'||url.pathname==='/robots.txt'||url.pathname==='/sitemap.xml'||url.pathname==='/login'||url.pathname==='/me'||url.pathname.startsWith('/auth/')||url.pathname.startsWith('/activate/')||url.pathname.startsWith('/site/'))return customerSiteRoute(request,env);
    if(url.pathname==='/book'||url.pathname.startsWith('/book/'))return publicBookingRoute(request,env);
    if(url.pathname.startsWith('/family-visit/'))return familyGuestRoute(request,env);
    if(url.pathname==='/family'||url.pathname.startsWith('/family/'))return familyProfileRoute(request,env);
    const path = url.pathname.split("/");
    const token = path[2];
    if (path[1] !== "updates" || !tokenPattern.test(token || "")) return missing();
    try {
      if(path[3]==='together' && request.method==='GET' && /^[a-f0-9]{64}$/.test(path[4])){
        const pdf=path.length===6&&path[5]==='timeline.pdf';
        if(!pdf&&path.length!==5)return missing();
        const page=new URL(url);
        if(pdf)page.pathname=page.pathname.slice(0,-'/timeline.pdf'.length);
        const feed=await familyFeed(env,page,token,shareActive);
        if(!feed)return missing();
        if(pdf)return await timelinePdf(env,token,page,feed);
        const response=await timeline(env,token,page,false,feed);
        if(response.ok)await recordTimelineView(request,env,ctx,token,feed);
        return response;
      }
      if(path.length===5&&path[3]==='count'&&['pdf','share','review'].includes(path[4])){
        if(request.method!=='POST'||request.headers.get('Origin')!==url.origin)return missing();
        await env.DB.prepare(`INSERT INTO business_timeline_daily(day,kind,n)
          SELECT date('now','+7 hours'),?,1 ${activeLink} WHERE ${activeCondition}
          ON CONFLICT(day,kind) DO UPDATE SET n=n+1`).bind(path[4],token).run();
        return new Response(null,{status:204});
      }
      if(path.length===4 && path[3]==="interactions") {
        const json=(body,status=200)=>respond(JSON.stringify(body),status,{"Content-Type":"application/json; charset=utf-8"});
        if(request.method==="GET") {
          const id=Number(url.searchParams.get("event"));
          if(!Number.isSafeInteger(id) || id<1)return missing();
          const allowed=await env.DB.prepare(`SELECT e.id ${activeLink} JOIN care_events e ON e.stay_id=l.stay_id AND e.dog_id=l.dog_id
            WHERE ${activeCondition} AND e.id=? AND e.customer_visible=1`).bind(token,id).first();
          return allowed ? json({comments:(await eventInteractions(env.DB,[id])).comments}) : missing();
        }
        if(request.method!=="POST")return respond("Method not allowed",405,{Allow:"GET, POST"});
        if(request.headers.get("Origin")!==url.origin)return json({status:"invalid_origin"},403);
        if(request.headers.get("Content-Type")?.split(";",1)[0].trim().toLowerCase()!=="application/json")return json({status:"invalid"},415);
        const reader=request.body?.getReader();if(!reader)return json({status:"invalid"},400);
        const chunks=[];let size=0;
        try {for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return json({status:"invalid"},413);}chunks.push(value);}}finally{reader.releaseLock();}
        const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
        let form;try{form=JSON.parse(new TextDecoder().decode(bytes));}catch{return json({status:"invalid"},400);}
        if(!form || typeof form!=="object" || Array.isArray(form))return json({status:"invalid"},400);
        const result=await guardianInteraction(env.DB,token,form,shareActive);
        return json(result,{saved:200,invalid:400,not_found:404,rate_limited:429,conflict:409}[result.status] || 400);
      }
      if((path.length===5 || path.length===6) && path[3]==='videos' && /^\d+$/.test(path[4]) && (path.length===5 || path[5]==='poster.jpg')){
        if(!['GET','HEAD'].includes(request.method))return respond('Method not allowed',405);
        const id=Number(path[4]);if(!Number.isSafeInteger(id)||id<1)return missing();
        const row=await env.DB.prepare(`SELECT v.* ${activeLink}
          JOIN care_events e ON e.stay_id=l.stay_id AND e.dog_id=l.dog_id JOIN care_videos v ON v.event_id=e.id
          WHERE ${activeCondition} AND e.customer_visible=1 AND v.id=?`).bind(token,id).first();
        return row && env.MEDIA ? videoResponse(env.MEDIA,row,request,path.length===6,true,true) : missing();
      }
      if (request.method !== "GET") return respond("Method not allowed", 405, {Allow:"GET"});
      if (path.length === 3) {
        const page = await timeline(env, token, url);
        if(page.ok)await recordTimelineView(request,env,ctx,token);
        return page;
      }
      if(path.length===5 && path[3]==="theme"){
        const active=await env.DB.prepare(`SELECT 1 ${activeLink} WHERE ${activeCondition}`).bind(token).first();
        if(!active)return missing();const asset=await customerThemeAsset(path[4],env);
        return asset ? respond(asset.bytes,200,{"Content-Type":asset.type}) : missing();
      }
      if(path.length===6&&path[3]==='memories'&&path[4]==='photos'&&/^\d+$/.test(path[5])){
        const id=Number(path[5]);if(!Number.isSafeInteger(id)||id<1||!env.MEDIA)return missing();
        const current=await env.DB.prepare(`SELECT s.id AS stay_id,s.customer_id,s.checkin,s.status,d.id AS dog_id,d.customer_id AS dog_customer_id ${activeLink} WHERE ${activeCondition}`).bind(token).first();if(!current)return missing();
        const row=await timelineMemoryPhoto(env.DB,current,id);if(!validCarePhotoKey(row?.object_key,id))return missing();const object=await env.MEDIA.get(row.object_key);return object?respond(object.body,200,{'Content-Type':'image/jpeg'}):missing();
      }
      if (path.length === 4 && path[3] === "timeline.pdf") return await timelinePdf(env, token, url);
      if (path.length === 4 && path[3] === "profile.jpg") return await profilePhoto(env, token);
      if (path.length === 4 && path[3] === "font.woff2") return await documentFont(env, token);
      if (path.length === 4 && path[3] === "gallery.js") return await galleryScript(env, token);
      if (path.length === 5 && path[3] === "photos" && /^\d+$/.test(path[4])) {
        const id = Number(path[4]);
        if (Number.isSafeInteger(id) && id > 0) return await photo(env, token, id);
      }
      return missing();
    } catch {
      return respond("Temporarily unavailable", 503);
    }
  },
};
