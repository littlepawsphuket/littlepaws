import {loadHistoricalData,historicalRewardsPreview} from './historical.mjs';
import {requireAdmin,enrollMember} from './repository.mjs';
import {reconcileHistoricalService} from './service_earning.mjs';
import {importHistoricalPass} from './stay_pass.mjs';
import {validateServiceSnapshot} from './service_terms.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
import {instant,stampExpiry,initialRewards,fail} from './rules.mjs';

function body(report){const {source,...rest}=report;return rest;}
function requireSaved(result){if(!['saved','ready'].includes(result?.status)||result?.earning?.status==='conflict')fail('migration_retry_required');return result;}
export async function prepareHistoricalMigration(db,report,approval,launchAt,actor){
 await requireAdmin(db,actor);if(!await db.prepare('SELECT version FROM rewards_schema_versions WHERE version=5').first())fail('migration_required');launchAt=instant(launchAt);
 if(approval?.decision!=='approved_for_migration_when_ready'||approval.production_launch_approved!==false||!/^[a-f0-9]{64}$/.test(approval.approved_report_sha256||''))fail('approved_migration_required');
 if(report.version!=='1.1-dry-run'||report.historical_tier!=='member'||report.as_of!==approval.preview_as_of||launchAt<report.as_of)fail('invalid_migration_plan');
 if(await digest(report.summary)!==await digest(approval.summary)||report.summary.review_items||report.summary.unallocated_payments)fail('migration_review_required');
 const data=await loadHistoricalData(db),current=historicalRewardsPreview(data,{asOf:report.as_of});
 if(await digest(current)!==await digest(body(report)))fail('migration_source_changed');
 const sourceHash=await digest(data),planHash=await digest({report_hash:approval.approved_report_sha256,source_hash:sourceHash,launch_at:launchAt,policy:current.policy,version:1});
 return {plan_hash:planHash,report_hash:approval.approved_report_sha256,source_hash:sourceHash,launch_at:launchAt,approval,report:current,data,evidence:historicalRewardsPreview(data,{asOf:report.as_of,includeEvidence:true})};
}
async function claimCustomer(db,plan,customer,actor){
 const result=await db.batch([
  db.prepare(`INSERT OR IGNORE INTO rewards_migration_runs(plan_hash,report_hash,source_hash,launch_at,approved_at,recorded_at,actor_id,approval)
   SELECT ?,?,?,?,?,?,?,? WHERE ${adminGuard}`).bind(plan.plan_hash,plan.report_hash,plan.source_hash,plan.launch_at,plan.approval.recorded_at,plan.launch_at,actor.id,JSON.stringify(plan.approval),...actorArgs(actor)),
  db.prepare(`INSERT OR IGNORE INTO rewards_migration_claims(customer_id,plan_hash,recorded_at,actor_id)
   SELECT c.id,?,?,? FROM customers c WHERE c.id=? AND c.archived=0 AND NOT EXISTS(SELECT 1 FROM rewards_memberships m WHERE m.customer_id=c.id)
   AND EXISTS(SELECT 1 FROM rewards_migration_runs WHERE plan_hash=?) AND ${adminGuard}`).bind(plan.plan_hash,plan.launch_at,actor.id,customer.id,plan.plan_hash,...actorArgs(actor)),
  db.prepare('SELECT plan_hash FROM rewards_migration_claims WHERE customer_id=?').bind(customer.id)
 ]);
 if(result.at(-1).results[0]?.plan_hash!==plan.plan_hash)fail('migration_existing_membership_review');
 return enrollMember(db,customer.id,actor,new Date(plan.launch_at));
}
async function seedAgreement(db,plan,item,member,actor){
 const a=item.agreement;if(!a)return;const snapshot=validateServiceSnapshot({...a.snapshot,member_id:member.id,member_revision:member.revision});
 const hash=await digest(snapshot),existing=await db.prepare(a.booking_id?'SELECT id,snapshot_hash FROM rewards_service_agreements WHERE booking_id=? AND source_revision=?':'SELECT id,snapshot_hash FROM rewards_service_agreements WHERE direct_stay_id=? AND source_revision=?').bind(a.booking_id||a.direct_stay_id,a.source_revision).first();
 if(existing){if(existing.snapshot_hash!==hash){const saved=await db.prepare('SELECT snapshot FROM rewards_service_agreements WHERE id=?').bind(existing.id).first();const {member_revision:oldRevision,...old}=JSON.parse(saved.snapshot),{member_revision:newRevision,...next}=snapshot;if(await digest(old)!==await digest(next))fail('migration_agreement_changed');}return existing.id;}
 const source=item.source==='stay'?plan.data.stays.find(s=>s.id===item.source_id):plan.data.appointments.find(s=>s.id===item.source_id),table=item.source==='stay'?'stays':'appointments',dogs=item.source==='stay'?'stay_dogs':'appointment_dogs',column=item.source==='stay'?'stay_id':'appointment_id';
 const id=crypto.randomUUID(),petLines=snapshot.lines.filter(l=>l.service!=='extra');
 let result;try{result=await db.prepare(`INSERT INTO rewards_service_agreements(id,member_id,booking_id,direct_stay_id,source_revision,snapshot,snapshot_hash,recorded_at,actor_id)
  SELECT ?,m.id,?,?,?,?,?,?,? FROM rewards_memberships m JOIN rewards_migration_claims c ON c.customer_id=m.customer_id WHERE m.id=? AND c.plan_hash=? AND ${adminGuard}
  AND EXISTS(SELECT 1 FROM ${table} p WHERE p.id=? AND p.customer_id=m.customer_id AND p.status=? AND p.cloud_revision IS ? AND ROUND(p.agreed_total*100)=? AND p.charged_nights=?)
  AND (SELECT COUNT(*) FROM ${dogs} d WHERE d.${column}=?)=?
  AND NOT EXISTS(SELECT 1 FROM json_each(?) j LEFT JOIN ${dogs} d ON d.${column}=? AND d.dog_id=json_extract(j.value,'$.dog_id') LEFT JOIN dogs pet ON pet.id=d.dog_id
   WHERE d.dog_id IS NULL OR pet.customer_id!=m.customer_id OR pet.size!=json_extract(j.value,'$.size') OR d.nightly_rate_cents!=json_extract(j.value,'$.reference_rate_cents'))`)
  .bind(id,a.booking_id,a.direct_stay_id,a.source_revision,JSON.stringify(snapshot),hash,plan.launch_at,actor.id,member.id,plan.plan_hash,...actorArgs(actor),source.id,source.status,source.cloud_revision??null,snapshot.total_cents,source.charged_nights,source.id,petLines.length,JSON.stringify(petLines),source.id).run();}catch(error){if(/UNIQUE/.test(error.message)){const concurrent=await db.prepare(a.booking_id?'SELECT id FROM rewards_service_agreements WHERE booking_id=? AND source_revision=?':'SELECT id FROM rewards_service_agreements WHERE direct_stay_id=? AND source_revision=?').bind(a.booking_id||a.direct_stay_id,a.source_revision).first();if(concurrent)return seedAgreement(db,plan,item,member,actor);}throw error;}
 if(!result.meta.changes)fail('migration_source_changed');return id;
}
async function finishCustomer(db,plan,customer,member,actor){
 const key=`migration-customer:${plan.plan_hash}:${customer.id}`,old=await db.prepare('SELECT plan_hash FROM rewards_migration_customer_commits WHERE customer_id=?').bind(customer.id).first();if(old){if(old.plan_hash!==plan.plan_hash)fail('migration_plan_conflict');return;}
 const spending=await db.prepare('SELECT COALESCE(SUM(amount_cents),0) cents,COALESCE(MAX(sequence),0) last_sequence FROM rewards_spending_transactions WHERE member_id=? AND occurred_at>=? AND occurred_at<=?').bind(member.id,plan.report.since,plan.report.as_of).first();
 const earned=await db.prepare('SELECT COALESCE(SUM(awarded_units),0) units FROM rewards_stay_earning_commits WHERE agreement_id IN(SELECT id FROM rewards_service_agreements WHERE member_id=?)').bind(member.id).first();
 if(spending.cents!==customer.qualifying_cents||earned.units!==customer.stamp_units+customer.expired_units)fail('migration_totals_mismatch');
 const fresh=await db.prepare('SELECT * FROM rewards_memberships WHERE id=?').bind(member.id).first(),id=crypto.randomUUID(),periodId=crypto.randomUUID(),expires=customer.proposed_vip?stampExpiry(plan.launch_at).expires_exclusive:null;
 const first=plan.data.passes.filter(p=>p.customer_id===customer.id&&plan.data.passPayments.some(l=>l.pass_id===p.id&&l.purpose==='sale')).sort((a,b)=>a.purchase_at.localeCompare(b.purchase_at)||a.id.localeCompare(b.id))[0];
 const opening=customer.first_pass_vip?(await db.prepare("SELECT id,source_transaction_id,source_line,amount_cents FROM rewards_spending_transactions WHERE member_id=? AND source_line=? AND kind='stay_pass'").bind(member.id,'paid-pass:'+first.id).all()).results:[];
 const state={tier:customer.proposed_vip?'vip':'member',stamp_units:earned.units,qualifying_cents:spending.cents,opening_qualifying_cents:opening.reduce((n,r)=>n+r.amount_cents,0),vip_starts_at:customer.proposed_vip?plan.launch_at:null,vip_expires_at:expires};
 const writes=[db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
  SELECT ?,m.id,?,?,'historical_migration',m.revision,?,?,? FROM rewards_memberships m JOIN rewards_migration_claims c ON c.customer_id=m.customer_id
  WHERE m.id=? AND m.revision=? AND c.plan_hash=? AND ${adminGuard}`)
  .bind(id,key,await digest({customer,state,plan_hash:plan.plan_hash}),actor.id,plan.launch_at,'Owner-approved historical report imported without new cash',member.id,fresh.revision,plan.plan_hash,...actorArgs(actor))];
 if(customer.proposed_vip){writes.push(
  db.prepare(`UPDATE rewards_memberships SET tier='vip',vip_starts_at=?,vip_expires_at=?,assessment_floor=?,assessment_sequence=?,first_pass_upgrade_source=? WHERE id=? AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)`).bind(plan.launch_at,expires,plan.launch_at,spending.last_sequence,customer.first_pass_vip?'paid-pass:'+first.id:null,member.id,id),
  db.prepare(`INSERT INTO rewards_membership_periods(id,member_id,starts_at,expires_at,kind,source_operation_id,qualification_floor,start_sequence,threshold_cents)
   SELECT ?,member_id,?,?,'migration',id,?,?,? FROM rewards_operations WHERE id=?`).bind(periodId,plan.launch_at,expires,plan.launch_at,spending.last_sequence,initialRewards.renewal_cents,id),
  db.prepare(`INSERT INTO rewards_period_opening_spending(period_id,amount_cents,sources,plan_hash) SELECT ?,?,?,? FROM rewards_operations WHERE id=?`).bind(periodId,state.opening_qualifying_cents,JSON.stringify(opening),plan.plan_hash,id),
  db.prepare(`INSERT INTO rewards_membership_history(id,member_id,kind,source_reference,before_data,after_data,recorded_at,actor_id)
   SELECT ?,member_id,'migration_vip',?,?,?,recorded_at,actor_id FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),key,JSON.stringify({tier:fresh.tier}),JSON.stringify(state),id),
  db.prepare(`INSERT INTO rewards_notifications(id,member_id,event_key,kind,payload,recorded_at) SELECT ?,member_id,?,'migration_vip',?,recorded_at FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),key,JSON.stringify(state),id)
 );}
 writes.push(
  db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data)
   SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify({tier:fresh.tier}),JSON.stringify(state),id),
  db.prepare(`INSERT INTO rewards_migration_customer_commits(customer_id,member_id,plan_hash,recorded_at,snapshot,actor_id)
   SELECT ?,member_id,?,recorded_at,?,actor_id FROM rewards_operations WHERE id=?`).bind(customer.id,plan.plan_hash,JSON.stringify(state),id)
 );
 try{const result=await db.batch(writes);if(!result[0].meta.changes)fail('migration_retry_required');}catch(error){if(/UNIQUE/.test(error.message)&&await db.prepare('SELECT 1 FROM rewards_migration_customer_commits WHERE customer_id=? AND plan_hash=?').bind(customer.id,plan.plan_hash).first())return;throw error;}
}
export async function applyHistoricalMigration(db,plan,actor){
 await requireAdmin(db,actor);
 // Rebuild and compare before any rights change; a stale or altered source is
 // reviewable and cannot silently alter the approved report.
 const checked=await prepareHistoricalMigration(db,plan.report,plan.approval,plan.launch_at,actor);
 if(checked.plan_hash!==plan.plan_hash)fail('migration_source_changed');
 for(const customer of checked.evidence.customers.filter(c=>c.membership_eligible)){
  const committed=await db.prepare('SELECT plan_hash FROM rewards_migration_customer_commits WHERE customer_id=?').bind(customer.id).first();if(committed){if(committed.plan_hash!==plan.plan_hash)fail('migration_plan_conflict');continue;}
  const enrolled=await claimCustomer(db,checked,customer,actor),member=await db.prepare('SELECT * FROM rewards_memberships WHERE id=?').bind(enrolled.member.id).first();
  for(const item of customer.lines.filter(s=>s.agreement&&['eligible','waiting'].includes(s.status))){
   await seedAgreement(db,checked,item,member,actor);
   requireSaved(await reconcileHistoricalService(db,item.agreement.booking_id?{bookingId:item.agreement.booking_id}:{stayId:item.agreement.direct_stay_id},actor,checked.plan_hash,new Date(checked.launch_at)));
  }
  for(const pass of checked.data.passes.filter(p=>p.customer_id===customer.id&&checked.data.passPayments.some(l=>l.pass_id===p.id&&l.purpose==='sale')))requireSaved(await importHistoricalPass(db,pass.id,actor,checked.plan_hash,new Date(checked.launch_at)));
  await finishCustomer(db,checked,customer,member,actor);
 }
 const count=await db.prepare('SELECT COUNT(*) n FROM rewards_migration_customer_commits WHERE plan_hash=?').bind(plan.plan_hash).first();
 return {status:count.n===plan.report.summary.memberships?'saved':'incomplete',members:count.n,plan_hash:plan.plan_hash};
}
