import {fail} from './rules.mjs';
import {allocatableLots} from './lot_allocation.mjs';
// No process cache: tests and gradual migration may add the schema to a live binding.
export async function multiPassEnabled(db){return !!await db.prepare("SELECT 1 FROM sqlite_schema WHERE name='stay_pass_operation_members'").first();}
export async function bookingPassIds(db,bookingId){
 const table=await multiPassEnabled(db)?'stay_pass_booking_passes':'stay_pass_booking_links';
 return (await db.prepare(`SELECT pass_id FROM ${table} WHERE booking_id=? ORDER BY pass_id`).bind(bookingId).all()).results.map(r=>r.pass_id);
}
export function normalizePassSelections(passId,selections,allowEmpty=false){
 const values=selections===undefined?[{passId}]:selections;
 if(!Array.isArray(values)||(!allowEmpty&&values.length<1)||values.length>10||values.some(v=>!v||typeof v.passId!=='string'||!v.passId||Object.keys(v).some(k=>!['passId','units'].includes(k))||(v.units!==undefined&&(!Number.isSafeInteger(v.units)||v.units<0)))||new Set(values.map(v=>v.passId)).size!==values.length)fail('invalid_pass_selection');
 return values;
}
export async function passPool(db,{passId,selections,bookingId,customerId,dogIds,checkoutAt,nowAt,includeLinked=false,allowInactive=false}){
 const chosen=normalizePassSelections(passId,selections,includeLinked),ids=includeLinked?await bookingPassIds(db,bookingId):[];
 for(const p of chosen)if(!ids.includes(p.passId))ids.push(p.passId);
 if(ids.length>1&&!await multiPassEnabled(db))fail('multi_pass_migration_required');
 const passes=[],lots=[];
 for(const id of ids){
  const p=await db.prepare('SELECT * FROM stay_passes WHERE id=?').bind(id).first();if(!p||p.customer_id!==customerId)fail('ineligible_pet');
  const eligible=chosen.find(v=>v.passId===id);
  if(eligible&&!allowInactive&&(!['active','fully_used'].includes(p.status)||p.expires_at<=nowAt||p.purchase_at>nowAt))fail('pass_not_active');
  if(eligible&&!allowInactive){const pets=await db.prepare('SELECT COUNT(*) count FROM dogs d JOIN stay_pass_pets pp ON pp.dog_id=d.id WHERE pp.pass_id=? AND d.id IN(SELECT value FROM json_each(?)) AND d.customer_id=? AND d.size=? AND d.archived=0').bind(id,JSON.stringify(dogIds),customerId,p.size).first();if(pets.count!==dogIds.length)fail('ineligible_pet');}
  const own=(await db.prepare('SELECT * FROM stay_pass_credit_lots WHERE pass_id=? ORDER BY expires_at,id').bind(id).all()).results;
  const ledger=(await db.prepare('SELECT lot_id,SUM(delta_units) units,SUM(delta_reserved) reserved,SUM(delta_refund_held) refund FROM stay_pass_credit_transactions WHERE pass_id=? GROUP BY lot_id').bind(id).all()).results;
  if(own.some(l=>{const t=ledger.find(t=>t.lot_id===l.id);return !t||t.units!==l.remaining_units||t.reserved!==l.reserved_units||t.refund!==l.refund_held_units;}))fail('ledger_mismatch');
  passes.push({id:p.id,pass_number:p.pass_number,revision:p.revision,status:p.status,expires_at:p.expires_at,size:p.size,selected:!!eligible});
  let cap=eligible?.units??Number.MAX_SAFE_INTEGER;
  const usable=eligible&&['active','fully_used'].includes(p.status)&&p.expires_at>nowAt?allocatableLots(own,nowAt,checkoutAt):[];
  for(const l of own){const available=usable.find(v=>v.id===l.id)?.available_units||0,allocation=Math.min(cap,available);cap-=allocation;lots.push({...l,selection_units:allocation,selection_order:chosen.findIndex(v=>v.passId===id)});}
  if(eligible?.units!==undefined&&cap>0)fail('insufficient_credits');
 }
 lots.sort((a,b)=>a.selection_order-b.selection_order||(a.source_kind==='carry_forward'?0:1)-(b.source_kind==='carry_forward'?0:1)||a.expires_at.localeCompare(b.expires_at)||a.id.localeCompare(b.id));
 return {passes,lots};
}
export async function operationMembers(db,op,passes){
 if(!await multiPassEnabled(db))return [];
 return passes.map(p=>db.prepare(`INSERT INTO stay_pass_operation_members(operation_id,pass_id,expected_revision) SELECT id,?,? FROM stay_pass_operations WHERE id=?`).bind(p.id,p.revision,op));
}
export async function bumpMembers(db,op,primary){
 if(!await multiPassEnabled(db))return [];
 return [db.prepare(`UPDATE stay_passes SET revision=revision+1,status=CASE WHEN status IN('active','fully_used') AND expires_at>(SELECT created_at FROM stay_pass_operations WHERE id=?) THEN CASE WHEN EXISTS(SELECT 1 FROM stay_pass_credit_lots l WHERE l.pass_id=stay_passes.id AND l.remaining_units>0) THEN 'active' ELSE 'fully_used' END ELSE status END WHERE id!=? AND id IN(SELECT pass_id FROM stay_pass_operation_members WHERE operation_id=?) AND EXISTS(SELECT 1 FROM stay_pass_operations WHERE id=?)`).bind(op,primary,op,op)];
}
export function passUsage(passes,lines){return passes.map(p=>({...p,units:lines.filter(l=>l.passId===p.id||l.pass_id===p.id).reduce((n,l)=>n+(l.units??l.reserved_units??l.consumed_units??0),0)}));}
export function projectPassBalances(passes,lots,settlement,nowAt){
 return passes.map(p=>{const own=lots.filter(l=>l.pass_id===p.id),restored=settlement.restore_lines.filter(l=>own.some(v=>v.id===l.lot_id)).reduce((n,l)=>n+l.units,0),used=settlement.extra_lines.filter(l=>own.some(v=>v.id===l.lotId)).reduce((n,l)=>n+l.units,0),remaining=own.reduce((n,l)=>n+l.remaining_units,0),reserved=own.reduce((n,l)=>n+l.reserved_units,0),available=own.filter(l=>l.expires_at>nowAt).reduce((n,l)=>n+l.remaining_units-l.reserved_units-l.refund_held_units,0),valid=['active','fully_used'].includes(p.status)&&p.expires_at>nowAt;
 return {pass_id:p.id,pass_number:p.pass_number,restored_units:restored,extra_units:used,remaining_before_units:remaining,remaining_after_units:remaining+restored-used,reserved_units:reserved,available_after_units:valid?available+settlement.restore_lines.filter(l=>own.some(v=>v.id===l.lot_id&&v.expires_at>nowAt)).reduce((n,l)=>n+l.units,0)-used:0};});
}
export async function serviceSegments(db,op,lines){
 if(!await multiPassEnabled(db))return [];
 return lines.flatMap((line,index)=>(line.dogUnits??line.dogs??[]).map(d=>db.prepare(`INSERT INTO stay_pass_service_segments(ledger_id,dog_id,position,units) SELECT t.id,?,?,? FROM stay_pass_credit_transactions t WHERE t.operation_id=? AND t.lot_id=?`).bind(d.dog_id,index,d.units,op,line.lotId??line.lot_id)));
}
export async function consumedSegments(db,bookingId,fallback){
 if(!await multiPassEnabled(db))return fallback;
 const events=(await db.prepare(`SELECT e.*,o.rowid op_order,COALESCE(s.position,CASE l.source_kind WHEN 'carry_forward' THEN 0 ELSE 1 END) segment_order,e.rowid event_order FROM stay_pass_booking_credit_events e JOIN stay_pass_operations o ON o.id=e.operation_id JOIN stay_pass_credit_lots l ON l.id=e.lot_id LEFT JOIN stay_pass_service_segments s ON s.ledger_id=e.ledger_id AND s.dog_id=e.dog_id WHERE e.booking_id=? AND e.consumed_delta!=0 ORDER BY o.rowid,segment_order,l.expires_at,l.id,e.rowid`).bind(bookingId).all()).results;
 const stack=[];
 for(const e of events){if(e.consumed_delta>0)stack.push({pass_id:e.pass_id,lot_id:e.lot_id,dog_id:e.dog_id,consumed_units:e.consumed_delta,reserved_units:0,coverage_order:stack.length+1});else{let left=-e.consumed_delta;for(let i=stack.length-1;i>=0&&left;i--){const s=stack[i];if(s.lot_id!==e.lot_id||s.dog_id!==e.dog_id)continue;const take=Math.min(left,s.consumed_units);s.consumed_units-=take;left-=take;}if(left)fail('ledger_mismatch');}}
 for(const a of fallback)if(a.reserved_units||a.consumed_units!==stack.filter(s=>s.lot_id===a.lot_id&&s.dog_id===a.dog_id).reduce((n,s)=>n+s.consumed_units,0))fail('ledger_mismatch');
 return stack.filter(s=>s.consumed_units>0);
}
export async function serviceUsage(db,bookingId,passes,{extra=[],restore=[],held=false}={}){
 const rows=(await db.prepare('SELECT pass_id,SUM(consumed_units) used,SUM(reserved_units) held FROM stay_pass_booking_allocations WHERE booking_id=? GROUP BY pass_id').bind(bookingId).all()).results;
 const lots=extra.length||restore.length ? (await db.prepare('SELECT id,pass_id FROM stay_pass_credit_lots WHERE pass_id IN(SELECT value FROM json_each(?))').bind(JSON.stringify(passes.map(p=>p.id))).all()).results : [];
 return passes.map(p=>({pass_id:p.id,pass_number:p.pass_number,units:(rows.find(r=>r.pass_id===p.id)?.[held?'held':'used']||0)+extra.filter(l=>lots.some(v=>v.id===(l.lotId??l.lot_id)&&v.pass_id===p.id)).reduce((n,l)=>n+l.units,0)-restore.filter(l=>lots.some(v=>v.id===l.lot_id&&v.pass_id===p.id)).reduce((n,l)=>n+l.units,0)})).filter(p=>p.units>0);
}
