import {passPointsConfig} from './pass_points_policy.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
import {rewardsConfig} from './settings.mjs';
import {requireAdmin} from './repository.mjs';
import {integer,instant,fail} from './rules.mjs';
import {cashTopupCents} from '../stay_pass/settlement.mjs';
const has=async(db,table)=>!!await db.prepare('SELECT name FROM sqlite_master WHERE type=\'table\' AND name=?').bind(table).first();
// Read at booking confirmation and retain in its immutable Pass settlement.
export async function passStampTerms(db,bookingId,at=new Date().toISOString()){
 if(!await has(db,'rewards_pass_stamp_policies'))return null;
 const a=await db.prepare('SELECT customer_id,booked_at FROM appointments WHERE id=?').bind(bookingId).first();if(!a)return null;const m=await db.prepare('SELECT * FROM rewards_memberships WHERE customer_id=?').bind(a.customer_id).first();if(!m)return null;
 const previous=await db.prepare('SELECT snapshot FROM rewards_service_agreements WHERE booking_id=? ORDER BY recorded_at DESC,id DESC LIMIT 1').bind(bookingId).first();
 if(previous){const s=JSON.parse(previous.snapshot);return {member_id:m.id,tier:s.tier,config:s.config,locked_at:s.confirmed_at||a.booked_at||at,source:'confirmed_booking'};}
 const time=a.booked_at&&Number.isFinite(Date.parse(a.booked_at))?new Date(a.booked_at).toISOString():at;
 const vip=await db.prepare('SELECT 1 FROM rewards_membership_periods WHERE member_id=? AND starts_at<=? AND expires_at>? LIMIT 1').bind(m.id,time,time).first();
 return {member_id:m.id,tier:vip?'vip':'member',config:await rewardsConfig(db,time),locked_at:time,source:'membership_history'};
}
export function passEarningSnapshot({checkout,memberId,size,terms,policyId}){
 const service=checkout.agreement_snapshot.service,daycare=service==='daycare'&&!checkout.timing.full_day;
 if(!['overnight','daycare'].includes(service)||terms.member_id!==memberId||!['member','vip'].includes(terms.tier))fail('pass_stamp_terms_review');
 const base=daycare?2:checkout.timing.quantity100/25;if(!Number.isSafeInteger(base)||base<1)fail('pass_stamp_quantity_review');const lines=[];
 for(const r of checkout.settlement.rows){integer(r.dog_id,1);integer(r.after_covered_units);integer(r.cash_cents);const passUnits=Math.min(base,r.after_covered_units),cashUnits=base-passUnits,rate=integer(r.regular_rate_cents),effectiveService=daycare?'daycare':'overnight',cashBase=r.vip_cash?r.base_cash_cents:checkout.agreement_snapshot.regular_baseline?Math.min(r.cash_cents,cashTopupCents(cashUnits,rate,service)):cashTopupCents(cashUnits,rate,service);
  if(cashBase>r.cash_cents)fail('pass_stamp_cash_review');for(const [funding,units,cash] of [['stay_pass',passUnits,0],['cash',cashUnits,cashBase]])if(units){const quantity=units*(daycare?5000:2500);lines.push({key:'pass-'+r.dog_id+'-'+funding,dog_id:r.dog_id,size,service:effectiveService,funding,quantity_units:quantity,reference_rate_cents:rate,cash_cents:cash,entitled_cents:Math.max(1,cash),earned_units:0});}
  const extra=r.cash_cents-cashBase;if(extra)lines.push({key:'pass-extra-'+r.dog_id,service:'extra',funding:'cash',qualifying_service:'late_pickup',quantity_units:10000,cash_cents:extra,entitled_cents:extra});
 }
 const fees=checkout.settlement.cancellation_cash_fees_cents||0;if(fees)lines.push({key:'pass-cancellation-fees',service:'extra',funding:'cash',quantity_units:10000,cash_cents:fees,entitled_cents:fees});
 if(lines.reduce((n,l)=>n+l.cash_cents,0)!==checkout.settlement.cash_cents)fail('pass_stamp_cash_review');
 return {version:1,member_id:memberId,tier:terms.tier,config:{...passPointsConfig(terms.config,checkout.timing.actual_checkout_at),stay_pass_earning:true},total_cents:checkout.settlement.cash_cents,vip_discount_applied:false,lines,pass_checkout:true,pass_stamp_policy_id:policyId,locked_terms:terms};
}
export async function preparePassEarning(db,{bookingId=null,stayId=null},actor,now=new Date()){
 if(!await has(db,'rewards_pass_stamp_policies')||!await has(db,'stay_pass_checkout_commits'))return {status:'not_applicable'};
 const policy=await db.prepare('SELECT * FROM rewards_pass_stamp_policies WHERE effective_at<=? ORDER BY effective_at LIMIT 1').bind(now.toISOString()).first();if(!policy)return {status:'not_applicable'};
 if(!stayId&&bookingId)stayId=(await db.prepare('SELECT stay_id FROM appointments WHERE id=?').bind(bookingId).first())?.stay_id;if(!stayId)return {status:'not_applicable'};
 const row=await db.prepare(`SELECT c.*,s.customer_id,s.status,s.cancelled_at,s.charged_nights,ROUND(s.agreed_total*100) cash_total,s.actual_checkout_at committed_actual,i.booking_id,p.size,op.created_at held_at FROM stay_pass_checkout_commits c JOIN stays s ON s.id=c.stay_id JOIN stay_pass_checkin_commits i ON i.stay_id=s.id JOIN stay_pass_booking_links l ON l.booking_id=i.booking_id JOIN stay_passes p ON p.id=l.pass_id JOIN stay_pass_operations op ON op.id=l.hold_operation_id WHERE c.stay_id=?`).bind(stayId).first();
 if(!row||row.created_at<policy.effective_at)return {status:'not_applicable'};await requireAdmin(db,actor);if(row.status!=='completed'||row.cancelled_at)fail('pass_checkout_not_final');
 const checkout=JSON.parse(row.snapshot);if(checkout.stay_id!==stayId||checkout.booking_id!==row.booking_id||checkout.settlement.cash_cents!==row.cash_total||checkout.timing.actual_checkout_at!==row.committed_actual)fail('pass_checkout_source_review');
 const member=await db.prepare('SELECT * FROM rewards_memberships WHERE customer_id=?').bind(row.customer_id).first();if(!member)fail('membership_required');const hash=await digest({commit:row.operation_id,snapshot:checkout,customer:row.customer_id,size:row.size});
 const prior=await db.prepare('SELECT * FROM rewards_pass_earning_sources WHERE stay_id=?').bind(stayId).first();if(prior){if(prior.source_hash!==hash)fail('pass_checkout_source_changed');return {status:'ready'};}
 if(await db.prepare('SELECT 1 FROM rewards_stay_earning_commits WHERE stay_id=?').bind(stayId).first())fail('pass_stamps_already_awarded_review');
 const allocations=(await db.prepare('SELECT dog_id,SUM(consumed_units) units FROM stay_pass_booking_allocations WHERE booking_id=? GROUP BY dog_id').bind(row.booking_id).all()).results;
 for(const r of checkout.settlement.rows)if((allocations.find(a=>a.dog_id===r.dog_id)?.units||0)!==r.after_covered_units)fail('pass_credit_source_review');
 let terms=checkout.agreement_snapshot.rewards_stamp_terms;
 if(!terms){const frozen=await db.prepare('SELECT snapshot FROM rewards_service_agreements WHERE booking_id=? ORDER BY recorded_at DESC,id DESC LIMIT 1').bind(row.booking_id).first();if(frozen){const s=JSON.parse(frozen.snapshot);terms={member_id:member.id,tier:s.tier,config:s.config,source:'confirmed_booking'};}else{const vip=await db.prepare('SELECT 1 FROM rewards_membership_periods WHERE member_id=? AND starts_at<=? AND expires_at>? LIMIT 1').bind(member.id,row.held_at,row.held_at).first();terms={member_id:member.id,tier:vip?'vip':'member',config:await rewardsConfig(db,row.held_at),locked_at:row.held_at,source:'historical_pass_confirmation'};}}
 const snapshot=passEarningSnapshot({checkout,memberId:member.id,size:row.size,terms,policyId:policy.id}),id=crypto.randomUUID(),at=now.toISOString();
 const writes=[db.prepare(`INSERT INTO rewards_service_agreements(id,member_id,direct_stay_id,source_revision,snapshot,snapshot_hash,recorded_at,actor_id) SELECT ?,?,s.id,?,?,?,?,? FROM stays s WHERE s.id=? AND s.customer_id=? AND s.status='completed' AND s.cancelled_at IS NULL AND ${adminGuard} AND EXISTS(SELECT 1 FROM stay_pass_checkout_commits c WHERE c.stay_id=s.id AND c.operation_id=? AND c.snapshot=? AND c.created_at>=?)`).bind(id,member.id,'pass-checkout:'+row.operation_id,JSON.stringify(snapshot),await digest(snapshot),at,actor.id,stayId,row.customer_id,...actorArgs(actor),row.operation_id,row.snapshot,policy.effective_at),
 db.prepare('INSERT INTO rewards_pass_earning_sources(stay_id,agreement_id,policy_id,checkout_operation_id,source_hash,recorded_at) SELECT ?,id,?,?,?,? FROM rewards_service_agreements WHERE id=?').bind(stayId,policy.id,row.operation_id,hash,at,id),
 db.prepare(`INSERT INTO rewards_audit_logs(id,member_id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,member_id,'pass_stamp_terms','Owner-approved Pass usage stamp policy',actor_id,recorded_at,'{}',snapshot FROM rewards_service_agreements WHERE id=?`).bind(crypto.randomUUID(),id)];
 try{const result=await db.batch(writes);return {status:result[0].meta.changes?'ready':'conflict'};}catch(e){if(/UNIQUE/.test(e.message))return await db.prepare('SELECT 1 FROM rewards_pass_earning_sources WHERE stay_id=?').bind(stayId).first()?{status:'ready'}:{status:'conflict'};throw e;}
}
