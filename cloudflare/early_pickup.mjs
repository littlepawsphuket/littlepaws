import {overnightPricing} from './boarding_pricing.mjs';
import {configuredRates} from './booking_writes.mjs';
import {validDay} from './bookings.mjs';
import {stayExtrasSql} from './booking_extras.mjs';
import {authorizedStaff} from './stay_payments.mjs';

const manual={status:'manual_review'};
const instant=(day,time)=>Date.parse(day+'T'+time+':00+07:00');
const validTime=time=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
const cents=value=>Number.isSafeInteger(value)&&value>=0;

export function pickupEstimate(row,day,time){
  if(!row)return {status:'not_found'};
  if(row.status!=='checked_in'||row.cancelled_at)return {status:'closed'};
  if(!validDay(day)||!validTime(time))return {status:'invalid'};
  let price;
  try{price=JSON.parse(row.details);}catch{return manual;}
  if(price?.version!==1||price.service!=='overnight'||price.stay_pass||price.rewards_redemption||
    price.grandfathered||price.rewards?.vip_discount_applied||price.booking_cash_adjustment_cents||price.extensions?.length||row.discount_cents||row.rounding_cents||
    row.coupon||row.ambiguous||row.payment_tracking!==1)return manual;
  if(!validDay(row.checkin)||!validDay(row.checkout)||price.base_days!==row.charged_nights||price.checkout!==row.checkout||price.checkin!==row.checkin||!validTime(price.checkin_time)||!validTime(price.checkout_time))return manual;
  const start=instant(row.checkin,price.checkin_time),oldEnd=instant(row.checkout,price.checkout_time),end=instant(day,time);
  if(end<=start||end>=oldEnd)return {status:'invalid'};
  const units=ms=>Math.max(1,Math.floor(ms/86400000));
  if(units(oldEnd-start)!==row.charged_nights||!cents(row.extra_cents)||!cents(row.boarding_cents))return manual;
  const rates=configuredRates(row.rate_config).overnight;
  const dogs=JSON.parse(row.dogs);
  if(!dogs.length||price.rows?.length!==dogs.length||dogs.some(d=>!cents(d.rate)||!d.rate||
    d.rate!==rates[d.size]*100||!price.rows.some(r=>r.dog_id===d.id&&r.rate_cents===d.rate)))return manual;
  function cost(checkout,checkoutTime,quantity){
    const q=overnightPricing({pricingVersion:1,service:'overnight',checkin:row.checkin,checkinTime:price.checkin_time,checkout,checkoutTime,quantity100:quantity*100,dogs});
    return q.base_cents+q.fee_cents;
  }
  if(cost(row.checkout,price.checkout_time,row.charged_nights)!==row.boarding_cents)return manual;
  let paid=0,refunded=0;
  for(const t of JSON.parse(row.entries)){
    if(!cents(t.amount)||t.customer!==row.customer_id||t.auto||!['','cash','transfer','เงินสด','โอนเงิน'].includes(t.method))return manual;
    if(t.kind==='income'&&['deposit','checkin','additional'].includes(t.type))paid+=t.amount;
    else if(t.kind==='refund'&&!t.type)refunded+=t.amount;
    else return manual;
  }
  if(refunded>paid)return manual;
  const estimate=cost(day,time,units(end-start))+row.extra_cents;
  return {status:'ready',agreed:row.boarding_cents+row.extra_cents,estimate,net:paid-refunded,refunded,difference:paid-refunded-estimate};
}

export async function readPickupEstimate(db,id,day,time,actor){
  const row=await db.prepare(`SELECT s.customer_id,s.status,s.cancelled_at,s.checkin,s.checkout,s.charged_nights,
    s.discount_cents,s.rounding_cents,s.payment_tracking,ROUND(s.agreed_total*100) boarding_cents,
    ${stayExtrasSql()} extra_cents,(SELECT details FROM boarding_charges WHERE stay_id=s.id) details,
    (SELECT value FROM system_settings WHERE key='rates') rate_config,
    EXISTS(SELECT 1 FROM coupon_uses WHERE stay_id=s.id) coupon,
    EXISTS(SELECT 1 FROM transactions WHERE customer_id=s.customer_id AND kind='refund' AND stay_id IS NULL) ambiguous,
    (SELECT json_group_array(json_object('id',d.id,'size',d.size,'rate',sd.nightly_rate_cents))
      FROM stay_dogs sd JOIN dogs d ON d.id=sd.dog_id AND d.customer_id=s.customer_id WHERE sd.stay_id=s.id) dogs,
    (SELECT json_group_array(json_object('customer',customer_id,'kind',kind,'type',payment_type,
      'auto',auto_stay,'method',COALESCE(payment_method,''),'amount',CASE WHEN amount>=0 AND ABS(amount*100-ROUND(amount*100))<0.000001 THEN ROUND(amount*100) END)) FROM transactions WHERE stay_id=s.id) entries
    FROM stays s WHERE s.id=? AND ${authorizedStaff}`).bind(id,actor.id,actor.email).first();
  return pickupEstimate(row,day,time);
}
