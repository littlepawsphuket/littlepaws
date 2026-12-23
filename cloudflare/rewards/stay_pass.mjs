import {rewardsConfig,rewardsExpiry} from './settings.mjs';
import {requireMigrationScope,migrationClaimGuard} from './migration_context.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
import {requireAdmin} from './repository.mjs';
import {effectiveTier,stampExpiry,instant,fail,initialRewards} from './rules.mjs';

// Integrates an already committed sale; never creates a payment or changes Pass credits.
// Historical purchases are intentionally routed to reviewed migration instead.
async function importPaidPass(db,passId,actor,now,migrationRun=null){
 await requireAdmin(db,actor);if(typeof passId!=='string'||passId.length>100)fail('invalid_pass');
 const sale=await db.prepare(`SELECT p.id,p.purchase_at,p.snapshot,t.customer_id,l.transaction_id,l.amount_cents
  FROM stay_passes p JOIN stay_pass_payment_links l ON l.pass_id=p.id AND l.purpose='sale'
  JOIN transactions t ON t.id=l.transaction_id AND t.kind='income' AND t.payment_type='stay_pass'
  WHERE p.id=? AND t.customer_id IS NOT NULL AND ROUND(t.amount*100)=l.amount_cents
  AND l.amount_cents=CAST(json_extract(p.snapshot,'$.paid_cents') AS INTEGER)
  AND NOT EXISTS(SELECT 1 FROM stay_pass_payment_links f WHERE f.pass_id=p.id AND f.purpose IN('refund','reversal'))`).bind(passId).first();
 if(!sale)fail('verified_paid_pass_required');
 const at=now.toISOString(),purchased=instant(sale.purchase_at);if(purchased>at)fail('future_payment');
 const member=await db.prepare('SELECT * FROM rewards_memberships WHERE customer_id=?').bind(sale.customer_id).first();if(!member)fail('membership_required');
 if(migrationRun)await requireMigrationScope(db,member.id,migrationRun,[purchased]);
 if(purchased<member.joined_at&&!migrationRun)fail('historical_migration_review_required');
 const source=`paid-pass:${sale.id}`,key=`system:${source}`,hash=await digest(sale);
 async function replay(){const op=await db.prepare('SELECT id,request_hash,expected_revision FROM rewards_operations WHERE request_key=?').bind(key).first();if(!op)return null;if(op.request_hash!==hash)fail('source_changed_review_required');return {status:'saved',operation_id:op.id,revision:op.expected_revision+1,replayed:true};}
 const prior=await replay();if(prior)return prior;
 const earliest=await db.prepare(`SELECT p.id FROM stay_passes p JOIN stay_pass_payment_links l ON l.pass_id=p.id AND l.purpose='sale' JOIN transactions t ON t.id=l.transaction_id
  WHERE t.customer_id=? AND t.kind='income' AND t.payment_type='stay_pass' AND ROUND(t.amount*100)=l.amount_cents
  AND l.amount_cents=CAST(json_extract(p.snapshot,'$.paid_cents') AS INTEGER) ORDER BY p.purchase_at,p.id LIMIT 1`).bind(sale.customer_id).first();
 const upgrade=!migrationRun&&earliest?.id===passId&&!member.first_pass_upgrade_source;
 const contract=JSON.parse(sale.snapshot);
 const config=await rewardsConfig(db,purchased),currentVip=effectiveTier(member,at)==='vip';
 // The first Signature purchase and its VIP grant share the same original 18-month expiry.
 const expiry=!upgrade?null:contract.collection==='signature' && contract.first_pass_vip_months===18
   ? instant(contract.expires_at) : rewardsExpiry(purchased,config,'vip').expires_exclusive;
 const newExpiry=upgrade?(currentVip&&member.vip_expires_at>expiry?member.vip_expires_at:expiry):member.vip_expires_at;
 const newStart=upgrade?(currentVip?member.vip_starts_at:purchased):member.vip_starts_at;
 const oldPeriod=currentVip?await db.prepare('SELECT start_sequence,threshold_cents FROM rewards_membership_periods WHERE member_id=? AND starts_at=? AND expires_at=? ORDER BY rowid DESC LIMIT 1').bind(member.id,member.vip_starts_at,member.vip_expires_at).first():null;
 const id=crypto.randomUUID(),newState=upgrade?{tier:'vip',vip_starts_at:newStart,vip_expires_at:newExpiry,first_pass_upgrade_source:source}:null;
 const sql=[db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
  SELECT ?,m.id,?,?,'paid_stay_pass',m.revision,?,?,? FROM rewards_memberships m WHERE m.id=? AND m.revision=? AND ${adminGuard}${migrationRun?' AND '+migrationClaimGuard('m'):''}
  AND EXISTS(SELECT 1 FROM stay_pass_payment_links l JOIN transactions t ON t.id=l.transaction_id WHERE l.pass_id=? AND l.transaction_id=? AND l.purpose='sale' AND t.kind='income' AND t.customer_id=m.customer_id AND ROUND(t.amount*100)=l.amount_cents AND l.amount_cents=?)
  AND NOT EXISTS(SELECT 1 FROM stay_pass_payment_links f WHERE f.pass_id=? AND f.purpose IN('refund','reversal'))`)
  .bind(id,key,hash,actor.id,at,'Verified committed Stay Pass sale',member.id,member.revision,...actorArgs(actor),...(migrationRun?[migrationRun]:[]),passId,sale.transaction_id,sale.amount_cents,passId),
  db.prepare(`INSERT INTO rewards_spending_transactions(id,member_id,source_transaction_id,source_line,source_hash,kind,amount_cents,occurred_at,recorded_at)
   SELECT ?,member_id,?,?,?,'stay_pass',?,?,recorded_at FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),sale.transaction_id,source,hash,sale.amount_cents,purchased,id)
 ];
 if(upgrade){sql.push(
  db.prepare(`UPDATE rewards_memberships SET tier='vip',vip_starts_at=?,vip_expires_at=?,first_pass_upgrade_source=? WHERE id=? AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)`).bind(newStart,newExpiry,source,member.id,id),
  db.prepare(`INSERT INTO rewards_membership_periods(id,member_id,starts_at,expires_at,kind,source_operation_id,qualification_floor,start_sequence,threshold_cents)
   SELECT ?,member_id,?,?,'first_pass',id,?,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),newStart,newExpiry,newStart,oldPeriod?.start_sequence||0,oldPeriod?.threshold_cents||config.renewal_cents,id),
  db.prepare(`INSERT INTO rewards_membership_history(id,member_id,kind,source_reference,before_data,after_data,recorded_at,actor_id)
   SELECT ?,member_id,'first_pass_vip',?,?,?,recorded_at,actor_id FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),source,JSON.stringify(member),JSON.stringify(newState),id),
  db.prepare(`INSERT INTO rewards_notifications(id,member_id,event_key,kind,payload,recorded_at)
   SELECT ?,member_id,?,'first_pass_vip',?,recorded_at FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),source,JSON.stringify({vip_expires_at:newExpiry}),id)
 );}
 sql.push(db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data)
  SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify({tier:member.tier,revision:member.revision}),JSON.stringify({source,spending_cents:sale.amount_cents,upgrade,new_state:newState}),id));
 try{const result=await db.batch(sql);if(!result[0].meta.changes)return await replay()||{status:'conflict'};}
 catch(error){if(/UNIQUE|rewards_conflict/.test(error.message))return await replay()||{status:'conflict'};throw error;}
 return {status:'saved',operation_id:id,revision:member.revision+1,upgraded:upgrade};
}

export const importPaidStayPass=(db,passId,actor,now=new Date())=>importPaidPass(db,passId,actor,now);
export const importHistoricalPass=(db,passId,actor,planHash,now=new Date())=>importPaidPass(db,passId,actor,now,planHash);
