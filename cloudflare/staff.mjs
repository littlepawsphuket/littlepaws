import {cancelBooking} from './booking_cancel.mjs';
import {reportEditor,saveCareSummary,checkinPreferences} from './staff_care_reports.mjs';
import {staffInbox,dismissNotices} from './staff_notifications.mjs';
import {optimizeVideo} from './video_renditions.mjs';
import videoCompressor from './video_compress_generated.mjs';
import {arrivalDaySql,arrivalTimeSql,pickupDaySql,pickupTimeSql} from './pickup_schedule.mjs';
import {googleEnabled,googleSession,createGoogleChallenge,finishGoogleLogin,logoutGoogle,isGoogleCookie} from './staff_google_auth.mjs';
import {staffGooglePrivacy,staffGooglePage} from './staff_google_pages.mjs';
import {googleUserAdmin} from './staff_google_admin.mjs';
import {customerAdvanceRoute} from './customer_advance_routes.mjs';
import {dailyCareRoute} from './daily_care.mjs';
import {careBatchTargets,copyCareEvent} from './care_batch.mjs';
import {writeBookingExtra,addStayExtra,correctStayExtra} from './booking_extras.mjs';
import {staffFamilyExperience} from './family_experience_staff.mjs';
import {purgeExpiredPublicDrafts} from './public_booking_cleanup.mjs';
import {publicIntakeDetail,publicIntakePhoto,reviewPublicIntake} from './public_booking_admin.mjs';
import {pendingCustomerRequests,reviewCustomerRequest,customerRequestDetail} from './customer_booking.mjs';
import {reconcileFinancialRefunds} from './rewards/hooks.mjs';
import {customerRewards} from './rewards/staff_customer.mjs';
import {serviceRewardsEnabled,queueServiceRewards,scheduledRewards,newCustomerRewards} from './rewards/hooks.mjs';
import {isRewardsRoute,rewardsRoute} from './rewards/routes.mjs';
import {rewardsEnabled} from './rewards/timeline.mjs';
import {processExpirations} from './stay_pass/lifecycle.mjs';
import {linkedPassBooking,bookingPassPreview,checkInPassBooking} from './stay_pass/checkin.mjs';
import {isStayPassRoute,stayPassRoute,stayPassEnabled,bookingWritesEnabled,checkoutWritesEnabled,extensionWritesEnabled} from './stay_pass/routes.mjs';
import {videoLimit,addCareVideo,saveVideoPoster,removeCareVideo,staffVideo,videoResponse} from './care_videos.mjs';
import {staffCommentMutation,staffReply,markCareCommentsRead} from "./care_interactions.mjs";
import {stayCardDogs} from "./card_dogs.mjs";
import { recordStayPayment, stayBalance, authorizedStaff } from "./stay_payments.mjs";
import { validDay, pendingBookings, validCalendarRange, bookingCalendar, bookingDetails, receiveBookingDeposit, deleteBookingDeposit } from "./bookings.mjs";
import { listCoupons, couponDetails, saveCoupon, archiveCoupon } from "./coupon_admin.mjs";
import { addCarePhoto, removeCarePhoto } from "./care_media.mjs";
import { careEditorData, staffTimeline, staffCarePhoto, manageTimelineLink, writeCareEvent, timelineOrigin, createCheckinTimelineLinks } from "./care_staff.mjs";
import { exportCare } from "./care_exports.mjs";
import { exportDocument } from "./document_exports.mjs";
import { dashboardFinance } from "./dashboard_finance.mjs";
import { dashboardOverview } from "./dashboard.mjs";
import {promotionStaff} from './promotion_staff.mjs';
import { staffAsset } from "./staff_assets.mjs";
import {recordDesk,reviewAlert} from "./business_tracking.mjs";
import {reportFilters,makeReport,reportChoices} from "./reports.mjs";
import {exportReport} from "./report_exports.mjs";
import { ledgerBodyLimit, ledgerChoices, ledgerList, saveLedgerEntry, deleteLedgerEntry } from "./ledger.mjs";
import { staySummary, checkoutState } from "./stay_summary.mjs";
import { stayHistory } from "./stay_history.mjs";
import { removeStayPayment, cancelStay, recordStayRefund } from "./stay_payments.mjs";
import { checkInBooking, checkInDirect, previewDirectStay, previewCheckInCoupon, checkInTerms } from "./check_in.mjs";
import { saveBooking, archiveBooking, bookingRates } from "./booking_writes.mjs";
import { customerDirectoryOptions, searchCustomers, bookingOwners, bookingDogs, customerDetails, saveCustomer, archiveCustomer } from "./customers.mjs";
import { dogPhoto, saveDogPhoto, photoLimit } from "./dog_photos.mjs";
import { saveDog, archiveDog } from "./dogs.mjs";
import {breedDirectory,saveBreed} from './dog_breeds.mjs';
import {selectedTheme,systemSettings,saveSystemSetting,writeHoliday} from "./system_settings.mjs";
import { outstandingPage } from "./staff_ui.mjs";
import {accountDetails,userDirectory,saveUser,saveProfile,changePassword,userPhoto,saveUserPhoto,recheckIn} from './staff_users.mjs';
import {quoteStayExtension,extendStay} from './stay_extensions.mjs';
import {readPickupEstimate,savePickupSchedule,refundReview,recordPickupRefund} from './early_pickup.mjs';
import {editStay,saveStayExam} from './stay_edits.mjs';
import {cloudSnapshot,backupMedia} from './cloud_backup.mjs';
import {manualPage,guideImages} from './manual.mjs';
import {uiLanguage} from './ui_locale.mjs';
import {accessEmail} from './access_identity.mjs';

// Release switch baked into the Staff Worker. A rollback must ignore live write flags.
const pickupWritesEnabledInBuild = true;

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {status, headers: JSON_HEADERS});
}

export function careStaffRoute(path,method){
 if(path==='/'||/^\/static\/[a-zA-Z0-9._-]+$/.test(path))return method==='GET'||method==='HEAD';
 if(/^\/api\/account(?:\/(profile|photo))?$/.test(path))return true;
 if(['/api/daily-care','/api/family-experience','/api/care/notifications','/api/care/batch-targets'].includes(path))return true;
 if(/^\/api\/customers\/\d+\/dogs\/\d+\/photo$/.test(path))return method==='GET'||method==='HEAD';
 return /^\/api\/stays\/\d+\/dogs\/\d+\/timeline(?:\/(?:events|photos|videos)(?:\/|$).*)?$/.test(path)&&!path.endsWith('/export.png')&&!path.endsWith('/export.pdf');
}

async function authorizedUser(env, ctx, request) {
  const session=await googleSession(env,request);if(session)return session;
  if(env.STAFF_LOGIN_ORIGIN===new URL(request.url).origin&&!ctx?.access)return null;
  // Preserve the existing Access identity as the recovery path during rollout.
  if (!env.ACCESS_AUDIENCE || ctx?.access?.aud !== env.ACCESS_AUDIENCE) {
    console.warn('staff_access_denied', {reason: !env.ACCESS_AUDIENCE ? 'audience_unconfigured' : !ctx?.access ? 'trusted_context_missing' : 'audience_mismatch'});
    return null;
  }
  const identity = await ctx.access.getIdentity();
  const email = await accessEmail(request, env, identity);
  if (!email) {
    console.warn('staff_access_denied', {reason: 'identity_email_missing'});
    return null;
  }
  const user = await env.DB.prepare(`SELECT u.id,u.display_name,u.is_admin,u.session_version,u.needs_password,a.email FROM staff_access_identities a
    JOIN app_users u ON u.id=a.user_id WHERE a.email=? AND u.active=1`)
    .bind(email).first();
  if (!user) console.warn('staff_access_denied', {reason: 'active_mapping_missing'});
  return user;
}

async function boundedBody(request, limit) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const buffer = new Uint8Array(limit);
  let size = 0;
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      if (size + value.byteLength > buffer.length) {
        await reader.cancel();
        return null;
      }
      buffer.set(value, size);
      size += value.byteLength;
    }
    return buffer.subarray(0, size);
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

async function smallJson(request, limit = 2048) {
  const bytes = await boundedBody(request, limit);
  if (!bytes) return null;
  try {
    const data = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes));
    return data && !Array.isArray(data) && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

