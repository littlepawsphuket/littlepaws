import {passPointsMultiplier} from './pass_points_policy.mjs';
import {rewardsConfig,rewardsExpiry} from './settings.mjs';
import {membershipView} from './membership.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
import {integer,instant,fail,stampExpiry,effectiveTier,redemptionChoices,initialRewards} from './rules.mjs';

export async function requireAdmin(db,actor){if(!Number.isSafeInteger(actor?.id)||typeof actor?.email!=='string'||!await db.prepare(`SELECT 1 WHERE ${adminGuard}`).bind(...actorArgs(actor)).first())fail('forbidden');}
export async function schemaReady(db){const r=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='rewards_schema_versions'").first();return !!r&&!!await db.prepare('SELECT version FROM rewards_schema_versions WHERE version=1').first();}
function request(input){if(!/^[a-f0-9]{32}$/.test(input.key||'')||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>800)fail('invalid_request');}
export async function enrollMember(db,customerId,actor,now=new Date()){
 await requireAdmin(db,actor);integer(customerId,1);const at=now.toISOString(),source=`enroll:${customerId}`,historyId=crypto.randomUUID();
 const result=await db.batch([
  db.prepare(`INSERT OR IGNORE INTO rewards_memberships(customer_id,joined_at) SELECT id,? FROM customers WHERE id=? AND archived=0 AND ${adminGuard}`).bind(at,customerId,...actorArgs(actor)),
  db.prepare(`UPDATE rewards_memberships SET member_number='LP-'||printf('%06d',id) WHERE customer_id=? AND member_number IS NULL AND ${adminGuard}`).bind(customerId,...actorArgs(actor)),
  db.prepare(`INSERT OR IGNORE INTO rewards_membership_history(id,member_id,kind,source_reference,before_data,after_data,recorded_at,actor_id)
   SELECT ?,id,'enroll',?,'{}',json_object('tier',tier,'member_number',member_number),?,? FROM rewards_memberships WHERE customer_id=? AND ${adminGuard}`).bind(historyId,source,at,actor.id,customerId,...actorArgs(actor)),
  db.prepare(`INSERT INTO rewards_audit_logs(id,member_id,action,reason,actor_id,recorded_at,before_data,after_data)
   SELECT ?,member_id,'enroll','Explicit administrator enrolment',?,?,'{}',after_data FROM rewards_membership_history WHERE id=?`).bind(crypto.randomUUID(),actor.id,at,historyId),
  db.prepare(`INSERT OR IGNORE INTO rewards_timeline_permissions(member_id,badge_enabled,theme_enabled,summary_enabled,stamp_balance_enabled,stamp_expiry_enabled,vip_expiry_enabled,progress_enabled,welcome_enabled,updated_at,actor_id,revision) SELECT id,1,1,1,1,1,1,1,1,?,?,revision FROM rewards_memberships WHERE customer_id=? AND ${adminGuard}`).bind(at,actor.id,customerId,...actorArgs(actor)),
  db.prepare(`SELECT id,member_number FROM rewards_memberships WHERE customer_id=? AND ${adminGuard}`).bind(customerId,...actorArgs(actor))
 ]);
 const row=result.at(-1).results[0];if(!row)fail('not_found');return {status:'saved',member:row,replayed:result[0].meta.changes===0};
}
export async function walletLots(db,memberId,at=new Date().toISOString()){
 integer(memberId,1);at=instant(at);
 return (await db.prepare(`SELECT b.id,b.earned_at,b.expires_at,COALESCE(SUM(t.delta_units),0) AS balance_units
  FROM rewards_stamp_batches b LEFT JOIN rewards_stamp_transactions t ON t.batch_id=b.id
  WHERE b.member_id=? AND b.earned_at<=? GROUP BY b.id HAVING balance_units>0 ORDER BY b.earned_at,b.id`).bind(memberId,at).all()).results;
}
export async function walletLotsByMember(db,ids,at){
 at=instant(at);
 const grouped=new Map(ids.map(id=>[id,[]]));
 // Bound each result set when exporting a large report.
 for(let i=0;i<ids.length;i+=100){
  const {results}=await db.prepare(`SELECT b.member_id,b.id,b.earned_at,b.expires_at,COALESCE(SUM(t.delta_units),0) AS balance_units
   FROM rewards_stamp_batches b LEFT JOIN rewards_stamp_transactions t ON t.batch_id=b.id
   WHERE b.member_id IN (SELECT value FROM json_each(?)) AND b.earned_at<=?
   GROUP BY b.id HAVING balance_units>0 ORDER BY b.earned_at,b.id`).bind(JSON.stringify(ids.slice(i,i+100)),at).all();
  for(const {member_id,...lot} of results)grouped.get(member_id).push(lot);
 }
 return grouped;
}
export async function walletBalance(db,memberId,at=new Date().toISOString()){
 at=instant(at);
 return balanceFromLots(await walletLots(db,memberId,at),at);
}
export function balanceFromLots(lots,at){
 const live=lots.filter(l=>l.expires_at>at),expiring=live.reduce((m,l)=>m===null||l.expires_at<m?l.expires_at:m,null);
 return {balance_units:live.reduce((s,l)=>s+l.balance_units,0),unprocessed_expired_units:lots.filter(l=>l.expires_at<=at).reduce((s,l)=>s+l.balance_units,0),
  earliest_expiry:expiring,earliest_expiry_units:live.filter(l=>l.expires_at===expiring).reduce((s,l)=>s+l.balance_units,0)};
}
async function operationReplay(db,key,hash){const op=await db.prepare('SELECT id,member_id,kind,request_hash,expected_revision FROM rewards_operations WHERE request_key=?').bind(key).first();if(!op)return null;if(op.request_hash!==hash)fail('idempotency_conflict');return {status:'saved',operation_id:op.id,revision:op.expected_revision+1,replayed:true};}

// Development/admin adjustment primitive. Automatic earning/redemption integrations
// must supply immutable source evidence before being exposed as booking actions.
export async function adjustStamps(db,input,actor,now=new Date()){
 await requireAdmin(db,actor);request(input);integer(input.member_id,1);integer(input.expected_revision);integer(input.delta_units,-1000000000000,1000000000000);if(!input.delta_units)fail('invalid_number');
 const at=now.toISOString(),hash=await digest(input),key=`${actor.id}:adjust:${input.key}`,prior=await operationReplay(db,key,hash);if(prior)return prior;
 const member=await db.prepare('SELECT * FROM rewards_memberships WHERE id=?').bind(input.member_id).first();if(!member)fail('not_found');if(member.revision!==input.expected_revision)return {status:'conflict'};
 const before=await walletBalance(db,member.id,at),id=crypto.randomUUID(),batchId=crypto.randomUUID();let expiry=null,lines=[];
 if(input.delta_units>0){expiry=rewardsExpiry(at,await rewardsConfig(db,at)).expires_exclusive;lines=[{batch_id:batchId,units:input.delta_units}];}
 else {let needed=-input.delta_units;for(const lot of await walletLots(db,member.id,at)){if(lot.expires_at<=at)continue;const take=Math.min(needed,lot.balance_units);if(take){lines.push({batch_id:lot.id,units:-take});needed-=take;}if(!needed)break;}if(needed){const fresh=await db.prepare('SELECT revision FROM rewards_memberships WHERE id=?').bind(member.id).first();if(fresh.revision!==input.expected_revision)return {status:'conflict'};fail('insufficient_stamps');}}
 const statements=[db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
  SELECT ?,id,?,?,'manual_adjustment',?,?,?,? FROM rewards_memberships WHERE id=? AND revision=? AND ${adminGuard}`)
  .bind(id,key,hash,input.expected_revision,actor.id,at,input.reason.trim(),member.id,input.expected_revision,...actorArgs(actor))];
 if(expiry)statements.push(db.prepare(`INSERT INTO rewards_stamp_batches(id,member_id,issued_operation_id,source_reference,earned_at,expires_at)
  SELECT ?,member_id,id,?,?,? FROM rewards_operations WHERE id=?`).bind(batchId,'manual:'+id,at,expiry,id));
 for(const line of lines)statements.push(db.prepare(`INSERT INTO rewards_stamp_transactions(id,operation_id,batch_id,kind,delta_units,reference)
  SELECT ?,id,?,'adjustment',?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),line.batch_id,line.units,'manual:'+id,id));
 statements.push(db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data)
  SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify(before),JSON.stringify({delta_units:input.delta_units,lines}),id));
 try{const changes=await db.batch(statements);if(changes[0].meta.changes!==1)return await operationReplay(db,key,hash)||{status:'conflict'};}
 catch(error){if(/UNIQUE|rewards_conflict/.test(error.message))return await operationReplay(db,key,hash)||{status:'conflict'};throw error;}
 return {status:'saved',operation_id:id,revision:input.expected_revision+1,before,...await walletBalance(db,member.id,at)};
}
export async function members(db,query,actor,now=new Date()){
 await requireAdmin(db,actor);const q=String(query||'').trim();if(q.length>100)fail('invalid_search');
 const rows=(await db.prepare(`SELECT m.*,c.name,c.contact FROM rewards_memberships m JOIN customers c ON c.id=m.customer_id WHERE
  (?='' OR instr(lower(c.name||' '||c.contact||' '||m.member_number),lower(?))>0 OR EXISTS(SELECT 1 FROM dogs d WHERE d.customer_id=c.id AND instr(lower(d.name),lower(?))>0)) ORDER BY m.id DESC LIMIT 100`).bind(q,q,q).all()).results;
 const at=now.toISOString();
 const [views,lots]=await Promise.all([
  Promise.all(rows.map(m=>membershipView(db,m,at))),
  walletLotsByMember(db,rows.map(m=>m.id),at)
 ]);
 return {status:'ready',members:views.map(view=>({...view,current_tier:effectiveTier(view,at),wallet:balanceFromLots(lots.get(view.id),at)}))};
}
export async function memberDetail(db,memberId,actor,now=new Date()){
 await requireAdmin(db,actor);integer(memberId,1);const member=await db.prepare('SELECT m.*,c.name FROM rewards_memberships m JOIN customers c ON c.id=m.customer_id WHERE m.id=?').bind(memberId).first();if(!member)fail('not_found');
 const at=now.toISOString();
 const [[pets,history,ledger,permissions],view,config,lots]=await Promise.all([db.batch([
  db.prepare('SELECT id,name,size,profile FROM dogs WHERE customer_id=? AND archived=0 ORDER BY id').bind(member.customer_id),
  db.prepare('SELECT * FROM rewards_membership_history WHERE member_id=? ORDER BY recorded_at DESC LIMIT 100').bind(member.id),
  db.prepare('SELECT t.*,o.reason,o.recorded_at,b.earned_at FROM rewards_stamp_transactions t JOIN rewards_operations o ON o.id=t.operation_id JOIN rewards_stamp_batches b ON b.id=t.batch_id WHERE o.member_id=? ORDER BY o.recorded_at DESC,t.id LIMIT 200').bind(member.id),
  db.prepare('SELECT * FROM rewards_timeline_permissions WHERE member_id=?').bind(member.id)
 ]),membershipView(db,member,at),rewardsConfig(db,at),walletLots(db,member.id,at)]);
 return {status:'ready',stay_pass_multiplier:passPointsMultiplier(config,effectiveTier(view,now.toISOString()),now.toISOString()),member:{...view,current_tier:effectiveTier(view,now.toISOString())},pets:pets.results,history:history.results,ledger:ledger.results,lots,wallet:balanceFromLots(lots,at),timeline:permissions.results[0]||null,defaults:config};
}
export async function dashboard(db,actor,now=new Date()){
 await requireAdmin(db,actor);const at=now.toISOString();
 const [counts,stamps,exceptions]=await db.batch([
  db.prepare(`SELECT COUNT(*) total,SUM(CASE WHEN tier='vip' AND vip_starts_at<=? AND vip_expires_at>? THEN 1 ELSE 0 END) vip FROM rewards_memberships`).bind(at,at),
  db.prepare(`SELECT COALESCE(SUM(t.delta_units),0) units FROM rewards_stamp_transactions t JOIN rewards_stamp_batches b ON b.id=t.batch_id WHERE b.earned_at<=? AND b.expires_at>?`).bind(at,at),
  db.prepare("SELECT code,COUNT(*) count FROM rewards_exceptions WHERE status='open' GROUP BY code").bind()
 ]);
 return {status:'ready',counts:{total:counts.results[0].total,vip:counts.results[0].vip||0,member:counts.results[0].total-(counts.results[0].vip||0)},stamp_units:stamps.results[0].units,exceptions:exceptions.results};
}
export const timelineFlags=['badge_enabled','theme_enabled','summary_enabled','stamp_balance_enabled','stamp_expiry_enabled','vip_expiry_enabled','progress_enabled','welcome_enabled'];
export async function saveTimelinePermissions(db,input,actor,now=new Date()){
 await requireAdmin(db,actor);request(input);integer(input.member_id,1);integer(input.expected_revision);
 if(!input.flags||Object.keys(input.flags).length!==timelineFlags.length||timelineFlags.some(k=>typeof input.flags[k]!=='boolean'))fail('invalid_permissions');
 const hash=await digest(input),key=`${actor.id}:timeline:${input.key}`,prior=await operationReplay(db,key,hash);if(prior)return prior;
 const id=crypto.randomUUID(),at=now.toISOString(),before=await db.prepare('SELECT * FROM rewards_timeline_permissions WHERE member_id=?').bind(input.member_id).first();
 const statements=[
  db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
   SELECT ?,id,?,?,'timeline_permissions',?,?,?,? FROM rewards_memberships WHERE id=? AND revision=? AND ${adminGuard}`).bind(id,key,hash,input.expected_revision,actor.id,at,input.reason.trim(),input.member_id,input.expected_revision,...actorArgs(actor)),
  db.prepare(`INSERT INTO rewards_timeline_permissions(member_id,${timelineFlags.join(',')},updated_at,actor_id,revision)
   SELECT member_id,${timelineFlags.map(()=>'?').join(',')},recorded_at,actor_id,expected_revision+1 FROM rewards_operations WHERE id=?
   ON CONFLICT(member_id) DO UPDATE SET ${timelineFlags.map(k=>`${k}=excluded.${k}`).join(',')},updated_at=excluded.updated_at,actor_id=excluded.actor_id,revision=excluded.revision`).bind(...timelineFlags.map(k=>Number(input.flags[k])),id),
  db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data)
   SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify(before),JSON.stringify(input.flags),id)
 ];
 try{const result=await db.batch(statements);return result[0].meta.changes?{status:'saved',revision:input.expected_revision+1}:await operationReplay(db,key,hash)||{status:'conflict'};}
 catch(error){if(/UNIQUE|rewards_conflict/.test(error.message))return await operationReplay(db,key,hash)||{status:'conflict'};throw error;}
}
