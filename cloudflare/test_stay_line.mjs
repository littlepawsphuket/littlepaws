import assert from 'node:assert/strict';
import {stayLineText,linePreview} from './stay_line.mjs';
const entry={before:{checkout:'2026-12-25',time:'08:00',total_cents:0},added_cents:140000,reason:'internal'};
const row={base_cash_cents:120000,base_cash_units:12,regular_rate_cents:40000,late_cash_cents:20000,late_cash_units:2};
const pricing={checkin_time:'08:00',checkout_time:'15:00',extensions:[entry],stay_pass:{credit_units:28,settlement:{cash_cents:140000,rows:[row]}}};
const stay={customer:'คุณทดสอบ',dogs:[{name:'A'},{name:'B'}],checkin:'2026-12-18',checkout:'2026-12-28',charged_nights:10,total_cents:140000,paid_cents:0,due_cents:140000,pricing};
const text=stayLineText(stay);
for(const part of ['A, B','28 ธ.ค. 2569 15:00','7 วัน','3 คืน × 400 บาท = 1,200 บาท','0.5 วัน = 200 บาท','ต้องชำระ 1,400 บาท'])assert.ok(text.includes(part),text);
assert.doesNotMatch(text,/internal|คุณคุณ/);
const cancelled=stayLineText({...stay,status:'cancelled'});
assert.match(cancelled,/ยกเลิกการเข้าพัก/);
assert.doesNotMatch(cancelled,/บาท|ชำระ|ต่อวันพัก/);
const plain={...stay,pricing:null,service_type:'overnight',intake:{arrival_time:'09:00',pickup_time:'18:00'}};
const basic=stayLineText(plain);
assert.match(basic,/ฝากค้างคืน[\s\S]*09:00[\s\S]*18:00[\s\S]*ยอดรวมทั้งหมด 1,400 บาท/);
assert.doesNotMatch(basic,/เดิม|ต่อพัก|ต่อวันพัก|undefined/);
assert.match(stayLineText({...plain,service_type:'monthly',charged_nights:1}),/1 เดือน/);
assert.match(stayLineText({...plain,service_type:'daycare',due_cents:0,paid_cents:140000},true),/Day care[\s\S]*No outstanding balance/);
assert.doesNotMatch(stayLineText({...plain,due_cents:null}),/ค้างชำระ|ต้องชำระ/);
assert.match(stayLineText({...stay,pricing:{...pricing,extensions:[]}}),/Stay Pass รวม 7 วัน/);
const partial={...stay,total_cents:150000,paid_cents:100000,due_cents:50000,extra_charges:[{amount_cents:10000},{amount_cents:60000,voided_at:'x'}]};
assert.match(stayLineText(partial),/อื่น ๆ 100 บาท[\s\S]*ชำระแล้ว 1,000 บาท\nยอดคงเหลือที่ต้องชำระ 500 บาท/);
const regular={...stay,pricing:{...pricing,stay_pass:null,extensions:[{...entry,added_cents:100000},{...entry,added_cents:40000}]}};
assert.match(stayLineText(regular,true),/Net extension \(included\) 1,400 THB/);
assert.match(stayLineText({...regular,intake:{scheduled_pickup:{day:'2026-12-27',time:'17:00'}},current_total_cents:100000,due_cents:100000}),/27 ธ.ค. 2569 17:00[\s\S]*ต้องชำระ 1,000/);
const credited=stayLineText({...stay,total_cents:0,due_cents:0,pricing:{...pricing,extension_credits:[{covered_cents:140000}]}});
assert.doesNotMatch(credited,/1,400/);
assert.match(credited,/ไม่มียอดค้างชำระ/);
console.log(text);
if(process.env.PLAYWRIGHT_MODULE){
  const {webkit}=await import(process.env.PLAYWRIGHT_MODULE);
  const browser=await webkit.launch({executablePath:process.env.WEBKIT_BIN});
  try{
    const page=await browser.newPage({viewport:{width:375,height:700}});
    await page.addScriptTag({content:linePreview.toString()});
    await page.evaluate(text=>{
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>window.copied=value}});
      document.body.append(window.linePreview((tag,value)=>Object.assign(document.createElement(tag),{textContent:value}),text,false));
    },basic);
    await page.click('summary');await page.click('button');
    assert.equal(await page.evaluate(()=>window.copied),basic);
    await page.evaluate(()=>navigator.clipboard.writeText=()=>Promise.reject(Error()));
    await page.click('button');
    assert.equal(await page.locator('textarea').evaluate(el=>el.selectionEnd-el.selectionStart),basic.length);
    console.log('WebKit copy and fallback passed');
  }finally{await browser.close();}
}
