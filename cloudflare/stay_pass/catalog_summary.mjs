import {signature,signatureTerms} from './collections.mjs';
import {monthExpiry} from './rules.mjs';
// Read-only catalog presentation. Capacity uses the exact paid-sale definition in quoteSale.
export function packageSummaries(catalog,counts=[],windows=[],pending=[],now=new Date()){
 const at=now.toISOString();
 return catalog.plans.map(plan=>{
  const latest=catalog.versions.find(v=>v.plan_id===plan.id),price=catalog.prices.filter(p=>p.plan_id===plan.id&&p.effective_at<=at).sort((a,b)=>b.effective_at.localeCompare(a.effective_at))[0],effective=catalog.versions.find(v=>v.id===price?.plan_version_id),config=effective?.config,window=windows.find(w=>w.plan_id===plan.id),count=counts.find(c=>c.plan_id===plan.id),sold=Number(count?.sold||0),limit=config?.sales_limit??null,policy=catalog.policies.find(p=>p.version===config?.policy_version),blockers=[];
  if(!price||config?.credit_units===60*4)blockers.push('price_not_available');
  if(config&&policy?.status!=='approved')blockers.push('policy_not_approved');
  if(config){try{monthExpiry(at,config.validity_months);}catch{blockers.push('invalid_validity_months');}}
  if(window&&!window.enabled)blockers.push('sales_closed');
  if(window?.starts_at&&window.starts_at>at)blockers.push('sales_not_started');
  if(window?.ends_at&&window.ends_at<=at)blockers.push('sales_ended');
  if(limit!==null&&sold>=limit)blockers.push('sold_out');
  const remaining=limit===null?null:Math.max(0,limit-sold);
  return {plan_id:plan.id,...(plan.code===signature.code&&config&&signatureTerms(config)?{signature:{discount:config.discount_bps/100,months:signature.months,rollover:signature.rolloverDays}}:{}),sold,buyers:Number(count?.buyers||0),pending:Number(pending.find(p=>p.plan_id===plan.id)?.pending||0),sales_limit:limit,remaining_capacity:remaining,sellable_now:blockers.length?0:remaining,blockers,current_price_id:price?.id||null,current_version_id:effective?.id||null,latest_version_id:latest?.id||null,unpublished_changes:Boolean(latest&&latest.id!==effective?.id),availability:window?{enabled:Boolean(window.enabled),starts_at:window.starts_at,ends_at:window.ends_at}:null};
 });
}
