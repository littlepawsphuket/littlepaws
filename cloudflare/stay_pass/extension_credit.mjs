import {allocatableLots,allocateBookingLots} from './lot_allocation.mjs';
import {fail} from './rules.mjs';

// The checkout review has already verified the active agreement, its payments,
// linked cards and consumed lots. Only cover new, as-yet unpaid extension time.
export async function applyExtensionCredits(db,{stay,original,timing,settlement:s,lots,nowAt,regularCash}){
 if(stay.payment_tracking!==1||original.service!=='overnight'||timing.actual_checkout_at!==original.checkout_at||
    timing.quantity100!==stay.charged_nights*100||s.rows.some(r=>r.before_units!==r.after_units)||
    s.restored_units||s.extra_covered_units||s.blockers.length)fail('invalid_extension');
 const first=await db.prepare(`SELECT json_extract(snapshot,'$.review.agreement_snapshot.settlement.rows') AS initial_rows
  FROM stay_pass_stay_extensions WHERE stay_id=? ORDER BY sequence LIMIT 1`).bind(stay.id).first();
 if(!first?.initial_rows)fail('no_extension_balance');
 const baseline=JSON.parse(first.initial_rows);
 const eligible=allocatableLots(lots,nowAt,original.checkout_at);
 let available=eligible.reduce((sum,l)=>sum+l.available_units,0);
 if(!available)fail('no_credit_coverage');
 // Money already received, fees, non-boarding extras and the original agreement
 // cannot be traded for credits. Use the same whole-baht pricing as checkout.
 let unpaid=s.original_cash_cents-s.paid_cents;
 const distribution=[];
 for(const row of s.rows){
  const start=baseline.find(r=>r.dog_id===row.dog_id);
  if(!start)fail('checkout_review_required');
  const protectedUnits=start.total_units-start.covered_units;
  const limit=Math.min(available,row.cash_units-protectedUnits);
  let units=0,charge=row.cash_cents;
  for(let n=1;n<=limit;n++){
   const next=regularCash(row,row.after_units,row.before_covered_units+n,original.service,original.regular_baseline);
   if(next<start.cash_cents||row.cash_cents-next>unpaid)break;
   if(next<charge){units=n;charge=next;}
  }
  if(!units)continue;
  distribution.push({dog_id:row.dog_id,covered_units:units});
  const reduction=row.cash_cents-charge;
  unpaid-=reduction;available-=units;
  row.extra_covered_units=units;row.after_covered_units+=units;row.cash_units-=units;row.cash_cents=charge;
  s.extra_covered_units+=units;s.cash_cents-=reduction;
 }
 if(!s.extra_covered_units)fail('no_extension_balance');
 s.extra_lines=allocateBookingLots(eligible,distribution,null);
 s.net_credit_change_units=-s.extra_covered_units;
 s.remaining_after_units-=s.extra_covered_units;
 s.available_after_units-=s.extra_covered_units;
}
