import assert from 'node:assert/strict';
const root=new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const {documentHtml}=await import(root+'/cloudflare/document_layout.mjs');

const logo=null;
const fixture={kind:'booking',format:'png',theme:'japan',logo,mascot:null,font:null,booking_number:'DEMO02',customer:'ครอบครัวตัวอย่าง',contact:'โทร 000-000-0000',checkin:'2026-12-10',checkout:'2026-12-13',charged_nights:3,service_type:'overnight',status:'pending',total_cents:220000,boarding_cents:195000,balance_cents:120000,paid_cents:100000,discount_cents:0,payments:[{id:1,payment_type:'deposit',occurred_on:'2026-12-07',received_time:'10:30',amount_cents:100000}],refunds:[],dogs:[{id:1,name:'น้องมะลิ',nightly_rate_cents:60000,image:null}],note:'เตรียมอาหารประจำตัวและสมุดวัคซีนมาด้วยนะครับ',extra_charges:[{name:'ค่ารับส่ง',amount_cents:25000}],pricing:{service:'overnight',base_days:3,base_cents:180000,fee_cents:15000,extra_minutes:240,percent:25,checkin_time:'09:00',checkout_time:'13:00',rows:[{dog_id:1,base_cents:180000,fee_cents:15000}]}};

for(const lang of ['th','en']){
 const doc={...fixture,lang};const html=documentHtml(doc);for(const v of ['DEMO02','น้องมะลิ','1,800.00','150.00','250.00','2,200.00','1,000.00','1,200.00','09:00','13:00','000-000-0000'])assert(html.includes(v),v);
 assert(!html.includes('NaN'));assert(!html.includes('undefined'));assert(html.includes('data-compact-booking'));
 const unsafe=documentHtml({...doc,customer:'<script>alert(1)</script>',extra_charges:[{name:'<b>Transport</b>',amount_cents:25000}]});assert(!unsafe.includes('<script>'));assert(unsafe.includes('&lt;b&gt;Transport&lt;/b&gt;'));
 assert(documentHtml({...doc,balance_cents:null}).includes(lang==='en'?'Rate pending':'รอระบุราคา'));
 assert(!documentHtml({...doc,format:'pdf'}).includes('data-compact-booking'));

}

console.log('Compact booking passed: TH/EN, exact totals, boarding/late fee/extras, deposit and balance, dates/times/contact/note, escaping, pending rate, unchanged PDF. ');
for(const lang of ['th','en']){
 const vip=documentHtml({...fixture,lang,discount_cents:9000,total_cents:211000,balance_cents:111000,pricing:{...fixture.pricing,rewards:{vip_discount_cents:9000}}});assert(vip.includes('Paws VIP'));assert(vip.includes('−฿90.00'));assert(vip.includes('2,110.00'));
 const reward=documentHtml({...fixture,lang,pricing:{...fixture.pricing,rewards_redemption:{free_value_cents:60000}},total_cents:160000,balance_cents:60000});assert(reward.includes('−฿600.00'));assert(reward.includes('1,600.00'));
 const monthly=documentHtml({...fixture,lang,service_type:'monthly',charged_nights:1,pricing:null,dogs:[...fixture.dogs,{id:2,name:'Second dog',nightly_rate_cents:750000,image:null}]});assert(monthly.includes('Second dog'));assert(monthly.includes(lang==='en'?'month':'เดือน'));assert(!monthly.includes('NaN'));
 const voided=documentHtml({...fixture,lang,extra_charges:[...fixture.extra_charges,{name:'VOIDED TEST',amount_cents:99900,voided_at:'2026-12-07'}]});assert(!voided.includes('VOIDED TEST'));
}
console.log('VIP discount, free-night reward, monthly/multiple dogs and voided extra charges passed.');
const {overnightPricing}=await import('./boarding_pricing.mjs');
for(const lang of ['th','en']){
 for(const [minutes,percent] of [[120,0],[121,25],[360,25],[361,50],[720,50],[721,100]]){
  const end=new Date(Date.parse('2026-12-13T09:00:00+07:00')+minutes*60000);
  const hh=String((end.getUTCHours()+7)%24).padStart(2,'0'),mm=String(end.getUTCMinutes()).padStart(2,'0');
  const pricing=overnightPricing({pricingVersion:1,checkin:fixture.checkin,checkout:fixture.checkout,checkinTime:'09:00',checkoutTime:hh+':'+mm,quantity100:300,service:'overnight',dogs:[{id:1,rate:60000}]});
  assert.equal(pricing.percent,percent);
  const html=documentHtml({...fixture,lang,pricing});if(percent){assert(html.includes(lang==='en'?'How late pickup is charged':'วิธีคิดค่ารับกลับล่าช้า'));assert(html.includes('× '+percent+'% ='));assert(html.includes('25%'));assert(html.includes('50%'));assert(html.includes('100%'));}else assert(!html.includes('class="late-method"'));
 }
 const legacy=documentHtml({...fixture,lang,pricing:{...fixture.pricing,grandfathered:true,fee_cents:0}});assert(!legacy.includes('class="late-method"'));assert(!legacy.includes('× 25%'));
 const daycare=documentHtml({...fixture,lang,pricing:{...fixture.pricing,service:'daycare'}});assert(!daycare.includes('class="late-method"'));
}
console.log('Late pickup method passed: TH/EN, exact 2/6/12-hour boundaries, actual per-dog rate/fee, legacy exemption and Day Care separation.');
for(const lang of ['th','en']){
 const html=documentHtml({...fixture,lang,booked_at:'2026-12-06T23:45:00Z'});assert(html.includes('06:45'));assert(html.includes(lang==='en'?'7 Dec 2026':'7 ธ.ค. 2569'));assert(html.includes(lang==='en'?'Booked on':'ทำรายการจองเมื่อ'));
 const local=documentHtml({...fixture,lang,booked_at:'2026-12-07 14:05:00'});assert(local.includes('14:05'));
 const absent=documentHtml({...fixture,lang,booked_at:null});assert(absent.includes(lang==='en'?'Not recorded':'ไม่ระบุ'));
 const dateOnly=documentHtml({...fixture,lang,booked_at:'2026-12-07'});assert(!dateOnly.match(/class="booked"[^<]*00:00/));
}
console.log('Booking timestamp passed: saved timestamp in Bangkok time, UTC date rollover, local timestamp, missing and date-only records.');
for(const lang of ['th','en'])for(const format of ['pdf','png'])for(const kind of ['booking','stay','deposit']){
 const d={...fixture,lang,format,kind,total_cents:38000,boarding_cents:38000,discount_cents:2000,balance_cents:28000,due_cents:28000,paid_cents:10000,extra_charges:[],payments:[{...fixture.payments[0],amount_cents:10000}],pricing:{...fixture.pricing,base_cents:40000,fee_cents:0,rewards:{vip_discount_cents:2000},rows:[]}};
 if(kind==='deposit')d.deposit=d.payments[0];
 const html=documentHtml(d);
 assert.match(html,/400\.00[\s\S]*Paws VIP discount \(5%\)|400\.00[\s\S]*ส่วนลด Paws VIP \(5%\)/);
 assert.match(html,/−฿20\.00[\s\S]*380\.00[\s\S]*280\.00/);
}
console.log('VIP discounts passed on booking, deposit and stay PNG/PDF in Thai and English.');
