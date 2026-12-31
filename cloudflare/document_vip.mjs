// Amounts come from the agreed booking, never from the customer's current membership.
export function documentVip(doc){
 const p=doc.pricing,pass=p?.stay_pass||doc.stay_pass;
 const regular=p?.rewards?.vip_discount_cents||0;
 const topup=pass?.settlement?.vip_discount_cents||0;
 const discount=regular+topup;
 if(!Number.isSafeInteger(discount)||discount<=0||!Number.isSafeInteger(doc.total_cents)||
   (doc.kind!=='stay'&&doc.balance_cents===null))return null;
 const en=doc.lang==='en';
 const rate=!pass&&!p?.extensions?.length&&p?.base_cents>0?regular*100/p.base_cents:null;
 return {discount,before:doc.total_cents+discount,other:Math.max(0,(doc.discount_cents||0)-regular),
  label:(en?'Paws VIP discount':'ส่วนลด Paws VIP')+(Number.isInteger(rate)&&rate>0&&rate<=100?' ('+rate+'%)':''),
  beforeLabel:en?'Total before VIP discount':'ยอดก่อนหักส่วนลด VIP',
  afterLabel:en?'Total after VIP discount':'ยอดสุทธิหลังลด VIP'};
}
