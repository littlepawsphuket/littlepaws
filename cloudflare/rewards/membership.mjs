import {rewardsConfig,rewardsExpiry} from './settings.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
import {requireAdmin} from './repository.mjs';
import {integer,instant,rollingStart,stampExpiry,initialRewards,fail} from './rules.mjs';

export async function spendingProgress(db,member,at,config=null){
 at=instant(at);config??=await rewardsConfig(db,at);let start=new Date(rollingStart(at)).toISOString(),end=at,sequence=member.assessment_sequence||0,threshold=config.qualification_cents;
 if(member.tier==='vip'){
  start=member.vip_starts_at;end=member.vip_expires_at<at?member.vip_expires_at:at;
  const period=member.resolved_period||await db.prepare('SELECT start_sequence,threshold_cents FROM rewards_membership_periods WHERE member_id=? AND starts_at=? AND expires_at=? ORDER BY rowid DESC LIMIT 1').bind(member.id,member.vip_starts_at,member.vip_expires_at).first();
  if(!period)fail('membership_period_review_required');sequence=period.start_sequence;threshold=period.threshold_cents;
 }
 if(member.assessment_floor&&member.tier!=='vip'&&member.assessment_floor>start)start=member.assessment_floor;
 const hasRefunds=!!await db.prepare("SELECT name FROM sqlite_master WHERE name='rewards_refund_allocations'").first();
 const refundFilter=hasRefunds?` AND (kind!='reversal' OR NOT EXISTS(SELECT 1 FROM rewards_refund_allocations a JOIN rewards_spending_transactions original ON original.id=a.original_spending_id WHERE a.refund_transaction_id=rewards_spending_transactions.source_transaction_id AND 'refund:'||a.original_spending_id=rewards_spending_transactions.source_line AND original.sequence<=?))`:'';
 const row=await db.prepare(`SELECT COALESCE(SUM(amount_cents),0) cents,COALESCE(MAX(sequence),0) latest_sequence
  FROM rewards_spending_transactions WHERE member_id=? AND occurred_at>=? AND (occurred_at<? OR (?=1 AND occurred_at=?)) AND sequence>? AND recorded_at<=?${refundFilter}
    AND NOT(kind='reversal' AND EXISTS(SELECT 1 FROM rewards_spending_transactions original WHERE 'payment-void:'||original.id=rewards_spending_transactions.source_line AND original.source_transaction_id=rewards_spending_transactions.source_transaction_id AND original.sequence<=?))`).bind(member.id,start,end,Number(end===at&&!(member.tier==='vip'&&at>=member.vip_expires_at)),end,sequence,at,...(hasRefunds?[sequence]:[]),sequence).first();
 let opening=0;
 if(member.tier==='vip'&&at>=member.vip_starts_at){try{const source=await db.prepare(`SELECT x.amount_cents FROM rewards_period_opening_spending x JOIN rewards_membership_periods p ON p.id=x.period_id WHERE p.member_id=? AND p.starts_at=? AND p.expires_at=?`).bind(member.id,member.vip_starts_at,member.vip_expires_at).first();opening=source?.amount_cents||0;if(opening&&await db.prepare("SELECT name FROM sqlite_master WHERE name='rewards_refund_allocations'").first()){const reversed=await db.prepare(`SELECT COALESCE(SUM(a.amount_cents),0) cents FROM rewards_refund_allocations a JOIN rewards_refund_effects e ON e.refund_transaction_id=a.refund_transaction_id JOIN rewards_period_opening_spending x JOIN rewards_membership_periods p ON p.id=x.period_id JOIN json_each(x.sources) j ON json_extract(j.value,'$.id')=a.original_spending_id WHERE p.member_id=? AND p.starts_at=? AND p.expires_at=? AND e.recorded_at<=?`).bind(member.id,member.vip_starts_at,member.vip_expires_at,at).first();opening=Math.max(0,opening-reversed.cents);}}catch(error){if(!/no such table.*rewards_period_opening_spending/i.test(error.message))throw error;}}
 const cents=Math.max(0,row.cents)+opening;integer(cents);return {spending_cents:cents,threshold_cents:threshold,remaining_cents:Math.max(0,threshold-cents),
  progress_basis_points:Math.min(10000,Number(BigInt(cents)*10000n/BigInt(threshold))),latest_sequence:row.latest_sequence,start,end};
}

