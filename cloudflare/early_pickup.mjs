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

const stateSql=`SELECT s.intake,s.cloud_revision,s.actual_checkout_at,(SELECT CASE WHEN COUNT(*)=1 AND MIN(customer_id)=s.customer_id THEN MIN(id) END FROM appointments WHERE stay_id=s.id) AS booking_link,s.customer_id,s.status,s.cancelled_at,s.checkin,s.checkout,s.charged_nights,
    s.discount_cents,s.rounding_cents,s.payment_tracking,ROUND(s.agreed_total*100) boarding_cents,
    ${stayExtrasSql()} extra_cents,(SELECT details FROM boarding_charges WHERE stay_id=s.id) details,
    (SELECT value FROM system_settings WHERE key='rates') rate_config,
    EXISTS(SELECT 1 FROM coupon_uses WHERE stay_id=s.id) coupon,
    EXISTS(SELECT 1 FROM transactions WHERE customer_id=s.customer_id AND kind='refund' AND stay_id IS NULL) ambiguous,
    (SELECT json_group_array(json_object('id',d.id,'size',d.size,'rate',sd.nightly_rate_cents))
      FROM stay_dogs sd JOIN dogs d ON d.id=sd.dog_id AND d.customer_id=s.customer_id WHERE sd.stay_id=s.id) dogs,
    (SELECT json_group_array(json_object('customer',customer_id,'kind',kind,'type',payment_type,
      'auto',auto_stay,'method',COALESCE(payment_method,''),'amount',CASE WHEN amount>=0 AND ABS(amount*100-ROUND(amount*100))<0.000001 THEN ROUND(amount*100) END)) FROM transactions WHERE stay_id=s.id) entries
    FROM stays s WHERE s.id=? AND ${authorizedStaff}`;

const fields='intake,cloud_revision,actual_checkout_at,booking_link,customer_id,status,cancelled_at,checkin,checkout,charged_nights,discount_cents,rounding_cents,payment_tracking,boarding_cents,extra_cents,details,rate_config,coupon,ambiguous,dogs,entries';
const snapshot='json_array('+fields+')';
async function reviewed(db,id,day,time,actor){
  const args=[id,actor.id,actor.email];
  const row=await db.prepare(`SELECT state.*,${snapshot} AS snapshot FROM (${stateSql}) state`).bind(...args).first();
  const estimate=pickupEstimate(row,day,time);
  if(estimate.status!=='ready'||row.actual_checkout_at)return {quote:estimate.status==='ready'?manual:estimate};
  let intake;
  try{intake=JSON.parse(row.intake);}catch{return {quote:manual};}
  if(!intake||typeof intake!=='object'||Array.isArray(intake))return {quote:manual};
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([id,day,time,row.snapshot])));
  const token=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  const previous=intake.scheduled_pickup;
  return {row,args,quote:{...estimate,token,can_schedule:!previous||day+'T'+time<previous.day+'T'+previous.time}};
}

export async function readPickupEstimate(db,id,day,time,actor){
  return (await reviewed(db,id,day,time,actor)).quote;
}

export async function savePickupSchedule(db,id,input,actor){
  const {day,time,token}=input;
  const {quote,row,args}=await reviewed(db,id,day,time,actor);
  if(quote.status!=='ready'||!quote.can_schedule||quote.token!==token)return {status:'conflict'};
  const revision=crypto.randomUUID();
  const result=await db.prepare(`UPDATE stays SET intake=json_set(intake,'$.scheduled_pickup',json_object('day',?,'time',?,'boarding_cents',?),'$.pickup_accounting',1),cloud_revision=?
    WHERE id=? AND (SELECT ${snapshot} FROM (${stateSql}))=?`)
    .bind(day,time,quote.estimate-row.extra_cents,revision,id,...args,row.snapshot).run();
  return {status:result.meta.changes===1?'saved':'conflict'};
}

async function savedReview(db,id,bookingId,actor){
  const active=await db.prepare(`SELECT s.intake FROM stays s JOIN appointments a ON a.stay_id=s.id AND a.customer_id=s.customer_id
    WHERE a.id=? AND s.id=? AND s.status='checked_in' AND s.cancelled_at IS NULL AND ${authorizedStaff}`)
    .bind(bookingId,id,actor.id,actor.email).first();
  if(!active)return {quote:{status:'not_found'}};
  let schedule;
  try{schedule=JSON.parse(active.intake)?.scheduled_pickup;}catch{return {quote:manual};}
  if(!schedule)return {quote:manual};
  const state=await reviewed(db,id,schedule.day,schedule.time,actor);
  if(!state.row||state.row.booking_link!==bookingId||state.row.intake!==active.intake||
    state.quote.estimate!==schedule.boarding_cents+state.row.extra_cents)return {quote:manual};
  return state;
}
export async function refundReview(db,id,bookingId,actor){
  if(actor.care_only)return {status:'forbidden'};
  return (await savedReview(db,id,bookingId,actor)).quote;
}
export async function recordPickupRefund(db,id,input,actor){
  if(actor.care_only)return {status:'forbidden'};
  const {bookingId,amount,method,key,token}=input;
  if(input.confirmed!==true||!Number.isSafeInteger(bookingId)||!Number.isSafeInteger(amount)||amount<=0||
    !['cash','transfer'].includes(method)||!/^[0-9a-f]{32}$/.test(key)||!/^[0-9a-f]{64}$/.test(token))return {status:'invalid'};
  const reference=['pickup',actor.id,bookingId,token].join('/');
  const replay=async()=>await db.prepare(`SELECT 1 AS done FROM transactions t WHERE t.stay_id=? AND t.payment_key=?
    AND t.kind='refund' AND t.reference=? AND ROUND(t.amount*100)=? AND t.payment_method=? AND ${authorizedStaff}`)
    .bind(id,key,reference,amount,method,actor.id,actor.email).first();
  if(await replay())return {status:'saved',replayed:true};
  const {quote,row,args}=await savedReview(db,id,bookingId,actor);
  if(quote.status!=='ready'||quote.token!==token||amount>quote.difference)return {status:'conflict'};
  const result=await db.prepare(`INSERT INTO transactions(occurred_on,received_time,kind,category,description,amount,
    customer_id,stay_id,payment_method,payment_key,reference)
    SELECT date('now','+7 hours'),strftime('%H:%M','now','+7 hours'),'refund','ค่าฝากเลี้ยง','คืนเงินรับกลับก่อนนัด',?/100.0,
    s.customer_id,s.id,?,?,? FROM stays s WHERE s.id=? AND (SELECT ${snapshot} FROM (${stateSql}))=?
    AND NOT EXISTS(SELECT 1 FROM transactions WHERE payment_key=?)`)
    .bind(amount,method,key,reference,id,...args,row.snapshot,key).run();
  if(result.meta.changes===1)return {status:'saved'};
  return await replay()?{status:'saved',replayed:true}:{status:'conflict'};
}
