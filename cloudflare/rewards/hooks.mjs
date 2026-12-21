import {processBirthdays,rewardLifecycleReady} from './birthdays.mjs';
import {processRefundEffects} from './refund_effects.mjs';
import {ensureCustomerProfile} from './profile_auth.mjs';
import {processStampLifecycle} from './lifecycle.mjs';
import {rewardsEnabled} from './timeline.mjs';
import {authorizedStaff} from '../stay_payments.mjs';
import {requireAdmin,enrollMember} from './repository.mjs';
import {reconcileServiceRewards} from './service_earning.mjs';
import {assessMembership} from './membership.mjs';
import {importPaidStayPass} from './stay_pass.mjs';

export const serviceRewardsEnabled=env=>rewardsEnabled(env)&&env.REWARDS_WRITES==='1'&&env.REWARDS_SERVICE_WRITES==='1';
export async function newCustomerRewards(env,customerId,actor){
 if(!serviceRewardsEnabled(env))return;try{const admin=await automationActor(env,actor);if(admin){await enrollMember(env.DB,customerId,admin);const profile=await ensureCustomerProfile(env,customerId,admin);return {status:profile.status==='phone_required'?'phone_required':'ready'};}}catch(error){console.warn('rewards_enrolment_deferred');return {status:error.code==='phone_required'?'phone_required':'pending'};}
}
async function automationActor(env,actor){
 if(actor?.is_admin)return actor;
 const id=Number(env.REWARDS_AUTOMATION_ACTOR_ID);if(!Number.isSafeInteger(id)||id<1)return null;
 const row=await env.DB.prepare('SELECT u.id,u.is_admin,a.email FROM app_users u JOIN staff_access_identities a ON a.user_id=u.id WHERE u.id=? AND u.active=1 AND u.is_admin=1 ORDER BY a.email LIMIT 1').bind(id).first();return row||null;
}
async function review(db,job,result,actor){
 const id=crypto.randomUUID(),code=result.code||'service_rewards_review_required',member=result.member?.id||(await db.prepare(job.booking_id?'SELECT m.id FROM rewards_memberships m JOIN appointments a ON a.customer_id=m.customer_id WHERE a.id=?':'SELECT m.id FROM rewards_memberships m JOIN stays s ON s.customer_id=m.customer_id WHERE s.id=?').bind(job.booking_id||job.stay_id).first())?.id||null;
 await db.batch([
  db.prepare(`INSERT OR IGNORE INTO rewards_exceptions(id,member_id,source_reference,code,details,status,recorded_at)
   VALUES(?,?,?,?,?,'open',?)`).bind(id,member,`${job.target_key}:${job.revision}:${code}`,code,JSON.stringify({booking_id:job.booking_id,stay_id:job.stay_id}),new Date().toISOString()),
  db.prepare("UPDATE rewards_reconciliation_jobs SET status='review' WHERE target_key=? AND revision=?").bind(job.target_key,job.revision)
 ]);
}
export async function processRewardJobs(env,actor,limit=20){
 if(!serviceRewardsEnabled(env))return {processed:0};await requireAdmin(env.DB,actor);await processRefundEffects(env.DB,actor);
 const jobs=(await env.DB.prepare("SELECT * FROM rewards_reconciliation_jobs WHERE status='pending' ORDER BY updated_at,target_key LIMIT ?").bind(Math.min(40,Math.max(1,limit))).all()).results;let processed=0;
 for(const job of jobs){
  try{const result=await reconcileServiceRewards(env.DB,{bookingId:job.booking_id,stayId:job.stay_id},actor);
   if(result.status==='conflict'||result.earning?.status==='conflict')continue;
   if(result.status==='review'){await review(env.DB,job,result,actor);continue;}
   const row=await env.DB.prepare(job.booking_id?'SELECT m.id FROM rewards_memberships m JOIN appointments a ON a.customer_id=m.customer_id WHERE a.id=?':'SELECT m.id FROM rewards_memberships m JOIN stays s ON s.customer_id=m.customer_id WHERE s.id=?').bind(job.booking_id||job.stay_id).first();
   if(row){const assessment=await assessMembership(env.DB,row.id,actor);if(assessment.status==='conflict')continue;}
   await env.DB.prepare('DELETE FROM rewards_reconciliation_jobs WHERE target_key=? AND revision=?').bind(job.target_key,job.revision).run();
   processed++;
  }catch(error){if(error.code)await review(env.DB,job,{code:error.code},actor);else console.warn('rewards_job_deferred');}
 }
 return {processed};
}
// Core cash/stay operations have already committed. Failure here must never
// report their successful payment as failed or invite a duplicate cash payment.
export async function queueServiceRewards(env,target,actor,ctx){
 if(!serviceRewardsEnabled(env))return;
 try{
  const booking=Number.isSafeInteger(target.bookingId),id=booking?target.bookingId:target.stayId;if(!Number.isSafeInteger(id)||id<1)return;
  const key=(booking?'booking:':'stay:')+id,table=booking?'appointments':'stays',column=booking?'booking_id':'stay_id';
  await env.DB.prepare(`INSERT INTO rewards_reconciliation_jobs(target_key,${column},updated_at)
   SELECT ?,s.id,? FROM ${table} s JOIN rewards_memberships m ON m.customer_id=s.customer_id WHERE s.id=? AND ${authorizedStaff}
   ON CONFLICT(target_key) DO UPDATE SET revision=revision+1,status='pending',updated_at=excluded.updated_at`).bind(key,new Date().toISOString(),id,actor.id,actor.email).run();
  // Persist the job before responding. The scheduled worker can retry pending revisions.
  const process=async()=>{
   const admin=await automationActor(env,actor);
   if(admin)await processRewardJobs(env,admin,4);
  };
  if(ctx?.waitUntil)ctx.waitUntil(process().catch(()=>console.warn('rewards_processing_deferred')));
  else await process();
 }catch{console.warn('rewards_queue_deferred');}
}
export async function paidPassRewards(env,passId,actor){
 if(!serviceRewardsEnabled(env)||typeof passId!=='string')return;
 try{const admin=await automationActor(env,actor);if(!admin)return;const buyer=await env.DB.prepare(`SELECT t.customer_id FROM stay_pass_payment_links l JOIN transactions t ON t.id=l.transaction_id WHERE l.pass_id=? AND l.purpose='sale' AND t.kind='income' LIMIT 1`).bind(passId).first();
  if(!buyer)return;const member=await env.DB.prepare('SELECT id FROM rewards_memberships WHERE customer_id=?').bind(buyer.customer_id).first();if(!member)return;await importPaidStayPass(env.DB,passId,admin);
 }catch(error){if(error.code){try{await env.DB.prepare(`INSERT OR IGNORE INTO rewards_exceptions(id,source_reference,code,details,status,recorded_at)
   VALUES(?,?,?,?,'open',?)`).bind(crypto.randomUUID(),`paid-pass-review:${passId}`,error.code,JSON.stringify({pass_id:passId}),new Date().toISOString()).run();}catch{console.warn('rewards_paid_pass_deferred');}}else console.warn('rewards_paid_pass_deferred');}
}
export async function scheduledRewards(env){
 if(!serviceRewardsEnabled(env)||env.REWARDS_AUTO_PROCESS!=='1')return;const admin=await automationActor(env,null);if(!admin)return;
 await processRewardJobs(env,admin);
 const paid=(await env.DB.prepare(`SELECT p.id FROM stay_passes p JOIN stay_pass_payment_links l ON l.pass_id=p.id AND l.purpose='sale'
  JOIN transactions t ON t.id=l.transaction_id JOIN rewards_memberships m ON m.customer_id=t.customer_id
  WHERE p.purchase_at>=m.joined_at AND NOT EXISTS(SELECT 1 FROM rewards_spending_transactions x WHERE x.source_transaction_id=t.id AND x.kind='stay_pass')
  AND NOT EXISTS(SELECT 1 FROM rewards_exceptions e WHERE e.source_reference='paid-pass-review:'||p.id AND e.status='open') ORDER BY p.purchase_at,p.id LIMIT 10`).all()).results;
 for(const pass of paid)await paidPassRewards(env,pass.id,admin);
 const due=(await env.DB.prepare("SELECT id FROM rewards_memberships WHERE tier='vip' AND vip_expires_at<=? ORDER BY vip_expires_at,id LIMIT 20").bind(new Date().toISOString()).all()).results;
 for(const m of due){try{await assessMembership(env.DB,m.id,admin);}catch{console.warn('rewards_membership_review_required');}}
 if(await env.DB.prepare("SELECT name FROM sqlite_master WHERE name='rewards_pass_stamp_policies'").first()){
 const passStays=(await env.DB.prepare(`SELECT c.stay_id FROM stay_pass_checkout_commits c JOIN stays s ON s.id=c.stay_id JOIN rewards_memberships m ON m.customer_id=s.customer_id WHERE c.created_at>=(SELECT MIN(effective_at) FROM rewards_pass_stamp_policies) AND NOT EXISTS(SELECT 1 FROM rewards_stay_earning_commits r WHERE r.stay_id=c.stay_id) AND NOT EXISTS(SELECT 1 FROM rewards_reconciliation_jobs j WHERE j.stay_id=c.stay_id AND j.status='review') ORDER BY c.created_at LIMIT 10`).all()).results;
 for(const r of passStays)await queueServiceRewards(env,{stayId:r.stay_id},admin);
 }
 await processStampLifecycle(env.DB,admin);await processRefundEffects(env.DB,admin);await processBirthdays(env.DB,admin);
}

export async function reconcileFinancialRefunds(env,actor){if(!serviceRewardsEnabled(env))return;try{const admin=await automationActor(env,actor);if(admin)await processRefundEffects(env.DB,admin);}catch{console.warn('rewards_refund_consequences_deferred');}}