// Pure read projection. Automatic renewal dates are anchored to the old expiry,
// so the customer sees the same rights before and after the scheduled writer.
// Opening a Timeline/card never persists a period, spends money or awards points.
export async function membershipView(db,member,at=new Date().toISOString()){
 at=instant(at);if(member.tier!=='vip')return member;
 let current={...member},period=await db.prepare('SELECT start_sequence,threshold_cents FROM rewards_membership_periods WHERE member_id=? AND starts_at=? AND expires_at=? ORDER BY rowid DESC LIMIT 1').bind(member.id,member.vip_starts_at,member.vip_expires_at).first();
 if(!period)fail('membership_period_review_required');
 for(let year=0;year<8;year++){
  current.resolved_period=period;if(at<current.vip_expires_at)return current;
  const progress=await spendingProgress(db,current,current.vip_expires_at);
  if(progress.spending_cents<period.threshold_cents)return {...current,tier:'member',assessment_floor:current.vip_expires_at,assessment_sequence:0,resolved_period:undefined};
  const nextConfig=await rewardsConfig(db,current.vip_expires_at);current={...current,vip_starts_at:current.vip_expires_at,vip_expires_at:rewardsExpiry(current.vip_expires_at,nextConfig,'vip').expires_exclusive};period={start_sequence:0,threshold_cents:nextConfig.renewal_cents};
 }
 fail('membership_period_review_required');
}

export async function assessMembership(db,memberId,actor,now=new Date()){
 await requireAdmin(db,actor);integer(memberId,1);const at=now.toISOString(),m=await db.prepare('SELECT * FROM rewards_memberships WHERE id=?').bind(memberId).first();if(!m)fail('not_found');
 const config=await rewardsConfig(db,m.tier==='vip'&&at>=m.vip_expires_at?m.vip_expires_at:at),progress=await spendingProgress(db,m,at);let kind,start,expires,floor,sequence;
 if(m.tier==='vip'){
  if(at<m.vip_expires_at)return {status:'ready',tier:'vip',progress};
  if(progress.spending_cents>=progress.threshold_cents){kind='renewal';start=m.vip_expires_at;expires=rewardsExpiry(start,config,'vip').expires_exclusive;floor=start;sequence=0;}
  else{kind='downgrade';floor=m.vip_expires_at;sequence=0;}
 }else{
  if(progress.spending_cents<progress.threshold_cents)return {status:'ready',tier:'member',progress};
  kind='qualification';start=at;expires=rewardsExpiry(at,config,'vip').expires_exclusive;floor=at;
  // Every qualifying source included in this assessment is excluded from the
  // renewal cycle; future sources at the same timestamp still have a higher sequence.
  sequence=progress.latest_sequence;
 }
 const id=crypto.randomUUID(),source=`assessment:${m.id}:${m.revision}:${kind}`,hash=await digest({member:m,progress,kind}),after={tier:kind==='downgrade'?'member':'vip',vip_starts_at:start||m.vip_starts_at,vip_expires_at:expires||m.vip_expires_at,assessment_floor:floor,assessment_sequence:sequence};
 const sql=[db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
  SELECT ?,id,?,?,?,?,?,?,'Confirmed membership cycle assessment' FROM rewards_memberships WHERE id=? AND revision=? AND ${adminGuard}`)
  .bind(id,source,hash,kind,m.revision,actor.id,at,m.id,m.revision,...actorArgs(actor)),
  db.prepare(`UPDATE rewards_memberships SET tier=?,vip_starts_at=?,vip_expires_at=?,assessment_floor=?,assessment_sequence=? WHERE id=? AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)`)
   .bind(after.tier,after.vip_starts_at,after.vip_expires_at,floor,sequence,m.id,id)
 ];
 if(kind!=='downgrade')sql.push(db.prepare(`INSERT INTO rewards_membership_periods(id,member_id,starts_at,expires_at,kind,source_operation_id,qualification_floor,start_sequence,threshold_cents)
  SELECT ?,member_id,?,?,?,id,?,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),start,expires,kind,floor,sequence,config.renewal_cents,id));
 sql.push(
  db.prepare(`INSERT INTO rewards_membership_history(id,member_id,kind,source_reference,before_data,after_data,recorded_at,actor_id)
   SELECT ?,member_id,kind,?,?,?,recorded_at,actor_id FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),source,JSON.stringify(m),JSON.stringify(after),id),
  db.prepare(`INSERT INTO rewards_notifications(id,member_id,event_key,kind,payload,recorded_at)
   SELECT ?,member_id,?,kind,?,recorded_at FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),source,JSON.stringify(after),id),
  db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data)
   SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify(m),JSON.stringify(after),id)
 );
 try{const result=await db.batch(sql);return result[0].meta.changes?{status:'saved',kind,...after}:{status:'conflict'};}
 catch(error){if(/UNIQUE|rewards_conflict/.test(error.message))return {status:'conflict'};throw error;}
}
