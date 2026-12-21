import {birthdayOverview,actBirthday,processBirthdays,rewardLifecycleReady} from './birthdays.mjs';
import {refundEffectsList,quoteRefundEffects,applyRefundEffects,processRefundEffects} from './refund_effects.mjs';
import {quoteRewardBookingChange,changeRewardBooking} from './booking_changes.mjs';
import {rewardsReport,reportCsv,dashboardAnalytics} from './reports.mjs';
import {settingsView,quoteSettings,saveSettings} from './settings.mjs';
import {memberCancellationCash,recordCancellationCash} from './cancellation_cash.mjs';
import {quoteRedemption,redeemBooking,quoteRedemptionCancellation,cancelRedemption,redemptionBookings} from './redemptions.mjs';
import {historicalRewardsPreview,loadHistoricalData} from './historical.mjs';
import {processStampLifecycle,notificationList} from './lifecycle.mjs';
import {profileEnabled,configureProfileAccess} from './profile_auth.mjs';
import {portalEnabled,issueCustomerPasswordLink} from '../customer_portal_auth.mjs';
import {quoteVipBooking} from './service_terms.mjs';
import {authorizedStaff} from '../stay_payments.mjs';
import {rewardsEnabled} from './timeline.mjs';
import {requireAdmin,schemaReady,dashboard,members,memberDetail,enrollMember,adjustStamps,saveTimelinePermissions} from './repository.mjs';
import {spendingProgress} from './membership.mjs';
import {imageAssets} from '../stay_pass/image_assets.mjs';
import {rewardsPage} from './page.mjs';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export const isRewardsRoute=path=>path==='/rewards'||path==='/api/rewards'||path.startsWith('/api/rewards/');
export async function rewardsRoute(request,env,actor,options={}){
 if(!rewardsEnabled(env))return json({error:'not_found'},404);
 try{
  const url=new URL(request.url),path=url.pathname;
  if(path==='/api/rewards/booking-quote'){
   if(!Number.isSafeInteger(actor?.id)||typeof actor?.email!=='string'||!await env.DB.prepare(`SELECT 1 WHERE ${authorizedStaff}`).bind(actor.id,actor.email).first())return json({error:'forbidden'},403);
  }else await requireAdmin(env.DB,actor);
  if(!await schemaReady(env.DB))return json({error:'migration_required'},503);
  if(request.method==='GET'){
   if(path==='/rewards')return rewardsPage({...options,production:env.REWARDS_ENVIRONMENT==='production'});
   if(path==='/api/rewards/history-preview')return json(historicalRewardsPreview(await loadHistoricalData(env.DB)));
   if(path==='/api/rewards/exceptions')return json({status:'ready',items:(await env.DB.prepare(`SELECT e.id,e.code,e.member_id,e.details,e.recorded_at,m.member_number,c.name FROM rewards_exceptions e JOIN rewards_memberships m ON m.id=e.member_id JOIN customers c ON c.id=m.customer_id WHERE e.status='open' ORDER BY e.recorded_at DESC LIMIT 100`).all()).results.map(r=>({...r,details:JSON.parse(r.details)}))});
   if(path==='/api/rewards/notifications')return json(await notificationList(env.DB,actor));
   if(path==='/api/rewards/dashboard'){
    const [summary,analytics,lifecycle_ready]=await Promise.all([
     dashboard(env.DB,actor),url.searchParams.get('summary')==='1'?null:dashboardAnalytics(env.DB,actor),rewardLifecycleReady(env.DB)
    ]);
    return json({...summary,...(analytics?{analytics}:{}),lifecycle_ready});
   }
   if(path==='/api/rewards/dashboard/analytics')return json(await dashboardAnalytics(env.DB,actor));
   if(path==='/api/rewards/birthdays')return json(await birthdayOverview(env.DB,actor));
   if(path==='/api/rewards/refund-effects')return json(await refundEffectsList(env.DB,actor));
   if(path==='/api/rewards/settings')return json(await settingsView(env.DB,actor));
   if(path==='/api/rewards/reports'){const report=await rewardsReport(env.DB,Object.fromEntries(url.searchParams),actor);return url.searchParams.get('format')==='csv'?new Response(reportCsv(report,url.searchParams.get('lang')==='en'?'en':'th'),{headers:{'Content-Type':'text/csv; charset=utf-8','Cache-Control':'private, no-store','Content-Disposition':'attachment; filename="little-paws-rewards-'+report.kind+'.csv"','X-Content-Type-Options':'nosniff'}}):json(report);}
   if(path==='/api/rewards/members')return json(await members(env.DB,url.searchParams.get('q'),actor));
   if(path==='/api/rewards/card-assets')return json(await imageAssets(env));
   const profile=/^\/api\/rewards\/members\/(\d+)\/profile$/.exec(path);
   if(profile){if(!profileEnabled(env))return json({error:'not_found'},404);const member=await env.DB.prepare('SELECT customer_id FROM rewards_memberships WHERE id=?').bind(Number(profile[1])).first();if(!member)return json({error:'not_found'},404);const access=await env.DB.prepare('SELECT link_token,enabled,access_version version,config_revision,settings FROM family_profile_access WHERE customer_id=?').bind(member.customer_id).first();const origin=new URL(env.TIMELINE_ORIGIN);if(origin.protocol!=='https:')return json({error:'profile_not_configured'},503);return json(access?{...access,password_login:portalEnabled(env),has_password:portalEnabled(env)?!!await env.DB.prepare('SELECT customer_id FROM customer_portal_credentials WHERE customer_id=?').bind(member.customer_id).first():false,settings:JSON.parse(access.settings),url:origin.origin+'/family/'+access.link_token}: {enabled:false,url:null});}
   const cash=/^\/api\/rewards\/members\/(\d+)\/cancellation-cash$/.exec(path);if(cash)return json(await memberCancellationCash(env.DB,Number(cash[1]),actor));
   const rewardBookings=/^\/api\/rewards\/members\/(\d+)\/reward-bookings$/.exec(path);if(rewardBookings)return json(await redemptionBookings(env.DB,Number(rewardBookings[1]),actor));
   const match=/^\/api\/rewards\/members\/(\d+)$/.exec(path);
   if(match){const at=new Date().toISOString(),data=await memberDetail(env.DB,Number(match[1]),actor,new Date(at));data.progress=await spendingProgress(env.DB,data.member,at,data.defaults);data.generated_at=at;return json(data);}
   return json({error:'not_found'},404);
  }
  if(request.method!=='POST')return json({error:'method_not_allowed'},405);
  if(request.headers.get('Origin')!==url.origin)return json({error:'invalid_origin'},403);
  if(env.REWARDS_WRITES!=='1')return json({error:'writes_disabled'},409);
  if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({error:'invalid_content_type'},415);
  const reader=request.body?.getReader();if(!reader)return json({error:'invalid_request'},400);let size=0,chunks=[];
  try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>8192){await reader.cancel();return json({error:'request_too_large'},413);}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}let input;try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return json({error:'invalid_request'},400);}if(!input||Array.isArray(input)||typeof input!=='object')return json({error:'invalid_request'},400);
  const profile=/^\/api\/rewards\/members\/(\d+)\/profile$/.exec(path);
  if(profile){const member=await env.DB.prepare('SELECT customer_id FROM rewards_memberships WHERE id=?').bind(Number(profile[1])).first();if(!member)return json({error:'not_found'},404);if(input.action==='password_link')return json(await issueCustomerPasswordLink(env,member.customer_id,input,actor));return json(await configureProfileAccess(env,member.customer_id,input,actor));}
  if(path==='/api/rewards/refund-effects/quote')return json(await quoteRefundEffects(env.DB,input,actor));
  if(path==='/api/rewards/refund-effects/apply')return json(await applyRefundEffects(env.DB,input,actor));
  if(path==='/api/rewards/refund-effects/process')return json(await processRefundEffects(env.DB,actor));
  if(path==='/api/rewards/birthdays/process')return json(await processBirthdays(env.DB,actor));
  if(path==='/api/rewards/birthdays/action')return json(await actBirthday(env.DB,input,actor));
  if(path==='/api/rewards/booking-change-quote')return json(await quoteRewardBookingChange(env.DB,input,actor));
  if(path==='/api/rewards/booking-change')return json(await changeRewardBooking(env.DB,input,actor));
  if(path==='/api/rewards/settings-quote')return json(await quoteSettings(env.DB,input,actor));
  if(path==='/api/rewards/settings')return json(await saveSettings(env.DB,input,actor));
  if(path==='/api/rewards/cancellation-cash')return json(await recordCancellationCash(env.DB,input,actor));
  if(path==='/api/rewards/redemption-quote')return json(await quoteRedemption(env.DB,input,actor));
  if(path==='/api/rewards/redemption-cancellation-quote')return json(await quoteRedemptionCancellation(env.DB,input,actor));
  if(path==='/api/rewards/redemptions')return json(await redeemBooking(env.DB,input,actor));
  if(path==='/api/rewards/redemption-cancellations')return json(await cancelRedemption(env.DB,input,actor));
  if(path==='/api/rewards/booking-quote')return json(await quoteVipBooking(env.DB,input));
  if(path==='/api/rewards/lifecycle')return json(await processStampLifecycle(env.DB,actor));
  const result=path==='/api/rewards/enrol'?await enrollMember(env.DB,input.customer_id,actor):path==='/api/rewards/adjustments'?await adjustStamps(env.DB,input,actor):path==='/api/rewards/timeline-permissions'?await saveTimelinePermissions(env.DB,input,actor):null;
  if(!result)return json({error:'not_found'},404);return json(result,result.status==='saved'?200:409);
 }catch(e){if(!e.code){console.warn('rewards_request_failed');return json({error:'temporarily_unavailable'},503);}return json({error:e.code},{forbidden:403,not_found:404,idempotency_conflict:409,insufficient_stamps:409}[e.code]||422);}
}
