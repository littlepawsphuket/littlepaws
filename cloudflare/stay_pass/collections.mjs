// Public amounts use baht. Stay Pass quotes use satang and four credit units per day.
export const overnightBaht = Object.freeze({small:400, medium:500, large:600, xl:800});
export const monthlyDays = 30;
export function monthlyRates(overnight = overnightBaht) {
  return Object.fromEntries(Object.entries(overnight).map(([size, rate]) =>
    [size, rate * monthlyDays * 70 / 100]));
}

// The existing Signature product keeps its database identity through the cutover.
export const signature = Object.freeze({
  code:'LP-SP-2EDCF164', name:'Signature Stay Pass 45', days:45, months:18,
  discountBps:2500, rolloverDays:5, policy:'1.6'
});
export function signatureTerms(config) {
  return config.credit_units === signature.days * 4 && config.validity_months === signature.months;
}
export const signatureRights = Object.freeze({
  collection:'signature', rollover_limit_units:signature.rolloverDays * 4, first_pass_vip_months:signature.months
});
