import {fail,instant} from './rules.mjs';
// Internal capability: no HTTP endpoint accepts this context. Claims and runs
// are immutable, and the caller must still pass the normal fresh-admin guard.
export async function requireMigrationScope(db,memberId,planHash,dates=[]){
 if(typeof planHash!=='string'||!/^[a-f0-9]{64}$/.test(planHash))fail('approved_migration_required');
 const row=await db.prepare(`SELECT r.launch_at,r.approval,m.joined_at FROM rewards_migration_runs r
  JOIN rewards_migration_claims c ON c.plan_hash=r.plan_hash JOIN rewards_memberships m ON m.customer_id=c.customer_id
  WHERE r.plan_hash=? AND m.id=?`).bind(planHash,memberId).first();
 if(!row||row.joined_at!==row.launch_at)fail('approved_migration_required');
 const approval=JSON.parse(row.approval),cutoff=instant(approval.preview_as_of);
 if(dates.some(date=>instant(date)>cutoff))fail('migration_source_changed');return row;
}
export const migrationClaimGuard=alias=>`EXISTS(SELECT 1 FROM rewards_migration_claims mc WHERE mc.customer_id=${alias}.customer_id AND mc.plan_hash=?)`;
