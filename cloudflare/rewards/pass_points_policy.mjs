import {instant} from './rules.mjs';
// Owner-approved on 10 Dec 2026. Apply by actual checkout time to new earning
// snapshots only; immutable prior agreements and posted ledger entries remain.
export const vipPassPointsPolicy=Object.freeze({revision:'vip-stay-pass-1x-20261210',effective_at:'2026-12-10T11:18:52.000Z',multiplier:Object.freeze({numerator:1,denominator:1})});
export function passPointsConfig(config,checkoutAt){
 const at=instant(new Date(checkoutAt).toISOString());
 return at>=vipPassPointsPolicy.effective_at?{...config,stay_pass_vip_multiplier:{...vipPassPointsPolicy.multiplier},stay_pass_points_policy:{revision:vipPassPointsPolicy.revision,effective_at:vipPassPointsPolicy.effective_at}}:{...config};
}
export function passPointsMultiplier(config,tier,at=new Date().toISOString()){
 if(tier!=='vip')return 1;const c=passPointsConfig(config,at),ratio=c.stay_pass_vip_multiplier||c.vip_multiplier;return ratio.numerator/ratio.denominator;
}
