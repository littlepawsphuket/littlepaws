// Run with Playwright. Synthetic data only, with all browser requests intercepted.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {outstandingPage} from './staff_ui.mjs';
const engine=process.env.ENGINE||'chromium';
const pw=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROME_BIN}:{});
const dog={customer_id:1,dog_id:1,dog:'Mochi',owner:'Test family',contact:'Contact details',stay_id:1,
  checkout:'2027-01-18',days_left:2,care_count:0,source:'booking',id:1,checkin:'2027-01-15',days_until:2,
  arrival_day:'2027-01-16',arrival_time:'09:15',pickup_time:'18:00',checkin_time:'08:00',checkout_time:'17:00',
  charged_nights:3,total_cents:120000,paid_cents:20000};
const rows=[dog,{...dog,dog:'Biscuit',dog_id:2},{...dog,id:2,stay_id:2,dog_id:3,dog:'SuperLongNameWithoutSpaces',
  owner:'ครอบครัวตัวอย่างสำหรับการทดสอบชื่อยาว',days_until:0,is_vip:true,days_left:100}];
try{
  for(const language of ['th','en']){
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(4000);
    const html=await outstandingPage(true,true,'classic','Staff',language).text();
    page.on('pageerror',e=>console.error(e.message));
    const payments=[];
    let balance=40000;
    await page.route('**/*',async route=>{
      const path=new URL(route.request().url()).pathname;
      if(path==='/')return route.fulfill({contentType:'text/html',body:html});
      if(path==='/static/style.css')return route.fulfill({contentType:'text/css',body:await readFile(new URL('../app/static/style.css',import.meta.url))});
      if(path==='/api/stays/6'||path==='/api/stays/7'){
        const id=Number(path.split('/').pop());
        return route.fulfill({json:{id,status:'checked_in',customer:'Test',due_cents:id===6?balance:130000}});
      }
      if(path==='/api/stays/6/payments'){
        const payment=route.request().postDataJSON();
        payments.push(payment);
        balance-=payment.amountCents;
        return route.fulfill({json:{due_cents:balance}});
      }
      if(path==='/api/dashboard')return route.fulfill({json:{current:rows,upcoming:rows,received_cents:31500,pending_cents:525000,carried_cents:balance,outstanding_cents:130000+balance,gross_cents:726500,
        unpaid:[{id:6,arrival:'2026-12-30',boarding_cents:50000,extras:[{name:'Food',cents:40000}],dogs:'Mochi',carried:true,outstanding_cents:balance},
        {id:7,arrival:'2027-01-01',boarding_cents:130000,extras:[],dogs:'Biscuit',carried:false,outstanding_cents:130000}],
        totals:{income_cents:31500,expense_cents:0,refund_cents:0,cash_flow_cents:31500},stats:{},trend:[{month:'2027-01',income_cents:31500,expense_cents:0}],categories:[],recent:[]}});
      return route.fulfill({status:404,json:{}});
    });
    await page.goto('https://fixture.test/');
    await page.getByText(language==='th'?'รายได้และรายการล่าสุด':'Finance & recent activity',{exact:true}).first().click();
    const groups=page.locator('.stay-due-group');
    await groups.last().locator('summary').tap();
    assert.match(await groups.last().innerText(),/Mochi.*Food.*400/s);
    assert.match(await page.locator('.finance-gross').innerText(),/7,265/);
    for(const width of [390,320,1280]){
      await page.setViewportSize({width,height:844});
      assert(await groups.last().evaluate(n=>n.scrollWidth<=n.clientWidth+1));
    }
    await groups.first().locator('summary').click();
    assert.match(await groups.first().innerText(),/Biscuit/);
    await page.setViewportSize({width:390,height:844});
    const pay=language==='th'?'รับชำระเงิน':'Receive payment';
    await groups.first().getByRole('button',{name:pay,exact:true}).tap();
    assert.equal(await groups.first().locator('input[type=number]').inputValue(),'1300.00');
    await groups.last().getByRole('button',{name:pay,exact:true}).tap();
    const form=groups.last().locator('form');
    const amount=form.locator('input[type=number]');
    assert.equal(await amount.inputValue(),'400.00');
    assert.equal(payments.length,0);
    assert(await form.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
    await amount.fill('401');
    await form.locator('button').click();
    assert.equal(payments.length,0);
    await amount.fill('150');
    await form.locator('button').click();
    await groups.last().locator('summary').filter({hasText:'250'}).waitFor();
    await groups.last().getByRole('button',{name:pay,exact:true}).tap();
    assert.equal(await amount.inputValue(),'250.00');
    await form.locator('button').click();
    await groups.last().locator('summary').waitFor({state:'detached'});
    assert.deepEqual(payments.map(p=>p.amountCents),[15000,25000]);
    assert(payments[0].key&&payments[0].key!==payments[1].key);
    await page.close();
  }
}finally{await browser.close()}
