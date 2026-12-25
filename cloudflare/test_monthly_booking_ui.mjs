// Exercise the staff editor with synthetic customer data. No requests leave the browser.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {outstandingPage} from './staff_ui.mjs';
import {bookingValues,defaultRates} from './booking_writes.mjs';

const engine=process.env.ENGINE||'chromium';
const pw=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROME_BIN}:{});
try{
  for(const [lang,checkout,months] of [['th','2026-12-20',1],['en','2027-01-19',2]]){
    const page=await browser.newPage({viewport:{width:820,height:1180},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(5000);
    const html=(await outstandingPage(true,true,'classic','Staff',lang).text()).replace('desk.install(setMode);',
      "window.openMonthlyTest=()=>bookingEditor(null,false,null,false,null,{id:1,name:'Test'});desk.install(setMode);");
    const posts=[],errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const req=route.request(),path=new URL(req.url()).pathname;
      if(path==='/')return route.fulfill({contentType:'text/html',body:html});
      if(path==='/static/style.css')return route.fulfill({contentType:'text/css',body:await readFile(new URL('../app/static/style.css',import.meta.url))});
      if(path==='/api/bookings/rates')return route.fulfill({json:defaultRates});
      if(path==='/api/customers/1')return route.fulfill({json:{customer:{name:'Test'},dogs:[{id:1,name:'Pup',size:'small'}]}});
      if(path==='/api/bookings'&&req.method()==='POST'){
        posts.push(req.postDataJSON());
        return route.fulfill({status:201,json:{status:'created',id:2}});
      }
      return route.fulfill({status:404,json:{}});
    });
    await page.goto('https://fixture.test/');
    await page.evaluate(()=>window.openMonthlyTest());
    const form=page.locator('form.checkin-form:visible');
    await form.locator('.service-segments button').last().tap();
    await form.locator('.checkin-dog-choice input[type=checkbox]').check();
    const dates=form.locator('.checkin-timing-grid input[type=date]');
    const submit=form.locator('.record-actions button').first();
    await dates.first().fill('2026-11-20');
    await dates.last().fill('2026-12-31');
    await submit.tap();
    assert.match(await form.innerText(),/30 วัน|30-day/);
    assert.equal(posts.length,0);
    await dates.last().fill(checkout);
    await submit.tap();
    const review=page.locator('.booking-draft-review');
    await review.waitFor();
    const reply=page.waitForResponse(r=>r.url().endsWith('/api/bookings')&&r.request().method()==='POST');
    await review.locator('button').last().tap();
    await reply;
    assert.equal(posts.length,1);
    const [body]=posts;
    assert.equal(body.service,'monthly');
    assert.equal(body.checkin,'2026-11-20');
    assert.equal(body.checkout,checkout);
    assert.equal(body.quantity100,months*100);
    assert.equal(bookingValues(body).netCents,840000*months);
    assert.deepEqual(errors,[]);
    console.log(engine,lang,months*30,'days passed');
    await page.close();
  }
}finally{await browser.close();}