function trackDesk(ctx,...args){
  const task=recordDesk(...args);
  if(ctx?.waitUntil)ctx.waitUntil(task);
  else return task;
}
async function checkout(db, stayId, user, env,ctx) {
  if (!Number.isSafeInteger(stayId) || stayId < 1) return json({status: "invalid"}, 400);
  const [change, lookup] = await db.batch([
    db.prepare(`UPDATE stays SET status='completed',actual_checkout_at=?
      WHERE id=? AND status='checked_in' AND cancelled_at IS NULL AND ${authorizedStaff}`)
      .bind(new Date().toISOString(), stayId, user.id, user.email),
    db.prepare(`SELECT status,cancelled_at,(${authorizedStaff}) AS authorized FROM stays WHERE id=?`)
      .bind(user.id,user.email,stayId),
  ]);
  const stay = lookup.results[0];
  if (!stay) return json({status: "not_found"}, 404);
  if (!stay.authorized) return json({status: "forbidden"}, 403);
  if (change.meta.changes === 1 || (stay.status === "completed" && !stay.cancelled_at)) {
    if(change.meta.changes===1)await trackDesk(ctx,db,"out",stayId,user);
    await queueServiceRewards(env,{stayId},user,ctx);
    return json({status: "completed"});
  }
  return json({status: "not_checked_in"}, 409);
}

async function privateFile(request, env, receiptMatch) {
  if (!["GET", "HEAD"].includes(request.method)) return json({error: "method_not_allowed"}, 405);
  const headers = new Headers(JSON_HEADERS);
  let key = "payment/payment-qr.jpg";
  headers.set("Content-Type", "image/jpeg");
  if (receiptMatch) {
    const id = Number(receiptMatch[1]);
    if (!Number.isSafeInteger(id) || id < 1) return json({error: "not_found"}, 404);
    const row = await env.DB.prepare("SELECT receipt FROM transactions WHERE id=?").bind(id).first();
    const name = row?.receipt;
    if (!name || name === "." || name === ".." || /[/\\\u0000-\u001f\u007f]/.test(name)) {
      return json({error: "not_found"}, 404);
    }
    key = `receipts/${name}`;
    headers.set("Content-Type", "application/octet-stream");
    headers.set("Content-Disposition", `attachment; filename="receipt-${id}"`);
    const extension = /\.(pdf|png|jpe?g|webp)$/i.exec(name)?.[0];
    if (extension) headers.set("Content-Disposition", `attachment; filename="receipt-${id}${extension}"`);
  }
  if (!env.MEDIA) return json({error: "temporarily_unavailable"}, 503);
  const head = request.method === "HEAD";
  const object = head ? await env.MEDIA.head(key) : await env.MEDIA.get(key);
  if (!object) return json({error: "not_found"}, 404);
  return new Response(head ? null : object.body, {headers});
}

