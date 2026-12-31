// Run with Playwright and Chromium or ENGINE=webkit. All requests are intercepted locally.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {outstandingPage} from './staff_ui.mjs';
import {checkInTerms} from './check_in.mjs';
const engine=process.env.ENGINE||'chromium';
const pw=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROME_BIN}:{});
try{
 for(const [language,width,height,due] of [['th',810,625,60000],['th',820,1180,60000],['en',1180,820,0],['th',390,844,60000],['th',1024,768,80000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
  page.setDefaultTimeout(3500);
  const html=(await outstandingPage(true,true,'classic','Staff',language).text()).replace('desk.install(setMode);','window.directFixture=(b,d)=>{bookingDialog.showModal();bookingCheckIn(b,d)};window.openStayFixture=showStay;window.startFixture=beginBookedCheckIn;desk.install(setMode);');
  let posted,posts=0,qr=0,exam={};
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    const send=json=>route.fulfill({json});
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:html});
    if(url.pathname==='/static/style.css')return route.fulfill({contentType:'text/css',body:await readFile(new URL('../app/static/style.css',import.meta.url))});
    if(url.pathname==='/static/balen-gucci-relax.webp')return route.fulfill({contentType:'image/webp',body:await readFile(new URL('../app/static/balen-gucci-relax.webp',import.meta.url))});
    if(url.pathname==='/api/stays/51'){
      if(req.method()==='PUT'){exam=req.postDataJSON();return send({status:'saved'});}
      return send({id:51,cloud_revision:null,customer_id:1,customer:'Test',status:'completed',service_type:'overnight',
       checkin:'2026-12-25',checkout:'2026-12-27',charged_nights:2,total_cents:80000,due_cents:0,
       dogs:[{id:1,name:'Pup',nightly_rate_cents:40000}],payments:[],payment_deletions:[],timeline_views:[],refunds:[],intake:{food_packed:'1',...exam.exam}});
    }
    if(url.pathname.endsWith('/check-in')){
      if(req.method()==='GET')return send(checkInTerms(url.searchParams.get('lang')));
      posted=req.postDataJSON();posts++;
      if(width===810&&!posted.warningToken)return send({status:'warning',warnings:['Test warning'],token:'review'});
      if(width===1024||width===390)return send({status:'saved',stayId:51});
      return route.fulfill({status:409,json:{status:'conflict'}});
    }
    if(url.pathname==='/api/payment-qr.jpg'&&req.method()==='GET'){
      qr++;
      return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="230" height="230"><rect x="1" y="1" width="228" height="228" rx="16" fill="#fbf1e0" stroke="#b58a64" stroke-dasharray="6"/><text x="115" y="118" font-size="18" text-anchor="middle" fill="#634329">QR · DEMO ONLY</text></svg>'});
    }
    if(url.pathname.endsWith('/photo'))return route.fulfill({contentType:'image/png',body:await readFile(new URL('../app/static/little-paws-icon.png',import.meta.url))});
    if(req.resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"></svg>'});
    if(url.pathname==='/api/customers/1')return send({customer:{name:'Test'},dogs:[],pets:[]});
    return route.fulfill({status:404,json:{}});
  });
  await page.goto('https://fixture.test/');
  await page.evaluate(balance=>{
    const b={id:5,customer_id:1,customer:'ครอบครัวตัวอย่าง',dogs:[{id:1,name:'โมจิ',nightly_rate_cents:40000}],
    checkout:new Date(Date.now()+55*3600000).toISOString().slice(0,10),service_type:'overnight',charged_nights:2,
    total_cents:80000,paid_cents:80000-balance,balance_cents:balance,discount_cents:0,cloud_revision:null,
    stay_pass:balance?null:{status:'ready',quote_hash:'demo',credit_units:8,cash_cents:0,deposit_cents:0,balance_cents:0,pass_number:'DEMO'}};
    if(balance===60000){
      b.dogs[0].nightly_rate_cents=42000;
      b.discount_cents=4000;
      b.pricing={service:'overnight',base_days:2,base_cents:84000,fee_cents:0,extra_minutes:0,rewards:{tier:'vip',vip_discount_cents:4000}};
    }
    if(balance!==80000)return window.startFixture(b);
    const day=offset=>new Date(Date.now()+(7+offset*24)*3600000).toISOString().slice(0,10);
    b.checkout=day(2);
    window.directFixture(b,{checkin:day(0),checkout:b.checkout,checkinTime:'09:00',checkoutTime:'09:00',quantity100:200,service:'overnight',customerId:1,dogs:[{id:1,rate:40000}],discountCents:0});
  },due);
  assert.doesNotMatch(await page.locator('.lp-handoff').innerText(),/รหัส|return code|\d{4}/i);
  await page.locator('.lp-handoff button').click();
  const modal=page.locator('.lp-guest'),next=modal.locator('.guest-foot button:last-child');
  await modal.locator('.guest-foot button').first().click();
  assert.equal(await modal.count(),0);
  assert.ok(await page.locator('.checkin-form-actions button:last-child').isHidden());
  assert.equal(posted,undefined);
  await page.locator('.lp-handoff button').click();
  await page.keyboard.press('Escape');
  for(let i=0;i<4;i++){
    assert.equal(await modal.locator('[aria-current=step] b').textContent(),String(i+1));
    assert.equal(await modal.locator('.intake-choice,.checkin-payment-grid,.lp-memory').count(),0);
    assert.ok(await modal.evaluate(m=>m.scrollWidth<=m.clientWidth+1&&m.querySelector('.guest-body').scrollWidth<=m.querySelector('.guest-body').clientWidth+1));
    if(i>=2&&due===60000)assert.match(await modal.locator('.guest-bill').innerText(),/840.*VIP.*40.*800/s);
    if(process.env.PREVIEW&&width===820)await page.screenshot({path:process.env.PREVIEW+i+'.png'});
    if(i===1){
      await modal.locator('input[type=checkbox]').first().check();
      await modal.locator('input[type=text]').first().fill('two bags');
    }
    if(i===2){
      const scroller=modal.locator('.guest-body');
      assert.ok(await scroller.evaluate(el=>el.clientHeight>0&&el.scrollHeight>el.clientHeight));
      const terms=modal.locator('.checkin-terms details');
      await terms.waitFor();
      const privacy=modal.locator('.checkin-privacy');
      if(language==='en'){
        for(const lang of ['th','en']){
          await modal.locator('.terms-language-switch button').nth(lang==='th'?0:1).click();
          await privacy.waitFor();
          assert.equal(await modal.locator('.checkin-acknowledgement').textContent(),checkInTerms(lang).terms.acknowledgement);
        }
      }
      assert.match(await privacy.innerText(),/PDPA/);
      assert.equal(await privacy.locator('li').count(),5);
      assert.equal(await privacy.locator('input').count(),0);
      assert.ok(await terms.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
      if(engine==='chromium'&&width===810){
        const touch=await page.context().newCDPSession(page);
        const {x,y,width:w,height:h}=await scroller.boundingBox();
        const swipe=(type,offset)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+w/2,y:y+h-offset}]});
        await swipe('touchStart',40);
        for(let distance=60;distance<=240;distance+=20)await swipe('touchMove',distance);
        await swipe('touchEnd');
        await page.waitForFunction(()=>document.querySelector('.guest-body').scrollTop>0);
        await touch.detach();
      }
      await modal.locator('.guest-bill+button').tap();
      assert.ok(await scroller.evaluate(el=>el.scrollTop>0));
      assert.ok(await next.evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
      await modal.locator('.guest-foot button').nth(1).click();
      assert.equal(await modal.locator('input[type=text]').first().inputValue(),'two bags');
      await next.click();
      await next.click();assert.ok(await modal.locator('.guest-alert').innerText());
      const check=modal.locator('.checkin-acknowledgement input');
      const rect=await check.boundingBox(),bodyBox=await scroller.boundingBox();
      assert.ok(rect.y>=bodyBox.y&&rect.y+rect.height<=bodyBox.y+bodyBox.height);
      await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
      assert.ok(await check.isChecked());
      assert.ok(await modal.locator('canvas').evaluate(canvas=>{
        const box=canvas.getBoundingClientRect(),body=canvas.closest('.guest-body').getBoundingClientRect();
        return box.top>=body.top-1&&box.bottom<=body.bottom+1;
      }));
      await next.click();assert.ok(await modal.locator('.guest-alert').innerText());
      const canvas=modal.locator('canvas');
      const visible=await scroller.boundingBox();
      const frame=await canvas.boundingBox();
      assert.ok(frame.y>=visible.y-1 && frame.y+frame.height<=visible.y+visible.height+1,'signature visible without forced scroll');
      assert.ok(await next.evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
      const box=await canvas.boundingBox();
      await page.mouse.move(box.x+15,box.y+20);await page.mouse.down();
      await page.mouse.move(box.x+90,box.y+50,{steps:6});await page.mouse.up();
    }
    if(i===3){
      assert.equal(await modal.locator('.guest-payment img').count(),due?1:0);
      assert.equal(posted,undefined);
    }
    await next.click();
  }
  assert.equal(await modal.count(),0);
  assert.equal(posted,undefined);
  assert.ok(await page.locator('.lp-staff-review').isVisible());
  assert.equal(qr,due?1:0);
  assert.equal(await page.locator('.lp-staff-review input[type=number]').inputValue(),'0.00');
  const choices=page.locator('.lp-payment-choices button'),submit=page.locator('.checkin-form-actions button:last-child');
  const amount=page.locator('.lp-staff-review input[type=number]');
  const post=button=>Promise.all([page.waitForResponse(r=>r.url().includes('/check-in')&&r.request().method()==='POST'),button.tap()]);
  assert.equal(await page.locator('.lp-payment-choices button:visible').count(),due?3:0);
  assert.equal(await submit.isHidden(),!!due);
  assert.ok(await amount.isHidden());
  if(due){
    assert.match(await choices.first().innerText(),new RegExp(String(due/100)));
    assert.ok(await choices.first().evaluate(b=>b.parentElement.scrollWidth<=b.parentElement.clientWidth+1));
    await submit.evaluate(b=>b.click());
    assert.equal(posts,0);
  }
  if(width===820){
    await choices.nth(1).tap();
    assert.ok(await amount.isVisible());
    for(const value of ['','-1','0','600','601','1.005']){
      await amount.fill(value);
      assert.ok(!await amount.evaluate(el=>el.checkValidity()));
      await submit.click();
      assert.equal(posts,0);
    }
    await amount.fill('123.45');
    assert.match(await page.locator('.checkin-signing-bill').innerText(),/476[.]55/);
    await post(submit);
  }else if(width===390){
    await choices.nth(1).tap();
    await amount.fill('5');
    await page.locator('.lp-staff-review>button').tap();
    assert.equal(posts,0);
    await post(choices.last());
  }else if(width===1024){
    await Promise.all([page.waitForResponse(r=>r.url().endsWith('/check-in')&&r.request().method()==='POST'),
      choices.first().evaluate(b=>{b.click();b.click();})]);
  }else await post(due?choices.first():submit);
  assert.equal(posts,1);
  assert.deepEqual(posted?.intake,{food_packed:'1',food:'two bags'});
  assert.equal(posted.amountCents,width===390?0:width===820?12345:due);
  assert.equal(posted.expectedBalance,due);
  if(width===810){
    await page.locator('.booking-warnings:visible').waitFor();
    assert.ok(await choices.first().isHidden());
    const first=posted;
    await post(submit);
    assert.equal(posts,2);
    assert.deepEqual(posted,{...first,warningToken:'review'});
  }
  if(width===1024)assert.equal(posted.draft.customerId,1);
  if(width===1024||width===390){
    await page.locator('.lp-exam').waitFor();
    assert.equal(posts,1);
  }
  if(width===820){
    const pickup=page.locator('.checkin-timing-grid input[type=time]').last();
    await pickup.fill((await pickup.inputValue())==='16:45'?'16:46':'16:45');
    assert.ok(await page.locator('.checkin-form-actions button:last-child').isHidden());
    await page.locator('.lp-handoff button').click();
    await next.click();await next.click();
    assert.ok(!await modal.locator('.checkin-acknowledgement input').isChecked());
  }
  if(width===1180){
    assert.equal(posted.passQuoteHash,'demo');
    await page.evaluate(()=>window.openStayFixture(51));
    const examPanel=page.locator('.lp-exam');
    await examPanel.locator('summary').click();
    await examPanel.locator('[name=exam_eyes][value=normal]').check();
    await examPanel.locator('textarea').first().fill('Exam fixture');
    await Promise.all([page.waitForResponse(r=>r.request().method()==='PUT'),examPanel.locator(':scope > button').click()]);
    assert.deepEqual(exam,{action:'save_exam',revision:null,exam:{exam_eyes:'normal',health_note:'Exam fixture'}});
    await examPanel.locator('summary').click();
    assert.ok(await examPanel.locator('[name=exam_eyes][value=normal]').isChecked());
  }
  assert.deepEqual(errors,[]);
  console.log(language,width,height,'passed');await page.close();
 }
}finally{await browser.close()}
