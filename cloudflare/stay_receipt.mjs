import {documentVip} from './document_vip.mjs';
import {grandfatheredExtensionComponents} from './boarding_pricing.mjs';

export function selectReceiptPayment(stay,id){
 return stay.payments.find(p=>p.id===id && p.transaction_kind==='income' && p.amount_cents>0 &&
   p.payment_method!=='advance' && ['deposit','checkin','additional'].includes(p.payment_type));
}

// The payment is fixed. Service details and balances describe the latest stay.
export function stayReceipt(d,{escape:e,picture,money}){
 const en=d.lang==='en',t=(th,eng)=>en?eng:th,p=d.receiptPayment,b=d.pricing;
 const fmt=new Intl.DateTimeFormat(en?'en-GB':'th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'});
 const date=(day,time)=>fmt.format(new Date(day))+(time?' · '+time:'');
 const row=(label,value,cls='')=>`<div class="row ${cls}"><span>${e(label)}</span><b>${e(value)}</b></div>`;
 const amount=(label,n)=>row(label,money(n));
 const title=t('ใบเสร็จรับเงิน','Payment receipt');
 const ref='LP-'+d.id+'-'+p.id;
 const purpose={deposit:t('มัดจำ','Deposit'),checkin:t('ชำระวันเข้าพัก','At check-in'),additional:t('ชำระเพิ่มเติม','Additional payment')}[p.payment_type];
 const overnight=d.service_type==='overnight',monthly=d.service_type==='monthly';
 const duration=d.charged_nights+' '+(monthly?t('เดือน','month(s)'):overnight?t('คืน','night(s)'):t('วัน','day(s)'));
 const vip=documentVip(d),pass=b?.stay_pass||d.stay_pass,settle=pass?.settlement;
 const late=pass?settle?.late_cash_cents:grandfatheredExtensionComponents(b,{...d,total_cents:d.boarding_cents})?.fee_cents??b?.fee_cents;
 const mins=b?.extra_minutes;
 const overtime=Number.isSafeInteger(mins)?' · '+Math.floor(mins/60)+t(' ชม. ','h ')+mins%60+t(' นาที','m'):'';
 const pct=late>0 && Number.isSafeInteger(b?.percent) && b.percent>0 && !pass && b.fee_cents===late?' ('+b.percent+'%)':'';
 const extras=(d.extra_charges||[]).filter(x=>!x.voided_at);
 const boarding=d.boarding_cents;
 const discount=(vip?.discount||0)+(vip?.other??d.discount_cents??0);
 const reward=b?.rewards_redemption;
 const base=pass?settle?.rows?.reduce((n,r)=>n+(r.base_cash_cents??NaN),0):b?.base_cents;
 const fees=(reward?.cancellation_cash_fees_cents||0)+(pass?.cancellation_cash_fees_cents||0);
 const free=reward?.free_value_cents||0;
 let lines='';
 if(pass&&Number.isFinite(pass.credit_units))lines+=row('Stay Pass',pass.credit_units/4+t(' วัน',' days'));
 if(Number.isSafeInteger(base)&&Number.isSafeInteger(late)&&base+late+fees-discount-free===boarding){
  lines+=amount((pass?t('ค่าฝากส่วนเกินสิทธิ์','Uncovered boarding'):t('ค่าฝาก','Boarding'))+' · '+duration,base);
  if(overnight)lines+=amount(t('รับกลับล่าช้า','Late pickup')+overtime+pct,late);
  if(fees)lines+=amount(t('ค่าธรรมเนียมยกเลิก','Cancellation charges'),fees);
  if(free)lines+=amount(t('สิทธิ์พักฟรี','Free nights'),-free);
 }else{
  lines+=amount(t('ค่าบริการตามข้อตกลง','Agreed services')+' · '+duration,boarding+discount);
  if(overnight&&overtime)lines+=row(t('เวลาส่วนเกิน','Extra time'),overtime.slice(3));
 }
 if(vip)lines+=amount(t('ส่วนลด Paws VIP','Paws VIP discount'),-vip.discount);
 if(discount>(vip?.discount||0))lines+=amount(t('ส่วนลดอื่น','Other discounts'),(vip?.discount||0)-discount);
 for(const x of extras)lines+=amount(x.name,x.amount_cents);
 const total=d.current_total_cents??d.total_cents;
 if(total!==d.total_cents)lines+=amount(t('ปรับยอดการเข้าพัก','Stay adjustment'),total-d.total_cents);
 const note=overnight&&!b?.grandfathered?t('คิดค่าฝากรอบละ 24 ชม. เวลาส่วนเกินไม่เกิน 2 ชม. ฟรี เกิน 2 ถึง 6 ชม. คิด 25% เกิน 6 ถึง 12 ชม. คิด 50% เกิน 12 ชม. คิด 100% ของราคาต่อวันของน้องแต่ละตัว','Per 24 hours. First 2 hours over are free. Over 2 to 6 hours: 25%, over 6 to 12: 50%, over 12: 100% of each pet’s daily rate.'):'';
 return `<!doctype html><html lang="${d.lang}"><meta charset="utf-8"><title>${title} · ${ref}</title><style>
 ${d.font?"@font-face{font-family:LP;src:url('"+d.font+"')}":''}
 *{box-sizing:border-box}body{margin:0;background:#f6ecdd;color:#472817;font:17px/1.45 LP,'Sukhumvit Set',sans-serif;padding:15px;overflow-wrap:anywhere}
 main{background:#fffdf8;border:1px solid #dec6a5;border-radius:22px;padding:22px;max-width:690px;margin:auto}
 header,.row,.dates{display:flex;justify-content:space-between;align-items:center;gap:10px}
 header{border-bottom:1px solid #dec6a5;padding-bottom:15px;text-align:right}
 img{width:141px}h1{font-size:25px;margin:0}small{font-size:15px;color:#785a46}
 .paid{background:#235540;color:white;padding:14px 16px;margin:18px 0;border-radius:16px;text-align:center}
 strong{display:block;font-size:36px;line-height:1.35}.dates{background:#f8efdf;border-radius:12px;padding:12px;margin:14px 0;font-size:15px}
 .dates div:last-child,b{text-align:right}.row{padding:5px 0}.row b{max-width:65%;flex-shrink:0}
 h2{font-size:19px;margin:15px 0 4px}.sum{border-top:1px dashed #caa474;margin-top:8px;font-weight:bold;padding-top:10px}
 .balance{color:#235540;font-size:20px;font-weight:bold}
 aside{background:#edf3ed;border-radius:12px;padding:12px;margin-top:12px;font-size:15px;color:#294b3b}
 footer{text-align:center;margin-top:16px;font:italic bold 16px Georgia}
 @media print{body{background:white;padding:0;font-size:14px}main{padding:14px}.row,aside,.paid{break-inside:avoid}*{print-color-adjust:exact}}
 </style><main><header>${picture(d.logo,'Little Paws')||'Little Paws Homestay Phuket'}<div><h1>${title}</h1><small>${ref}</small></div></header>
 <div class="paid">${t('รับชำระครั้งนี้','Received this payment')} · ${purpose}<strong>${money(p.amount_cents)}</strong>${e(date(p.occurred_on,p.received_time))}</div>
 ${row(t('ลูกค้า','Customer'),d.customer)}${row(t('เลขที่เข้าพัก','Stay'),d.stay_number||String(d.id))}
 <div class="dates"><div>${t('เข้าพัก','Arrival')}<br><b>${e(date(d.checkin,b?.checkin_time))}</b></div>→<div>${t('รับกลับ','Pickup')}<br><b>${e(date(d.checkout,b?.checkout_time))}</b></div></div>
 ${d.dogs.map(x=>row(x.name,Number.isFinite(x.nightly_rate_cents)&&overnight?money(x.nightly_rate_cents)+t(' / วัน',' / day'):duration)).join('')}
 <h2>${t('สรุปค่าใช้จ่ายล่าสุด','Current stay charges')}</h2>${lines}
 ${row(t('ยอดสุทธิ','Total'),money(total),'sum')}
 ${amount(t('ชำระสะสม (รวมครั้งนี้)','Paid to date (incl. this payment)'),d.paid_cents)}
 ${d.due_cents==null?'':row(t('คงเหลือล่าสุด','Current balance'),money(d.due_cents),'balance')}
 ${note?`<aside><b>${t('วิธีคิดค่ารับกลับล่าช้า','Late pickup policy')}</b><br>${note}</aside>`:''}
 <footer>Little Paws, Big Love.</footer></main></html>`;
}
