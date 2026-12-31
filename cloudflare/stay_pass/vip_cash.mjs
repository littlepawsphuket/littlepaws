// Discount only new cash beyond the original agreement. Pass credits are never discounted.
import {roundedDivision,effectiveTier} from '../rewards/rules.mjs';
import {membershipView} from '../rewards/membership.mjs';
import {rewardsConfig} from '../rewards/settings.mjs';
import {cashTopupCents} from './settlement.mjs';
import {fail} from './rules.mjs';

export async function vipRate(db,customer,at){
 let member;
 try{member=await db.prepare('SELECT * FROM rewards_memberships WHERE customer_id=?').bind(customer).first();}
 catch(e){if(/no such table.*rewards_memberships/i.test(e.message))return 0;throw e;}
 if(!member||effectiveTier(await membershipView(db,member,at),at)!=='vip')return 0;
 return (await rewardsConfig(db,at)).vip_discount_basis_points;
}

// Keep prior discounts fixed if membership expires or the rate changes mid-stay.
// Shortening and later pass purchases remove the newest cash portions first.
export function vipBands(row,gross,bps){
 if(gross===null)return null;
 const prior=row.cash_cents+(row.vip_discount_cents||0);
 const bands=(row.vip_cash||[]).filter(b=>b.start<gross).map(b=>({...b,end:Math.min(gross,b.end)}));
 if(bps>0&&gross>prior){
  const last=bands.at(-1);
  if(last?.end===prior&&last.bps===bps)last.end=gross;
  else bands.push({start:prior,end:gross,bps});
 }
 return bands.length?bands:null;
}

export function vipCash(row,gross){
 return (row.vip_cash||[]).reduce((net,band)=>{
  const amount=Math.max(0,Math.min(gross,band.end)-band.start);
  return net-roundedDivision(BigInt(amount)*BigInt(band.bps),10000n);
 },gross);
}

// Restore the same agreed cash rate on later checkout, shortening or conversion to credits.
export function reconcileVip(s,original,timing,baseline){
 if(s.cash_cents===null)return;
 let discount=0;
 for(const r of s.rows){
  if(!r.vip_cash)continue;
  const fixed=baseline?.rows.find(b=>b.dog_id===r.dog_id)?.cash_cents??0;
  const gross=units=>fixed+cashTopupCents(Math.max(0,units-(baseline?.units_per_dog??0)-r.after_covered_units),r.regular_rate_cents,'overnight');
  const full=gross(r.after_units),base=gross(timing.quantity100/25);
  if(vipCash(r,full)!==r.cash_cents)fail('checkout_review_required');
  r.vip_cash=vipBands({...r,cash_cents:full},full,0);
  r.vip_discount_cents=full-r.cash_cents;
  r.base_cash_cents=vipCash(r,base);
  r.late_cash_cents=r.cash_cents-r.base_cash_cents;
  discount+=r.vip_discount_cents;
 }
 if(discount||original.vip_discount_cents){
  s.vip_discount_cents=discount;
  s.added_vip_discount_cents=discount-(original.vip_discount_cents||0);
 }
}
