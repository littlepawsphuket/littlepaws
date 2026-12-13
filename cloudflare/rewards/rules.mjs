import {thaiDay,oneYearExpiry,cancellationQuote} from '../stay_pass/rules.mjs';

export const STAMP_SCALE=10000;
export const legacyInitialRewards=Object.freeze({version:'1.1',policy_revision:'vip-10000-20261128',qualification_cents:1000000,renewal_cents:1000000,
 vip_discount_basis_points:500,daycare_discount_enabled:false,
 base_stamp_units:{small:10000,medium:12500,large:15000},redemption_units:{small:150000,medium:187500,large:225000},
 vip_multiplier:{numerator:3,denominator:2},daycare_multiplier:{numerator:1,denominator:2},
 birthday_budget_min_cents:20000,birthday_budget_max_cents:30000,priority_days:7});
// Current defaults; stored agreements and redemption snapshots retain their original rules.
export const initialRewards=Object.freeze({...legacyInitialRewards,version:'1.2',policy_revision:'paws-points-20261129',base_stamp_units:{...legacyInitialRewards.base_stamp_units,xl:20000},redemption_units:{small:150000,medium:200000,large:250000,xl:300000},include_late_pickup_spending:true});
export const pendingPolicies=Object.freeze(['birthday_claim_window','mixed_service_discount_allocation','public_summary_consent_scope','leap_day_anniversary']);
export function fail(code){throw Object.assign(new Error(code),{code});}
export function integer(value,min=0,max=Number.MAX_SAFE_INTEGER){if(!Number.isSafeInteger(value)||value<min||value>max)fail('invalid_number');return value;}
export function instant(value){if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value)||!Number.isFinite(Date.parse(value)))fail('invalid_instant');const normalized=new Date(value).toISOString();if(normalized.replace('.000Z','Z')!==value.replace('.000Z','Z'))fail('invalid_instant');return normalized;}
export function exactDivision(numerator,denominator){if(denominator<=0n)fail('invalid_number');if(numerator%denominator)fail('precision_approval_required');const n=Number(numerator/denominator);return integer(n);}
export function roundedDivision(n,d){if(n<0n||d<=0n)fail('invalid_number');return integer(Number((2n*n+d)/(2n*d)));}
// Owner approved nearest 0.0001, half upward, once per pet service line.
export function stampRefundSlice(totalUnits,totalQuantity,beforeQuantity,afterQuantity){integer(totalUnits);integer(totalQuantity,1);integer(beforeQuantity,0,totalQuantity);integer(afterQuantity,beforeQuantity,totalQuantity);return roundedDivision(BigInt(totalUnits)*BigInt(afterQuantity),BigInt(totalQuantity))-roundedDivision(BigInt(totalUnits)*BigInt(beforeQuantity),BigInt(totalQuantity));}
export function stampUnits(text){if(typeof text!=='string'||!/^\d{1,9}(?:\.\d{1,4})?$/.test(text))fail('invalid_stamp');const [whole,fraction='']=text.split('.');return integer(Number(whole)*STAMP_SCALE+Number(fraction.padEnd(4,'0')));}
export function stampLabel(value){integer(value);return `${Math.floor(value/STAMP_SCALE)}${value%STAMP_SCALE?'.'+String(value%STAMP_SCALE).padStart(4,'0').replace(/0+$/,''):''}`;}
export function earnedStampUnits({size,tier,service,quantity_units,paid_cents,entitled_cents,settled,completed,funding='cash'},config=initialRewards){
 if(!Object.hasOwn(config.base_stamp_units,size)||!['member','vip'].includes(tier)||!['overnight','daycare','monthly'].includes(service)||!['cash','stay_pass','free'].includes(funding))fail('invalid_service');
 integer(quantity_units,1);integer(paid_cents);integer(entitled_cents,1);integer(config.base_stamp_units[size],1);
 if(settled!==true||completed!==true||funding==='free'||funding==='stay_pass'&&config.stay_pass_earning!==true)return 0;
 if(service==='monthly'){
  if(config.monthly_earning!==true)return 0;
  if(funding!=='cash'||quantity_units%STAMP_SCALE!==0)fail('monthly_cycle_review_required');
  integer(config.monthly_stamp_units?.[size],1);
  const m=tier==='vip'?config.vip_multiplier:{numerator:1,denominator:1};
  return roundedDivision(BigInt(config.monthly_stamp_units[size])*BigInt(m.numerator)*BigInt(quantity_units),BigInt(m.denominator)*BigInt(STAMP_SCALE));
 }
 // Quantity is fixed-point 1/10000 of a service unit, never a floating point number.
 const m=tier==='vip'?(funding==='stay_pass'&&config.stay_pass_vip_multiplier?config.stay_pass_vip_multiplier:config.vip_multiplier):{numerator:1,denominator:1},s=service==='daycare'?config.daycare_multiplier:{numerator:1,denominator:1};
 for(const ratio of [m,s]){integer(ratio.numerator,1);integer(ratio.denominator,1);}
 const paid=funding==='stay_pass'?entitled_cents:Math.min(paid_cents,entitled_cents);
 return roundedDivision(BigInt(config.base_stamp_units[size])*BigInt(m.numerator)*BigInt(s.numerator)*BigInt(quantity_units)*BigInt(paid),BigInt(m.denominator)*BigInt(s.denominator)*BigInt(STAMP_SCALE)*BigInt(entitled_cents));
}
export function redemptionUnits(lines,config=initialRewards){if(!Array.isArray(lines)||!lines.length||lines.length>100)fail('invalid_lines');let total=0;const seen=new Set();for(const line of lines){integer(line.dog_id,1);integer(line.nights,1,366);if(seen.has(line.dog_id)||!Object.hasOwn(config.redemption_units,line.size))fail('invalid_lines');seen.add(line.dog_id);total+=integer(config.redemption_units[line.size],1)*line.nights;integer(total);}return total;}
export function refundStampUnits({units,arrival,notified,cause}){integer(units,1);const quote=cancellationQuote({units:100,arrival,notified,cause});const returned=roundedDivision(BigInt(units)*BigInt(100-quote.percent),100n);return {notice_calendar_days:quote.notice_calendar_days,percent:quote.percent,returned_units:returned,deduct_units:units-returned};}
export function stampExpiry(earnedAt){instant(earnedAt);return oneYearExpiry(earnedAt);}
export function vipDiscount({tier,service,amount_cents,other_discount=false,funding='cash'},config=initialRewards){
 integer(amount_cents);if(!['member','vip'].includes(tier)||!['overnight','daycare'].includes(service)||!['cash','stay_pass','free'].includes(funding))fail('invalid_service');
 const eligible=tier==='vip'&&funding==='cash'&&!other_discount&&(service==='overnight'||config.daycare_discount_enabled);
 const discount=eligible?exactDivision(BigInt(amount_cents)*BigInt(integer(config.vip_discount_basis_points,0,10000)),10000n):0;
 return {before_cents:amount_cents,discount_cents:discount,net_cents:amount_cents-discount};
}
export function qualification(spending,threshold=initialRewards.qualification_cents){integer(spending);integer(threshold,1);return {qualified:spending>=threshold,remaining_cents:Math.max(0,threshold-spending),progress_basis_points:Math.min(10000,Number(BigInt(spending)*10000n/BigInt(threshold)))};}
export function rollingStart(at){const day=thaiDay(instant(at));if(day.endsWith('-02-29'))fail('leap_day_approval_required');return `${Number(day.slice(0,4))-1}${day.slice(4)}T00:00:00+07:00`;}
export function effectiveTier(member,at){at=instant(at);return member?.tier==='vip'&&member.vip_starts_at&&member.vip_expires_at&&instant(member.vip_starts_at)<=at&&at<instant(member.vip_expires_at)?'vip':'member';}
export function redemptionChoices(balance,config=initialRewards){integer(balance);return Object.entries(config.redemption_units).map(([size,cost])=>({size,cost_units:cost,available_nights:Math.floor(balance/cost),needed_units:Math.max(0,cost-balance)}));}