export default {
  async scheduled(event,env){
    try{await purgeExpiredPublicDrafts(env);}catch{console.warn('public_draft_cleanup_deferred');}
    try{await scheduledRewards(env);}catch{console.warn('rewards_schedule_deferred');}
    if(!stayPassEnabled(env)||env.STAY_PASS_LIFECYCLE_WRITES!=='1'||env.STAY_PASS_AUTO_EXPIRY!=='1')return;
    const id=Number(env.STAY_PASS_EXPIRY_ACTOR_ID);if(!Number.isSafeInteger(id)||id<1)return;
    const actor=await env.DB.prepare('SELECT u.id,a.email FROM app_users u JOIN staff_access_identities a ON a.user_id=u.id WHERE u.id=? AND u.active=1 AND u.is_admin=1 ORDER BY a.email LIMIT 1').bind(id).first();
    if(actor)await processExpirations(env.DB,actor,new Date(event.scheduledTime));
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if(url.pathname==='/auth/privacy'&&request.method==='GET')return staffGooglePrivacy(uiLanguage(url));
    if(url.pathname==='/auth/brand.png'&&['GET','HEAD'].includes(request.method))return staffAsset(request,'little-paws-logo.png',env);
    if(['/login','/auth/google','/auth/logout'].includes(url.pathname)){
      const enabled=googleEnabled(env,request);
      if(url.pathname==='/login'&&request.method==='GET'){
        const challenge=enabled?await createGoogleChallenge(env,request):null;
        if(enabled&&!challenge)return new Response(uiLanguage(url)==='en'?'Too many sign-in attempts. Please wait a minute.':'ลองเข้าสู่ระบบหลายครั้ง กรุณารอ 1 นาทีแล้วลองใหม่',{status:429,headers:{'Cache-Control':'no-store','Retry-After':'60','Content-Type':'text/plain; charset=utf-8'}});
        const response=staffGooglePage({clientId:enabled?env.STAFF_GOOGLE_CLIENT_ID:'',nonce:challenge?.nonce||'',configured:!!challenge,lang:uiLanguage(url)});
        if(challenge)response.headers.append('Set-Cookie',challenge.cookie);return response;
      }
      if(url.pathname==='/auth/google'&&request.method==='POST'){
        if(!enabled)return json({status:'not_configured'},503);
        if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);
        if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({status:'invalid'},415);
        const body=await smallJson(request,20000);if(!body)return json({status:'invalid'},400);
        const result=await finishGoogleLogin(env,request,body);const {cookie,clearChallenge,...publicResult}=result;const response=json(publicResult,result.status==='signed_in'?200:result.status==='rate_limited'?429:401);if(cookie)response.headers.append('Set-Cookie',cookie);if(clearChallenge)response.headers.append('Set-Cookie',clearChallenge);return response;
      }
      if(url.pathname==='/auth/logout'){
        if(request.method==='GET'){if(!enabled||!isGoogleCookie(request))return new Response(null,{status:303,headers:{Location:'/cdn-cgi/access/logout','Cache-Control':'no-store'}});return staffGooglePage({logout:true,lang:uiLanguage(url)});}
        if(request.method==='POST'&&enabled){const cookie=await logoutGoogle(env,request);return cookie?new Response(null,{status:303,headers:{Location:'/login','Set-Cookie':cookie,'Cache-Control':'no-store'}}):json({status:'invalid_origin'},403);}
      }return json({status:'method_not_allowed'},405);
    }
    const googleUsers=url.pathname==='/api/staff-google/users';
    const match = /^\/api\/stays\/(\d+)\/(payments|check-out)$/.exec(url.pathname);
    const depositMatch = /^\/api\/bookings\/(\d+)\/deposits(?:\/(\d+))?$/.exec(url.pathname);
    const dogMatch = /^\/api\/customers\/(\d+)\/dogs(?:\/(\d+))?$/.exec(url.pathname);
    const customerMatch = /^\/api\/customers\/(\d+)(?:\/dogs\/(\d+)\/photo)?$/.exec(url.pathname);
    const careExportMatch = /^\/api\/stays\/(\d+)\/dogs\/(\d+)\/timeline\/export\.(html|pdf|png)$/.exec(url.pathname);
    const videoReadMatch=/^\/api\/stays\/(\d+)\/dogs\/(\d+)\/timeline\/videos\/(\d+)(\/poster\.jpg)?$/.exec(url.pathname);
    const videoWriteMatch=/^\/api\/stays\/(\d+)\/dogs\/(\d+)\/timeline\/events\/(\d+)\/videos(?:\/(\d+)(\/poster)?)?$/.exec(url.pathname);
    const careMediaMatch = /^\/api\/stays\/(\d+)\/dogs\/(\d+)\/timeline\/events\/(\d+)\/photos(?:\/(\d+))?$/.exec(url.pathname);
    const extraMatch=/^\/api\/(bookings|stays)\/(\d+)\/extras$/.exec(url.pathname);
    const dailyCare=url.pathname==='/api/daily-care';
    const familyExperienceRoute=url.pathname==='/api/family-experience';
    const batchTargetsRoute=url.pathname==='/api/care/batch-targets';
    const careNotificationRoute = url.pathname === "/api/care/notifications";
    const timelineMatch = /^\/api\/stays\/(\d+)\/dogs\/(\d+)\/timeline(?:\/photos\/(\d+))?$/.exec(url.pathname);
    const pickupEstimateMatch=/^\/api\/stays\/(\d+)\/pickup-estimate$/.exec(url.pathname);
    const extensionMatch = /^\/api\/stays\/(\d+)\/extension(?:\/(quote))?$/.exec(url.pathname);
    const staySummaryMatch = /^\/api\/stays\/(\d+)$/.exec(url.pathname);
    const documentMatch = /^\/api\/documents\/(booking|deposit|stay|receipt)\/(\d+)(?:\/(\d+))?\.(html|pdf|png)$/.exec(url.pathname);
    const couponMatch = /^\/api\/coupons(?:\/(\d+))?$/.exec(url.pathname);
    const directCheckIn = url.pathname === "/api/stays/check-in";
    const couponPreview = url.pathname === "/api/stays/check-in/coupon";
    const directPreview = url.pathname === "/api/stays/check-in/preview";
    const checkInMatch = /^\/api\/bookings\/(\d+)\/check-in$/.exec(url.pathname);
    const bookingMatch = /^\/api\/bookings\/(\d+)$/.exec(url.pathname);
    const receiptMatch = /^\/api\/receipts\/(\d+)$/.exec(url.pathname);
    const isFile = receiptMatch || url.pathname === "/api/payment-qr.jpg";
    const settings = url.pathname === "/api/settings";
    const requestRoute=/^\/api\/booking-requests(?:\/((?:new-)?\d+)(?:\/photo\/([a-f0-9]{32}))?)?$/.exec(url.pathname);
    const breedsRoute=url.pathname==='/api/settings/breeds';
    const holidayMatch = /^\/api\/settings\/holidays(?:\/(\d+))?$/.exec(url.pathname);
    const history = url.pathname === "/api/stays/history";
    const stayChangeMatch = /^\/api\/stays\/(\d+)\/(cancel|refund|payments\/(\d+))$/.exec(url.pathname);
    const ledgerMatch = /^\/api\/transactions(?:\/(new|\d+))?$/.exec(url.pathname);
    const assetMatch = /^\/static\/([a-zA-Z0-9._-]+)$/.exec(url.pathname);
    const cancellation=/^\/api\/bookings\/(\d+)\/cancel$/.exec(url.pathname);
    const advanceRoute=/^\/api\/customer-advances\/\d+(?:\/(?:targets|quote|commit|cancelled\/\d+))?$/.test(url.pathname);
    const overview = url.pathname === "/api/dashboard";
    const reportMatch = /^\/api\/reports\/(occupancy|reservations|retention|quality|engagement|packages|loyalty|workload|seasons|alerts|monthly|overview|services|advances|expenses|forecast|families|benefits|closing|finance|balances|boarding|coupons|customers)(?:\.(html|pdf|png|xlsx))?$/.exec(url.pathname);
    const userMatch = /^\/api\/users(?:\/(\d+))?$/.exec(url.pathname);
    const accountMatch = /^\/api\/account(?:\/(profile|password|photo))?$/.exec(url.pathname);
    const reopenMatch = /^\/api\/stays\/(\d+)\/recheck-in$/.exec(url.pathname);
    const backupRoute=['/api/backup/optimize-video','/api/backup/snapshot','/api/backup/media'].includes(url.pathname);
    const manualMatch=/^\/api\/manual\/(?:(usage|backup)\.html|images\/([a-z]+)\.webp)$/.exec(url.pathname);
    const promotionRoute=url.pathname==='/api/promotions'||url.pathname.startsWith('/api/promotions/');
    if (!promotionRoute && !googleUsers && !cancellation && !advanceRoute && !dailyCare && !batchTargetsRoute && !extraMatch && !familyExperienceRoute && !requestRoute && !breedsRoute && !isRewardsRoute(url.pathname) && !isStayPassRoute(url.pathname) && !videoReadMatch && !videoWriteMatch && !careNotificationRoute && !backupRoute && !manualMatch && !userMatch && !accountMatch && !reopenMatch && !match && !stayChangeMatch && !depositMatch && !dogMatch && !customerMatch && !bookingMatch && !checkInMatch && !couponMatch && !documentMatch && !directCheckIn && !directPreview && !couponPreview && !pickupEstimateMatch && !extensionMatch && !staySummaryMatch && !timelineMatch && !careMediaMatch && !careExportMatch && !isFile && !settings && !holidayMatch && !history && !ledgerMatch && !assetMatch && !overview && !reportMatch && !["/", "/api/account", "/api/dashboard/finance", "/api/customers", "/api/bookings", "/api/bookings/rates", "/api/bookings/calendar", "/api/bookings/pending", "/api/stays/outstanding", "/api/stays/current"].includes(url.pathname)) return json({error: "not_found"}, 404);
    try {
      const user = await authorizedUser(env, ctx, request);
      if (!user){if((googleEnabled(env,request)||url.origin===env.STAFF_LOGIN_ORIGIN)&&request.method==='GET'&&url.pathname==='/')return new Response(null,{status:303,headers:{Location:'/login','Cache-Control':'no-store'}});return json({error:'access_required'},googleEnabled(env,request)?401:403);}
      if(user.care_only&&!careStaffRoute(url.pathname,request.method))return json({error:'care_role_required'},403);
      if(googleUsers){if(!user.is_admin)return json({status:'forbidden'},403);if(request.method==='GET')return json({...await googleUserAdmin(env.DB,user),configured:env.STAFF_GOOGLE_LOGIN==='1'&&/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(env.STAFF_GOOGLE_CLIENT_ID||'')});if(request.method!=='POST')return json({status:'method_not_allowed'},405);if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({status:'invalid'},415);const input=await smallJson(request,8192);if(!input)return json({status:'invalid'},400);const result=await googleUserAdmin(env.DB,user,input);return json(result,result.status==='saved'?200:result.status==='forbidden'?403:409);}
      if (user.needs_password && !accountMatch && !assetMatch && url.pathname!=='/') return json({error:'password_change_required'},403);
      if(promotionRoute)return await promotionStaff(request,env,user);
      if(extraMatch){if(request.method!=='POST')return json({status:'method_not_allowed'},405);if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({status:'invalid'},415);const form=await smallJson(request,160000);if(!form)return json({status:'invalid'},400);const result=await (extraMatch[1]==='stays'?(form.action==='add'?addStayExtra:correctStayExtra):writeBookingExtra)(env.DB,Number(extraMatch[2]),form,user);return json(result,{saved:200,invalid:400,not_found:404,conflict:409,booking_closed:409,payment_exceeds:409}[result.status]||409);}
      if(cancellation){
        if(request.method!=='POST')return json({},405);
        if(!user.is_admin||request.headers.get('Origin')!==url.origin)return json({},403);
        if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({},415);
        const bookingId=Number(cancellation[1]);
        const status=await cancelBooking(env.DB,bookingId,user,await request.json().catch(()=>null));
        if(status===200)await queueServiceRewards(env,{bookingId},user,ctx);
        return json({cancelled:status===200},status);
      }
      if(advanceRoute)return customerAdvanceRoute(request,env,user,source=>queueServiceRewards(env,source,user,ctx));
      if(dailyCare)return dailyCareRoute(request,env,user);
      if(familyExperienceRoute)return staffFamilyExperience(request,env,user);
      if(requestRoute){
        if(request.method==='GET'&&requestRoute[2]){if(!requestRoute[1].startsWith('new-'))return json({status:'not_found'},404);const photo=await publicIntakePhoto(env,Number(requestRoute[1].slice(4)),requestRoute[2]);return photo?new Response(photo.body,{headers:{...JSON_HEADERS,'Content-Type':'image/jpeg'}}):json({status:'not_found'},404);}
        if(request.method==='GET'&&requestRoute[1]){const result=await (requestRoute[1].startsWith('new-')?publicIntakeDetail:customerRequestDetail)(env.DB,Number(requestRoute[1].replace('new-','')));return result?json(result):json({status:'not_found'},404);}
        if(request.method==='GET'&&!requestRoute[1])return json({...await pendingCustomerRequests(env.DB,{showFinance:!!user.is_admin,after:Number(url.searchParams.get('after')||0)}),public_booking_url:new URL('/book',env.TIMELINE_ORIGIN).href});
        if(request.method!=='POST'||!requestRoute[1])return json({status:'method_not_allowed'},405);
        if(!user.is_admin)return json({status:'forbidden'},403);
        if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);
        if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({status:'invalid'},415);
        const form=await smallJson(request,4096);if(!form)return json({status:'invalid'},400);
        const result=requestRoute[1].startsWith('new-')?await reviewPublicIntake(env,Number(requestRoute[1].slice(4)),form,user):await reviewCustomerRequest(env.DB,Number(requestRoute[1]),form,user,rewardsEnabled(env));
        return json(result,{saved:200,warning:200,price_changed:200,access_ready:200,existing_customer_review_required:200,not_found:404,forbidden:403}[result.status]||409);
      }
      if(breedsRoute){
        if(request.method==='GET')return json({breeds:await breedDirectory(env.DB,{inactive:user.is_admin&&url.searchParams.get('all')==='1'})});
        if(request.method!=='POST')return json({status:'method_not_allowed'},405);
        if(!user.is_admin)return json({status:'forbidden'},403);
        if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);
        if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({status:'invalid'},415);
        const body=await smallJson(request,8192);if(!body)return json({status:'invalid'},400);
        const result=await saveBreed(env.DB,body,user);return json(result,{saved:200,conflict:409,forbidden:403}[result.status]||400);
      }
      if(isRewardsRoute(url.pathname))return rewardsRoute(request,env,user,{theme:url.pathname==='/rewards'?await selectedTheme(env.DB):undefined,lang:uiLanguage(url),displayName:user.display_name});
      if(isStayPassRoute(url.pathname))return stayPassRoute(request,env,user,{ctx,theme:url.pathname==='/stay-pass'?await selectedTheme(env.DB):undefined,lang:uiLanguage(url)});
      if(backupRoute){
        if(!user.is_admin)return json({error:'admin_required'},403);
        if(url.pathname==='/api/backup/optimize-video')return await optimizeVideo(request,env,json,boundedBody);
        if(url.pathname.endsWith('/media')){
          if(request.method!=='GET')return json({error:'method_not_allowed'},405);
          const object=await backupMedia(env,url.searchParams.get('key'));
          return object ? new Response(object.body,{headers:{...JSON_HEADERS,'Content-Type':'application/octet-stream'}})
            : json({error:'not_found'},404);
        }
        if(request.method!=='POST')return json({error:'method_not_allowed'},405);
        if(request.headers.get('Origin')!==url.origin)return json({error:'invalid_origin'},403);
        const snapshot=await cloudSnapshot(env.DB);
        const stillAdmin=await authorizedUser(env,ctx,request);
        if(!stillAdmin?.is_admin)return json({error:'admin_required'},403);
        return json(snapshot,snapshot.error ? 413 : 200);
      }
      if(manualMatch){
        if(request.method!=='GET')return json({error:'method_not_allowed'},405);
        if(manualMatch[1])return manualPage(manualMatch[1]);
        if(!guideImages.includes(manualMatch[2]))return json({error:'not_found'},404);
        const object=await env.MEDIA.get('manual/'+manualMatch[2]+'.webp');
        return object ? new Response(object.body,{headers:{...JSON_HEADERS,'Content-Type':'image/webp'}}) : json({error:'not_found'},404);
      }
      if (userMatch || accountMatch || reopenMatch) {
        if (userMatch && !user.is_admin) return json({error:'admin_required'},403);
        const id=userMatch?.[1] ? Number(userMatch[1]) : reopenMatch ? Number(reopenMatch[1]) : null;
        if (id!==null && (!Number.isSafeInteger(id) || id<1)) return json({status:'not_found'},404);
        const action=accountMatch?.[1];
        if (request.method==='GET') {
          if (reopenMatch || (action && action!=='photo')) return json({error:'method_not_allowed'},405);
          if (userMatch) return id===null ? json({users:await userDirectory(env.DB,user)}) : json({error:'method_not_allowed'},405);
          if (action==='photo') {
            const photo=await userPhoto(env,user);
            return photo ? new Response(photo.body,{headers:{...JSON_HEADERS,'Content-Type':'image/jpeg'}}) : json({error:'not_found'},404);
          }
          const account=await accountDetails(env.DB,user.id);return json({...account,displayName:user.display_name,isAdmin:!!user.is_admin,authMethod:user.auth_method||'access',email:user.google_email||account.email,needs_password:user.auth_method==='google'?0:account.needs_password});
        }
        const expected=userMatch ? (id===null ? 'POST' : 'PUT') : reopenMatch ? 'POST' : action==='photo' && request.method==='DELETE' ? 'DELETE' : 'PUT';
        if (request.method!==expected || (accountMatch && !action)) return json({error:'method_not_allowed'},405);
        if (request.headers.get('Origin')!==url.origin) return json({error:'invalid_origin'},403);
        const type=request.headers.get('Content-Type')?.split(';',1)[0].trim().toLowerCase();
        let result;
        if (action==='photo') {
          if (request.method!=='DELETE' && type!=='image/jpeg') return json({error:'invalid_content_type'},415);
          const bytes=request.method==='DELETE' ? null : await boundedBody(request,photoLimit);
          if (request.method!=='DELETE' && !bytes) return json({status:'invalid_size'},413);
          result={status:await saveUserPhoto(env,bytes,user)};
        } else {
          if (type!=='application/json') return json({error:'invalid_content_type'},415);
          const form=await smallJson(request,8192);
          if (!form) return json({status:'invalid'},400);
          result=userMatch ? await saveUser(env.DB,id,form,user) : {status:reopenMatch ? await recheckIn(env.DB,id,form,user)
            : action==='profile' ? await saveProfile(env.DB,form,user) : await changePassword(env.DB,form,user)};
        }
        return json(result,{saved:200,invalid:400,invalid_credentials:401,forbidden:403,not_found:404,
          conflict:409,duplicate:409,last_admin:409,rate_limited:429}[result.status] || 400);
      }
      if(pickupEstimateMatch){
        const id=Number(pickupEstimateMatch[1]),refund=url.searchParams.has('booking');
        const bookingId=Number(url.searchParams.get('booking'));
        // Keep operational dates, balances and the ledger readable during a write pause.
        const writesPaused = !pickupWritesEnabledInBuild || env.STAFF_PICKUP_WRITES_PAUSED==='1';
        if(writesPaused){
          if(request.method==='POST')return json({status:'writes_paused'},409);
          if(refund)return json({status:'manual_review'});
        }

        if(request.method==='POST'){
          if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);
          if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({status:'invalid_content_type'},415);
          const form=await smallJson(request,2048);if(!form)return json({status:'invalid'},400);
          const result=refund?await recordPickupRefund(env.DB,id,{...form,bookingId},user):await savePickupSchedule(env.DB,id,form,user);
          if(refund&&result.status==='saved'&&!result.replayed)await queueServiceRewards(env,{stayId:id},user,ctx);
          return json(result,result.status==='saved'?200:409);
        }
        if(request.method!=='GET')return json({status:'method_not_allowed'},405);
        const result=refund?await refundReview(env.DB,id,bookingId,user):await readPickupEstimate(env.DB,id,url.searchParams.get('day'),url.searchParams.get('time'),user);
        return json(writesPaused?{...result,can_schedule:false}:result,result.status==='not_found'?404:200);
      }
      if(extensionMatch){
        if(request.method!=='POST')return json({status:'method_not_allowed'},405);
        if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);
        if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({status:'invalid_content_type'},415);
        const form=await smallJson(request,8192);if(!form)return json({status:'invalid'},400);
        const result=await (extensionMatch[2] ? quoteStayExtension : extendStay)(env.DB,Number(extensionMatch[1]),form,user);
        if(!extensionMatch[2]&&result.status==='saved'&&!result.schedule_only)await queueServiceRewards(env,{stayId:Number(extensionMatch[1])},user,ctx);
        return json(result,{ready:200,saved:200,not_found:404,invalid:400}[result.status]||409);
      }
      if(staySummaryMatch && request.method==='PUT'){
        const id=Number(staySummaryMatch[1]);
        if(!Number.isSafeInteger(id)||id<1)return json({status:'not_found'},404);
        if(request.headers.get('Origin')!==url.origin)return json({error:'invalid_origin'},403);
        if(request.headers.get('Content-Type')?.split(';',1)[0].trim().toLowerCase()!=='application/json')return json({error:'invalid_content_type'},415);
        const form=await smallJson(request,32768);if(!form)return json({status:'invalid'},400);
        if(form.action==='save_exam'){
          const result=await saveStayExam(env.DB,id,form,user);
          return json(result,{saved:200,invalid:400,conflict:409}[result.status]);
        }
        const result=await editStay(env.DB,id,form,user);
        if(result.status==='saved')await queueServiceRewards(env,{stayId:id},user,ctx);
        return json(result,{saved:200,warning:409,invalid:400,not_found:404,stay_closed:409,conflict:409,
          pickup_price_review:409,reward_review_required:409,payment_exceeds:422,coupon_invalid:400,coupon_unavailable:422,coupon_minimum:422,coupon_exceeds:422}[result.status] || 400);
      }
      if (reportMatch?.[1]==='alerts'&&!reportMatch[2]&&request.method==='POST'){
        if(!user.is_admin||request.headers.get('Origin')!==url.origin)return json({error:'forbidden'},403);
        const key=url.searchParams.get('review')||'';
        return await reviewAlert(env.DB,key,user)?json({ok:true}):json({error:'invalid'},400);
      }
      if (reportMatch) {
        if (!user.is_admin) return json({error:"admin_required"},403);
        if (request.method !== "GET") return json({error:"method_not_allowed"},405);
        const filters = reportFilters(url.searchParams);
        if (!filters) return json({error:"invalid_filters"},400);
        filters.actor=user;
        const [report,choices] = await Promise.all([
          makeReport(env.DB,reportMatch[1],filters),
          reportMatch[2] ? null : reportChoices(env.DB,reportMatch[1])
        ]);
        if (report.error) return json(reportMatch[2] ? {error:report.error} : {report,choices},422);
        return reportMatch[2] ? await exportReport(env,report,reportMatch[2]) : json({report,choices});
      }
      if(['activity-compress-v1.js','activity-compress-v2.js','activity-compress-v3.js'].includes(assetMatch?.[1])&&['GET','HEAD'].includes(request.method)){
        return new Response(request.method==='HEAD'?null:videoCompressor,{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff'}});
      }
      if (assetMatch) return staffAsset(request,assetMatch[1],env);
      if (ledgerMatch) {
        const raw = ledgerMatch[1];
        const id = raw && raw !== "new" ? Number(raw) : null;
        if (id !== null && (!Number.isSafeInteger(id) || id<1)) return json({error:"not_found"},404);
        if (request.method === "GET") {
          const page = raw ? await ledgerChoices(env.DB,id) : await ledgerList(env.DB,url.searchParams);
          return page ? json(page) : json({error:raw ? "not_found" : "invalid_search"},raw ? 404 : 400);
        }
        if (!(id === null ? raw !== "new" && request.method === "POST" : ["PUT","DELETE"].includes(request.method))) {
          return json({error:"method_not_allowed"},405);
        }
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"},403);
        const contentType = request.headers.get("Content-Type") || "";
        let result;
        if (contentType.split(";",1)[0].trim().toLowerCase() === "application/json") {
          const form = await smallJson(request,16384);
          if (!form) return json({status:"invalid"},400);
          result = request.method === "DELETE" ? await deleteLedgerEntry(env,id,form.revision,user)
            : await saveLedgerEntry(env,id,form,null,user);
        } else if (request.method !== "DELETE" && /^multipart\/form-data;/i.test(contentType)) {
          const bytes = await boundedBody(request,ledgerBodyLimit);
          if (!bytes) return json({status:"invalid_size"},413);
          let data, form;
          try {
            data = await new Response(bytes,{headers:{"Content-Type":contentType}}).formData();
            const rawEntry = data.get("entry");
            if (typeof rawEntry !== "string" || rawEntry.length>16384) return json({status:"invalid"},400);
            form = JSON.parse(rawEntry);
          } catch { return json({status:"invalid"},400); }
          if (!form || Array.isArray(form) || typeof form !== "object") return json({status:"invalid"},400);
          result = await saveLedgerEntry(env,id,form,data.get("receipt"),user);
        } else return json({error:"invalid_content_type"},415);
        if(["created","saved"].includes(result.status))await reconcileFinancialRefunds(env,user);
        return json(result,{created:201,saved:200,deleted:200,invalid:400,invalid_receipt:400,
          not_found:404,conflict:409,storage_unavailable:503}[result.status]);
      }
      if (stayChangeMatch) {
        const stayId = Number(stayChangeMatch[1]);
        const action = stayChangeMatch[2];
        const paymentId = stayChangeMatch[3] === undefined ? null : Number(stayChangeMatch[3]);
        if (![stayId,paymentId ?? 1].every((id) => Number.isSafeInteger(id) && id > 0)) return json({error:"not_found"},404);
        if (request.method !== (paymentId === null ? "POST" : "DELETE")) return json({error:"method_not_allowed"},405);
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"},403);
        if (request.headers.get("Content-Type")?.split(";",1)[0].trim().toLowerCase() !== "application/json") {
          return json({error:"invalid_content_type"},415);
        }
        const form = await smallJson(request,8192);
        if (!form) return json({status:"invalid"},400);
        let status;
        try{status = paymentId !== null ? await removeStayPayment(env.DB,stayId,paymentId,form,user)
          : action === "cancel" ? await cancelStay(env.DB,stayId,form,user)
          : await recordStayRefund(env.DB,stayId,form,user);}catch(error){
          if(/rewards_.*locked|stay_pass_.*locked/.test(String(error)))status='reward_review_required';else throw error;
        }
        if(["deleted","cancelled","duplicate","saved"].includes(status))await queueServiceRewards(env,{stayId},user,ctx);
        return json({status},{deleted:200,cancelled:200,duplicate:200,saved:201,invalid:400,forbidden:403,
          not_found:404,conflict:409,stay_closed:409,reward_review_required:409,refund_exceeded:422}[status]);
      }
      if (settings || holidayMatch) {
        if (!user.is_admin) return json({error:"admin_required"},403);
        if (settings && request.method === "GET") return json(await systemSettings(env.DB));
        const id = holidayMatch?.[1] ? Number(holidayMatch[1]) : null;
        if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return json({error:"not_found"},404);
        const methods = settings ? ["PUT"] : id === null ? ["POST"] : ["PUT","DELETE"];
        if (!methods.includes(request.method)) return json({error:"method_not_allowed"},405);
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"},403);
        if (request.headers.get("Content-Type")?.split(";",1)[0].trim().toLowerCase() !== "application/json") {
          return json({error:"invalid_content_type"},415);
        }
        const data = await smallJson(request,262144);
        if (!data) return json({status:"invalid"},400);
        const status = settings ? await saveSystemSetting(env.DB,data,user)
          : await writeHoliday(env.DB,id,data,user,request.method);
        return json({status},{saved:200,invalid:400,conflict:409}[status]);
      }
      if (isFile) return await privateFile(request, env, receiptMatch);
      if (careExportMatch) {
        if (request.method !== "GET") return json({error:"method_not_allowed"},405);
        if (request.headers.get("Sec-Fetch-Site") === "cross-site") return json({error:"invalid_origin"},403);
        const [,rawStay,rawDog,format] = careExportMatch;
        const stayId = Number(rawStay), dogId = Number(rawDog);
        if (![stayId,dogId].every((id) => Number.isSafeInteger(id) && id > 0)) return json({error:"not_found"},404);
        const day = url.searchParams.get("day") || new Intl.DateTimeFormat("en-CA",{
          timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",day:"2-digit",
        }).format(new Date());
        if (day !== "all" && !validDay(day)) return json({error:"invalid_day"},400);
        const lang = url.searchParams.get("lang") === "en" ? "en" : "th";
        return await exportCare(env,stayId,dogId,{day,lang,format});
      }
      if (documentMatch) {
        if (request.method !== "GET") return json({error:"method_not_allowed"},405);
        if (request.headers.get("Sec-Fetch-Site") === "cross-site") return json({error:"invalid_origin"},403);
        const [,kind,rawId,rawPayment,format] = documentMatch;
        const id = Number(rawId);
        const paymentId = rawPayment ? Number(rawPayment) : null;
        if (![id,paymentId ?? 1].every((value) => Number.isSafeInteger(value) && value>0) ||
            (["deposit","receipt"].includes(kind)) !== (paymentId !== null)) return json({error:"not_found"},404);
        const lang = url.searchParams.get("lang") === "en" ? "en" : "th";
        return await exportDocument(env,{kind,id,paymentId,format,lang});
      }
      if(videoReadMatch){
        if(!['GET','HEAD'].includes(request.method))return json({error:'method_not_allowed'},405);
        const [stayId,dogId,videoId]=videoReadMatch.slice(1,4).map(Number);
        if(![stayId,dogId,videoId].every(id=>Number.isSafeInteger(id)&&id>0))return json({error:'not_found'},404);
        const row=await staffVideo(env.DB,{stayId,dogId,videoId});
        return row && env.MEDIA ? videoResponse(env.MEDIA,row,request,Boolean(videoReadMatch[4])) : json({error:'not_found'},404);
      }
      if(videoWriteMatch){
        if(request.headers.get('Origin')!==url.origin)return json({error:'invalid_origin'},403);
        if(!env.MEDIA)return json({error:'temporarily_unavailable'},503);
        const [stayId,dogId,eventId,videoId]=videoWriteMatch.slice(1,5).map(v=>v===undefined?null:Number(v));
        if(![stayId,dogId,eventId,videoId??1].every(id=>Number.isSafeInteger(id)&&id>0))return json({error:'not_found'},404);
        const scope={stayId,dogId,eventId,videoId};let result;
        if(videoId===null && request.method==='POST'){
          if(!['video/mp4','video/quicktime','application/octet-stream'].includes(request.headers.get('Content-Type')))return json({status:'invalid_video'},415);
          result=await addCareVideo(env.DB,env.MEDIA,scope,user,request);
        }else if(videoWriteMatch[5] && request.method==='POST'){
          if(request.headers.get('Content-Type')!=='image/jpeg')return json({status:'invalid'},415);
          const bytes=await boundedBody(request,photoLimit);if(!bytes)return json({status:'invalid_size'},413);
          result={status:await saveVideoPoster(env.DB,env.MEDIA,scope,user,bytes,request.headers.get('X-Event-Revision'))};
        }else if(videoId!==null && !videoWriteMatch[5] && request.method==='DELETE'){
          if(request.headers.get('Content-Type')?.split(';',1)[0]!=='application/json')return json({status:'invalid'},415);
          const form=await smallJson(request);if(!form)return json({status:'invalid'},400);
          result={status:await removeCareVideo(env.DB,env.MEDIA,scope,user,form)};
        }else return json({error:'method_not_allowed'},405);
        return json(result,{saved:200,invalid:400,invalid_video:415,invalid_size:413,too_long:422,conflict:409,upload_failed:503}[result.status]||400);
      }
      if (careMediaMatch) {
        const [stayId,dogId,eventId,photoId] = careMediaMatch.slice(1).map((value) => value === undefined ? null : Number(value));
        if (![stayId,dogId,eventId,photoId ?? 1].every((id) => Number.isSafeInteger(id) && id > 0)) return json({error:"not_found"},404);
        if (request.method !== (photoId === null ? "POST" : "DELETE")) return json({error:"method_not_allowed"},405);
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"},403);
        if (!env.MEDIA) return json({error:"temporarily_unavailable"},503);
        const scope = {stayId,dogId,eventId,photoId};
        let status;
        if (photoId === null) {
          if (request.headers.get("Content-Type") !== "image/jpeg") return json({error:"invalid_content_type"},415);
          const bytes = await boundedBody(request,photoLimit);
          if (!bytes) return json({error:"invalid_size"},413);
          status = await addCarePhoto(env.DB,env.MEDIA,scope,user,bytes,
            request.headers.get("X-Event-Revision"),request.headers.get("X-Upload-Key"));
        } else {
          if (request.headers.get("Content-Type")?.split(";",1)[0].trim().toLowerCase() !== "application/json") {
            return json({error:"invalid_content_type"},415);
          }
          const form = await smallJson(request);
          if (!form) return json({status:"invalid"},400);
          status = await removeCarePhoto(env.DB,env.MEDIA,scope,user,form);
        }
        return json({status},{saved:200,invalid:400,conflict:409}[status]);
      }
      if(batchTargetsRoute){if(request.method!=='GET')return json({error:'method_not_allowed'},405);return json(await careBatchTargets(env.DB,user));}
      if(careNotificationRoute){
        if(request.method==='GET')return json(await staffInbox(env.DB,user,url.searchParams.get('summary')==='1'));
        if(request.method!=='POST')return json({error:'method_not_allowed'},405);
        if(request.headers.get('Origin')!==url.origin)return json({error:'invalid_origin'},403);
        if(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'invalid'},415);
        return await dismissNotices(env.DB,user,await smallJson(request))?json({status:'saved'}):json({error:'invalid'},400);
      }
      if (timelineMatch) {
        const [stayId,dogId,photoId] = timelineMatch.slice(1).map((value) => value === undefined ? null : Number(value));
        if (![stayId,dogId,photoId ?? 1].every((value) => Number.isSafeInteger(value) && value > 0)) {
          return json({error:"not_found"},404);
        }
        const origin = timelineOrigin(env.TIMELINE_ORIGIN);
        const view=url.searchParams.get('view');
        const careForm=view==='going-home'||view==='pet-preferences';
        if (request.method === "GET") {
          if (photoId !== null) {
            if (!env.MEDIA) return json({error:"temporarily_unavailable"},503);
            const photo = await staffCarePhoto(env.DB,env.MEDIA,stayId,dogId,photoId);
            return photo ? new Response(photo.body,{headers:{...JSON_HEADERS,"Content-Type":"image/jpeg"}})
              : json({error:"not_found"},404);
          }
          if(careForm){
            const data=await reportEditor(env.DB,stayId,dogId,user,view,uiLanguage(url),origin);
            return json(data,data.status==='ready'?200:data.status==='invalid'?400:404);
          }
          const day = url.searchParams.get("day");
          const beforeAt = url.searchParams.get("before_at");
          const beforeId = Number(url.searchParams.get("before_id"));
          if ((day !== null && !validDay(day)) ||
              (beforeAt !== null && (beforeAt.length > 60 || !Number.isFinite(Date.parse(beforeAt)) ||
                !Number.isSafeInteger(beforeId) || beforeId < 1))) return json({error:"invalid_search"},400);
          const focused=url.searchParams.has("event_id") ? Number(url.searchParams.get("event_id")) : null;
          if(focused!==null && (!Number.isSafeInteger(focused)||focused<1))return json({error:"invalid_search"},400);
          if(url.searchParams.get("view")==="editor" && !url.searchParams.has("preview") && focused===null && beforeAt===null){
            const editor=await careEditorData(env.DB,stayId,dogId,user,origin);
            if(editor)return json(editor);
          }
          const timeline = await staffTimeline(env.DB,stayId,dogId,day,
            beforeAt === null ? null : {recordedAt:beforeAt,id:beforeId},origin,Number(url.searchParams.get("preview") === "1"),focused,user);
          return timeline ? json(timeline) : json({error:"not_found"},404);
        }
        if (request.method !== "POST" || photoId !== null) return json({error:"method_not_allowed"},405);
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"},403);
        if (request.headers.get("Content-Type")?.split(";",1)[0].trim().toLowerCase() !== "application/json") {
          return json({error:"invalid_content_type"},415);
        }
        const form=await smallJson(request,careForm?8192:2048);
        if(!form)return json({error:'invalid'},400);
        if(careForm){
          const result=await saveCareSummary(env.DB,stayId,dogId,user,form,view);
          return json(result,{saved:200,invalid:400,conflict:409}[result.status]);
        }
        if (form.action === "create" && !origin) return json({status:"origin_missing"},503);
        const result = ["copy-event","copy-status"].includes(form.action) ? await copyCareEvent(env.DB,env.MEDIA,stayId,dogId,form,user)
          : form.action === "read-comments" ? await markCareCommentsRead(env.DB,stayId,dogId,form,user)
          : ["edit-comment","delete-comment","like-comment"].includes(form.action) ? await staffCommentMutation(env.DB,stayId,dogId,form,user)
          : form.action === "reply-comment" ? await staffReply(env.DB,stayId,dogId,form,user)
          : ["add-event","edit-event","remove-event"].includes(form.action)
          ? await writeCareEvent(env.DB,env.MEDIA,stayId,dogId,form,user)
          : await manageTimelineLink(env.DB,stayId,dogId,form,user);
        const payload = typeof result === "string" ? {status:result} : result;
        return json(payload,{saved:200,invalid:400,conflict:409,unavailable:503}[payload.status]);
      }
      if (couponMatch) {
        if (!user.is_admin) return json({error:"admin_required"},403);
        const id = couponMatch[1] ? Number(couponMatch[1]) : null;
        if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return json({error:"not_found"},404);
        if (request.method === "GET") {
          if (id !== null) {
            const coupon = await couponDetails(env.DB,id);
            return coupon ? json(coupon) : json({error:"not_found"},404);
          }
          const group = url.searchParams.get("status") || "active";
          const before = Number(url.searchParams.get("before") || Number.MAX_SAFE_INTEGER);
          if (!["active","used","expired"].includes(group) || !Number.isSafeInteger(before) || before < 1) {
            return json({error:"invalid_search"},400);
          }
          return json(await listCoupons(env.DB,group,before));
        }
        if (!(id === null ? ["POST"] : ["PUT","DELETE"]).includes(request.method)) {
          return json({error:"method_not_allowed"},405);
        }
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"},403);
        let result;
        if (request.method === "DELETE") {
          result = await archiveCoupon(env.DB,id,user);
        } else {
          if (request.headers.get("Content-Type")?.split(";",1)[0].trim().toLowerCase() !== "application/json") {
            return json({error:"invalid_content_type"},415);
          }
          const form = await smallJson(request);
          if (!form) return json({error:"invalid"},400);
          result = await saveCoupon(env.DB,id,form,user);
        }
        return json(result,{created:201,saved:200,removed:200,invalid:400,conflict:409,not_found:404}[result.status]);
      }
      if (checkInMatch || directCheckIn || directPreview || couponPreview) {
        const id = checkInMatch ? Number(checkInMatch[1]) : null;
        if (checkInMatch && (!Number.isSafeInteger(id) || id < 1)) return json({error:"not_found"},404);
        if (request.method === "GET" && !directPreview && !couponPreview) return json(checkInTerms(url.searchParams.get("lang")));
        if (request.method !== "POST") return json({error:"method_not_allowed"},405);
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"},403);
        if (request.headers.get("Content-Type")?.split(";",1)[0].trim().toLowerCase() !== "application/json") {
          return json({error:"invalid_content_type"},415);
        }
        const form = await smallJson(request, 65536);
        if (!form) return json({error:"invalid"},400);
        let passLinked=null;
        if(checkInMatch&&bookingWritesEnabled(env)&&await env.DB.prepare('SELECT 1 FROM stay_pass_booking_links WHERE booking_id=?').bind(id).first()){
          try{passLinked=await linkedPassBooking(env.DB,id,user);}catch(error){if(error.code)return json({status:error.code},403);throw error;}
        }
        const passResult=passLinked?await checkInPassBooking(env.DB,id,form,user).catch(error=>{if(error.code)return {status:error.code};throw error;}):null;
        const result = passResult || (couponPreview ? await previewCheckInCoupon(env.DB,form,user) : directPreview ? await previewDirectStay(env.DB,form,user)
          : directCheckIn ? await checkInDirect(env.DB,form,user,serviceRewardsEnabled(env)) : await checkInBooking(env.DB,id,form,user));
        if(result.status==='created'&&!result.replayed){
          const stayId=result.stayId||(id?(await env.DB.prepare('SELECT stay_id FROM appointments WHERE id=?').bind(id).first())?.stay_id:null);
          if(stayId)await trackDesk(ctx,env.DB,"in",stayId,user);
          if(stayId)try{await createCheckinTimelineLinks(env.DB,stayId,user);}catch{result.timeline_link_pending=true;}
        }
        if(["created","saved","already_checked_in"].includes(result.status))await queueServiceRewards(env,directCheckIn?{stayId:result.stayId}:{bookingId:id},user,ctx);
        return json(result, {ready:200,created:201,saved:200,invalid:400,consent_required:422,not_found:404,conflict:409,warning:409,coupon_invalid:400,
          coupon_unavailable:409,coupon_minimum:422,coupon_exceeds:422,payment_exceeds:422,already_checked_in:200,pass_timing_review_required:409,pass_not_active:409,booking_confirmation_required:409,deposit_excess_review_required:409,idempotency_conflict:409,forbidden:403}[result.status]||409);
      }
      if (request.method !== "GET" && (bookingMatch || url.pathname === "/api/bookings")) {
        const id = bookingMatch ? Number(bookingMatch[1]) : null;
        if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return json({error:"not_found"}, 404);
        if (!(id === null ? ["POST"] : ["PUT","DELETE"]).includes(request.method)) return json({error:"method_not_allowed"}, 405);
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"}, 403);
        let result;
        if (request.method === "DELETE") {
          result = await archiveBooking(env.DB, id, user);
        } else {
          if (request.headers.get("Content-Type")?.split(";",1)[0].trim().toLowerCase() !== "application/json") {
            return json({error:"invalid_content_type"}, 415);
          }
          const form = await smallJson(request, 8192);
          if (!form) return json({error:"invalid"}, 400);
          result = await saveBooking(env.DB, id, form, user,serviceRewardsEnabled(env));
          if(id&&result.status==="saved")await trackDesk(ctx,env.DB,"edit",id,user);
          if(["created","saved"].includes(result.status))await queueServiceRewards(env,{bookingId:result.id},user,ctx);
        }
        return json(result, {created:201,saved:200,removed:200,invalid:400,not_found:404,conflict:409,warning:409,reward_review_required:409}[result.status]);
      }
      if (customerMatch?.[2] && request.method === "PUT") {
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"}, 403);
        if (request.headers.get("Content-Type") !== "image/jpeg") return json({error:"invalid_content_type"}, 415);
        if (!env.MEDIA) return json({error:"temporarily_unavailable"}, 503);
        const [customerId,dogId] = customerMatch.slice(1).map(Number);
        if (![customerId,dogId].every((id) => Number.isSafeInteger(id) && id > 0)) return json({error:"not_found"}, 404);
        const bytes = await boundedBody(request, photoLimit);
        if (!bytes) return json({error:"invalid_size"}, 413);
        const status = await saveDogPhoto(env.DB, env.MEDIA, customerId, dogId, bytes, user);
        return json({status}, {saved:200,invalid:400,not_found:404}[status]);
      }
      if (dogMatch) {
        const customerId = Number(dogMatch[1]);
        const dogId = dogMatch[2] ? Number(dogMatch[2]) : null;
        if (![customerId, dogId ?? 1].every((id) => Number.isSafeInteger(id) && id > 0)) return json({error:"not_found"}, 404);
        const methods = dogId === null ? ["POST"] : ["PUT", "DELETE"];
        if (!methods.includes(request.method)) return json({error:"method_not_allowed"}, 405);
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"}, 403);
        let status;
        if (request.method === "DELETE") {
          status = await archiveDog(env.DB, customerId, dogId, user);
        } else {
          if (request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
            return json({error:"invalid_content_type"}, 415);
          }
          const form = await smallJson(request, 16384);
          if (!form) return json({error:"invalid"}, 400);
          status = await saveDog(env.DB, customerId, dogId, form, user);
        }
        return json({status}, {created:201,saved:200,archived:200,invalid:400,not_found:404}[status]);
      }
      if (request.method !== "GET" && (url.pathname === "/api/customers" || (customerMatch && !customerMatch[2]))) {
        const id = customerMatch ? Number(customerMatch[1]) : null;
        if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return json({error:"not_found"}, 404);
        const methods = id === null ? ["POST"] : ["PUT", "DELETE"];
        if (!methods.includes(request.method)) return json({error:"method_not_allowed"}, 405);
        if (request.headers.get("Origin") !== url.origin) return json({error:"invalid_origin"}, 403);
        let result;
        if (request.method === "DELETE") {
          result = await archiveCustomer(env.DB, id, user);
        } else {
          if (request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
            return json({error:"invalid_content_type"}, 415);
          }
          const form = await smallJson(request, 12288);
          if (!form) return json({error:"invalid"}, 400);
          result = await saveCustomer(env.DB, id, form, user);
          if(["created","saved"].includes(result.status))result.profile=await newCustomerRewards(env,result.id,user);
        }
        return json(result, {created:201,saved:200,archived:200,invalid:400,not_found:404}[result.status]);
      }
      if (!match && !depositMatch) {
        if (request.method !== "GET") return json({error: "method_not_allowed"}, 405);
        if (url.pathname === "/") return outstandingPage(Boolean(user.is_admin),Boolean(env.BROWSER),await selectedTheme(env.DB),user.display_name,uiLanguage(url),stayPassEnabled(env),checkoutWritesEnabled(env),extensionWritesEnabled(env),rewardsEnabled(env),serviceRewardsEnabled(env),bookingWritesEnabled(env),!!user.care_only);
        if (url.pathname === "/api/account") {
          return json({id: user.id, displayName: user.display_name, isAdmin: !!user.is_admin});
        }
        if (url.pathname === "/api/dashboard/finance") {
          if(!user.is_admin)return json({error:"admin_required"},403);
          const period = await dashboardFinance(env.DB,url.searchParams.get("from"),url.searchParams.get("to"));
          return period ? json(period) : json({error:"invalid_range"},400);
        }
        if (overview) {
          const period = await dashboardOverview(env.DB,url.searchParams.get("from"),url.searchParams.get("to"),!!user.is_admin);
          return period ? json(period) : json({error:"invalid_range"},400);
        }
        if (history) {
          const page = await stayHistory(env.DB,url.searchParams);
          return page ? json(page) : json({error:"invalid_search"},400);
        }
        if (staySummaryMatch) {
          const id = Number(staySummaryMatch[1]);
          if (!Number.isSafeInteger(id) || id < 1) return json({error:"not_found"},404);
          const summary = url.searchParams.get('view')==='checkout-state'
            ? await checkoutState(env.DB,id) : await staySummary(env.DB,id);
          return summary ? json(summary) : json({error:"not_found"},404);
        }
        if (customerMatch) {
          const id = Number(customerMatch[1]);
          if (!Number.isSafeInteger(id) || id < 1) return json({error: "not_found"}, 404);
          if (customerMatch[2]) {
            const dogId = Number(customerMatch[2]);
            if (!Number.isSafeInteger(dogId) || dogId < 1) return json({error: "not_found"}, 404);
            if (!env.MEDIA) return json({error: "temporarily_unavailable"}, 503);
            const photo = await dogPhoto(env.DB, env.MEDIA, id, dogId);
            return photo ? new Response(photo.body, {headers:{...JSON_HEADERS,"Content-Type":"image/jpeg"}})
              : json({error: "not_found"}, 404);
          }
          const offset = Number(url.searchParams.get("offset") || 0);
          if (!Number.isSafeInteger(offset) || offset < 0) return json({error: "invalid_cursor"}, 400);
          if(url.searchParams.get("view")==="booking"){
            const selection=await bookingDogs(env.DB,id);
            return selection ? json(selection) : json({error:"not_found"},404);
          }
          if(url.searchParams.get('view')==='pet-preferences')
            return json({pets:await checkinPreferences(env.DB,id,user)});
          const [details,rewards] = await Promise.all([
            customerDetails(env.DB,id,offset),
            !offset && rewardsEnabled(env) ? customerRewards(env,id).catch(()=>({status:"unavailable"})) : null
          ]);
          if(details && rewards)details.rewards=rewards;
          return details ? json(details) : json({error: "not_found"}, 404);
        }
        if (url.pathname === "/api/bookings") return json({error:"method_not_allowed"},405);
        if (url.pathname === "/api/bookings/calendar") {
          const start=url.searchParams.get("start"),end=url.searchParams.get("end");
          if(!validCalendarRange(start,end))return json({error:"invalid_range"},400);
          const [calendar,queue]=await Promise.all([
            bookingCalendar(env.DB,start,end,!!user.is_admin),
            pendingCustomerRequests(env.DB,{start,end,limit:1000,showFinance:!!user.is_admin})
          ]);
          return json({...calendar,requests:queue.items,requests_truncated:!!queue.nextAfter});
        }
        if (url.pathname === "/api/bookings/rates") return json(await bookingRates(env.DB));
        if (bookingMatch) {
          const id = Number(bookingMatch[1]);
          if (!Number.isSafeInteger(id) || id < 1) return json({error: "not_found"}, 404);
          const [details,preview]=await Promise.all([
            bookingDetails(env.DB,id),
            bookingWritesEnabled(env)&&user.is_admin ? bookingPassPreview(env.DB,id,user) : null
          ]);
          if(details&&preview)details.stay_pass=preview;
          return details ? json(details) : json({error: "not_found"}, 404);
        }
        if (["/api/customers", "/api/bookings/pending"].includes(url.pathname)) {
          const after = Number(url.searchParams.get("after") || 0);
          const search = (url.searchParams.get("q") || "").trim().toLowerCase();
          if (!Number.isSafeInteger(after) || after < 0 || search.length > 100) {
            return json({error: "invalid_search"}, 400);
          }
          if(url.pathname==="/api/customers" && url.searchParams.get("view")==="booking")return json(await bookingOwners(env.DB,search));
          const page=url.searchParams.has('page')?Number(url.searchParams.get('page')):null;
          if(page!==null&&(!Number.isSafeInteger(page)||page<1||page>100000))return json({error:'invalid_page'},400);
          if(url.pathname==='/api/customers'){let options;try{options=customerDirectoryOptions(url.searchParams);}catch{return json({error:'invalid_customer_filter'},400);}const modern=page!==null||['segment','membership','recency','size','sort','due','min','max'].some(key=>url.searchParams.has(key));return json(await searchCustomers(env.DB,after,search,page,modern?options:null));}
          return json(await pendingBookings(env.DB,after,search,!!user.is_admin));
        }
        const current = url.pathname === "/api/stays/current";
        const before = url.searchParams.get("before");
        const key = current && before ? before.split("|") : null;
        const cursor = Number(key ? key[2] : before || Number.MAX_SAFE_INTEGER);
        if (!Number.isSafeInteger(cursor) || cursor < 1 || (key && key.length !== 3)) return json({error:"invalid_cursor"},400);
        // Unknown pickup times follow all timed pickups on the same day.
        const timeKey = `COALESCE(NULLIF(${pickupTimeSql},''),'24:00')`;
        const boundary = !current ? "s.id<?" : key ? `(${pickupDaySql},${timeKey},s.id) > (?,?,?)` : "1";
        const order = current ? `${pickupDaySql},${timeKey},s.id` : "s.id DESC";
        const predicate = current
          ? "s.status='checked_in' AND COALESCE(substr(s.actual_checkin_at,1,10),s.checkin)<=date('now','+7 hours')"
          : `s.payment_tracking=1 AND s.status!='cancelled' AND ${stayBalance}>0`;
        const statement = await env.DB.prepare(`SELECT s.id,s.stay_number,s.status,s.checkin,
            ${current ? `${arrivalDaySql} AS arrival_day, ${arrivalTimeSql} AS arrival_time,` : ""}
            ${pickupDaySql} AS checkout,${current ? pickupTimeSql : "NULL"} AS pickup_time,${stayCardDogs} AS dog_photos,
            c.name AS customer,
            (SELECT group_concat(d.name, ', ') FROM stay_dogs sd JOIN dogs d ON d.id=sd.dog_id
              WHERE sd.stay_id=s.id) AS dogs,
            CASE WHEN s.payment_tracking=1 THEN ${stayBalance} ELSE 0 END AS due_cents
          FROM stays s JOIN customers c ON c.id=s.customer_id
          WHERE ${boundary} AND s.cancelled_at IS NULL AND ${predicate}
          ORDER BY ${order} LIMIT 26`);
        const {results} = await (key ? statement.bind(key[0],key[1],cursor) : current ? statement : statement.bind(cursor)).all();
        const stays = results.slice(0, 25);
        const last = stays.at(-1);
        const nextBefore = results.length <= stays.length ? null : current
          ? [last.checkout,last.pickup_time || "24:00",last.id].join("|") : last.id;
        return json({stays,nextBefore});
      }
      if (request.method !== (depositMatch?.[2] ? "DELETE" : "POST")) return json({error: "method_not_allowed"}, 405);
      if (request.headers.get("Origin") !== url.origin) return json({error: "invalid_origin"}, 403);
      if (match?.[2] === "check-out") return checkout(env.DB, Number(match[1]), user,env,ctx);
      if (request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
        return json({error: "invalid_content_type"}, 415);
      }
      const payment = await smallJson(request);
      if (!payment) return json({error: "invalid"}, 400);
      if (depositMatch?.[2]) {
        const status = await deleteBookingDeposit(env.DB, Number(depositMatch[1]), Number(depositMatch[2]), payment, user);
        if(status==="deleted")await queueServiceRewards(env,{bookingId:Number(depositMatch[1])},user,ctx);
        return json({status}, {deleted:200, invalid:400, forbidden:403, not_found:404, booking_closed:409}[status]);
      }
      const result = depositMatch
        ? {status:await receiveBookingDeposit(env.DB, Number(depositMatch[1]), payment, user)}
        : await recordStayPayment(env.DB, Number(match[1]), payment, user);
      const {status} = result;
      if(["saved","duplicate"].includes(status))await queueServiceRewards(env,depositMatch?{bookingId:Number(depositMatch[1])}:{stayId:Number(match[1])},user,ctx);
      return json(result, {saved: 201, duplicate: 200, invalid: 400, forbidden: 403,
        not_found: 404, balance_exceeded: 409, booking_closed: 409}[status]);
    } catch {
      return json({error: "temporarily_unavailable"}, 503);
    }
  },
};
