import {fileURLToPath} from 'node:url';
// Run with Playwright. Use only synthetic stays and intercept every browser request.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {outstandingPage} from './staff_ui.mjs';
const engine=process.env.ENGINE||'chromium';
const pw=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROME_BIN}:{});
const pet={id:7,customer_id:1,name:'มะลิ',has_photo:1};
const base={id:1,status:'checked_in',customer:'คุณทิพย์',stay_number:'DEMO01',checkin:'2026-12-23',
  arrival_day:'2026-12-24',arrival_time:'09:00:00',checkout:'2026-12-27',pickup_time:'17:00',due_cents:0,
  dog_photos:JSON.stringify([pet,{...pet,id:8,name:'โบโบ้'}])};
const stays=[base,{...base,id:2,stay_number:'DEMO02',customer:'คุณพิม',checkout:'2026-12-25',dog_photos:[{...pet,name:'ต้นข้าว',has_photo:0}],due_cents:40000},
  {...base,id:3,customer:'LongCustomerNameWithoutAnySpaces',checkout:'2026-12-24',pickup_time:null,dog_photos:[{...pet,name:'LongDogNameWithoutAnySpaces'}]},
  {...base,id:4,checkout:'2027-01-01',dog_photos:'[]',dogs:'No photo'}];
try{
  for(const lang of ['th','en']){
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,timezoneId:'America/Los_Angeles'});
    await page.clock.setFixedTime(new Date('2026-12-24T18:00:00Z')); // 25 Dec in Bangkok
    page.setDefaultTimeout(4500);
    const html=await outstandingPage(true,true,'classic','Staff',lang).text();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const path=new URL(route.request().url()).pathname;
      if(path==='/')return route.fulfill({contentType:'text/html',body:html});
      if(path==='/api/stays/current')return route.fulfill({json:{stays,nextBefore:null}});
      if(path==='/api/stays/outstanding')return route.fulfill({json:{stays:[stays[1]],nextBefore:null}});
      if(path.endsWith('/photo'))return route.fulfill({contentType:'image/jpeg',body:await readFile(new URL('../app/static/balen-gucci-stays.jpg',import.meta.url))});
      if(/^\/static\/(style.css|little-paws-(icon|logo).png|balen-gucci-.*[.](webp|jpg))$/.test(path))
        return route.fulfill({path:fileURLToPath(new URL('../app'+path,import.meta.url))});
      return route.fulfill({status:404,json:{}});
    });
    await page.goto('https://fixture.test/#current');
    const cards=page.locator('#stays .current-stay-card');
    await cards.first().waitFor();
    assert.deepEqual(await cards.locator('.stay-countdown').allTextContents(),lang==='th'?
      ['เหลือ 2 วัน','กลับบ้านวันนี้','เลยกำหนด 1 วัน','เหลือ 7 วัน']:['2 days left','Pickup today','Overdue by 1 day','7 days left']);
    assert.match(await cards.first().locator('h3+small').innerText(),/DEMO01.*2.*3/);
    assert.match(await cards.first().locator('.current-stay-dates').innerText(),/24.*09:00.*27.*17:00/s);
    assert.equal(await cards.first().locator('.current-stay-pet').count(),2);
    assert.equal(await cards.first().locator('.record-actions button').count(),2);
    assert.equal(await cards.nth(1).locator('.record-payment-form input[type=number]').inputValue(),'400.00');
    for(const width of [390,320,430,820,1280]){
      await page.setViewportSize({width,height:844});
      if(process.env.PREVIEW&&[320,390].includes(width))await page.screenshot({path:process.env.PREVIEW+lang+width+'.png'});
      const issues=await cards.evaluateAll(items=>items.flatMap(card=>{
        const badge=card.querySelector('.stay-countdown').getBoundingClientRect(),heading=card.querySelector('.current-stay-heading').getBoundingClientRect();
        const problems=[];
        if(Math.abs(badge.top-heading.top)>1||Math.abs(badge.right-heading.right)>1)problems.push('badge');
        for(const el of [card,...card.querySelectorAll('button,.current-stay-pet,.current-stay-heading,.current-stay-dates')]){
          if(el.scrollWidth>el.clientWidth+1)problems.push(el.className+' overflow '+(el.scrollWidth-el.clientWidth));
        }
        return problems;
      }));
      assert.deepEqual(issues,[],engine+' '+lang+' '+width+' '+JSON.stringify(issues));
    }
    const first=cards.first().locator('.current-stay-pet').first();
    const [timeline]=await Promise.all([page.waitForRequest(r=>r.url().includes('/dogs/7/timeline')),first.locator('button.text-button').click()]);
    assert.notEqual(new URL(timeline.url()).searchParams.get('view'),'editor');
    await page.goto('https://fixture.test/?tab=staying#current');
    const second=cards.first().locator('.current-stay-pet').nth(1);
    const [request]=await Promise.all([page.waitForRequest(r=>r.url().includes('/dogs/8/timeline')),second.locator('[data-tool=edit]').click()]);
    assert.equal(new URL(request.url()).searchParams.get('view'),'editor');
    await page.goto('https://fixture.test/?tab=outstanding#outstanding');
    await page.locator('#stays .record-payment-form').waitFor();
    assert.equal(await cards.count(),0);
    assert.deepEqual(errors,[]);
    console.log(engine,lang,'passed');
    await page.close();
  }
}finally{await browser.close();}
