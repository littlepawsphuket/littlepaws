import assert from 'node:assert/strict';
import {documentHtml} from './document_layout.mjs';
import {selectReceiptPayment} from './stay_receipt.mjs';
import {overnightPricing} from './boarding_pricing.mjs';
const checkin='2027-01-02',checkout='2027-01-05';
const pricing=overnightPricing({pricingVersion:1,service:'overnight',checkin,checkout,checkinTime:'09:00',checkoutTime:'17:00',quantity100:300,dogs:[{id:1,rate:40000}]});
const payment={id:81,transaction_kind:'income',occurred_on:'2027-01-01',received_time:'14:25',amount_cents:50000,payment_type:'deposit'};
export const sample={id:42,kind:'stay',format:'png',lang:'th',customer:'คุณฟ้า (ตัวอย่าง)',stay_number:'DEMO42',checkin,checkout,
 status:'completed',service_type:'overnight',charged_nights:3,pricing,boarding_cents:140000,total_cents:155000,paid_cents:155000,due_cents:0,
 dogs:[{id:1,name:'โมจิ',nightly_rate_cents:40000}],extra_charges:[{name:'อาบน้ำ',amount_cents:15000},{name:'removed',amount_cents:25000,voided_at:'2027-01-01'}],
 payments:[payment,{...payment,id:82,payment_type:'additional',occurred_on:checkout,amount_cents:105000,received_time:'17:00'}],payment_deletions:[],refunds:[],timeline_views:[]};
const render=(id,changes={})=>documentHtml({...sample,...changes,receiptPayment:selectReceiptPayment(sample,id)});
const first=render(81),last=render(82);
assert.match(first,/LP-42-81/);assert.match(first,/฿500.00/);assert.doesNotMatch(first,/฿1,050.00|removed/);
assert.match(last,/LP-42-82/);assert.match(last,/฿1,050.00/);
for(const s of [first,last])for(const str of ['8 ชม. 0 นาที','฿200.00','฿1,200.00','฿150.00','฿1,550.00','50%'])assert(s.includes(str));
for(const changes of [{amount_cents:0},{payment_method:'advance'},{transaction_kind:'refund'},{payment_type:'other'}])assert.equal(selectReceiptPayment({payments:[{...payment,...changes}]},81),undefined);
assert.equal(selectReceiptPayment(sample,12),undefined);
assert.match(render(81,{lang:'en',pricing:null}),/Agreed services/);
assert.match(render(81,{customer:'<script>'}),/&lt;script&gt;/);
assert.match(render(81,{pricing:{...pricing,rewards:{vip_discount_cents:6000}},discount_cents:6000,boarding_cents:134000}),/Paws VIP/);
assert.match(render(81,{pricing:{...pricing,stay_pass:{credit_units:8,settlement:{rows:[{base_cash_cents:40000}],late_cash_cents:20000}}},boarding_cents:60000}),/฿400.00/);
console.log('Stay receipts passed');
