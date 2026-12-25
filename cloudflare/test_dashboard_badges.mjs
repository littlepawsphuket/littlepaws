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
    await page.route('**/*',async route=>{
      const path=new URL(route.request().url()).pathname;
      if(path==='/')return route.fulfill({contentType:'text/html',body:html});
      if(path==='/static/style.css')return route.fulfill({contentType:'text/css',body:await readFile(new URL('../app/static/style.css',import.meta.url))});
      if(path==='/api/dashboard')return route.fulfill({json:{amounts_hidden:true,current:rows,upcoming:rows}});
      return route.fulfill({status:404,json:{}});
    });
    await page.goto('https://fixture.test/');
    const cards=page.locator('#stays .boarding-list>article');
    await cards.first().waitFor();
    const dates=cards.locator('.current-stay-dates');
    assert.equal(await dates.count(),4);
    assert.match(await dates.first().innerText(),/16.*09:15.*18.*18:00/s);
    assert.match(await dates.nth(2).innerText(),/15.*08:00.*18.*17:00/s);
    for(const width of [390,320,430,820,1280]){
      await page.setViewportSize({width,height:844});
      const checks=await cards.evaluateAll(items=>items.map(card=>{
        const dates=card.querySelector('.current-stay-dates');
        if(dates.scrollWidth>dates.clientWidth+1||dates.children[0].offsetTop!==dates.children[1].offsetTop)return {dates:'layout error'};
        const badges=card.querySelectorAll('.stay-countdown');
        const badge=badges[0].getBoundingClientRect(),box=card.getBoundingClientRect();
        const style=getComputedStyle(card);
        const overlaps=[...card.querySelectorAll('.dog-avatar,.dashboard-vip-crown,strong:not(.stay-countdown),.text-button,small')].some(el=>{
          const r=el.getBoundingClientRect();
          return r.left<badge.right&&r.right>badge.left&&r.top<badge.bottom&&r.bottom>badge.top;
        });
        return {count:badges.length,overlaps,right:Math.round(box.right-badge.right-parseFloat(style.paddingRight)-parseFloat(style.borderRightWidth)),
          top:Math.round(badge.top-box.top-parseFloat(style.paddingTop)-parseFloat(style.borderTopWidth))};
      }));
      if(process.env.PREVIEW&&[320,390].includes(width))await page.screenshot({path:process.env.PREVIEW+language+width+'.png',fullPage:true});
      assert.equal(checks.length,4);
      for(const result of checks)assert.deepEqual(result,{count:1,overlaps:false,right:0,top:0},engine+' '+language+' '+width+' '+JSON.stringify(checks));
    }
    console.log(engine,language,'badge placement passed');
    await page.close();
  }
}finally{await browser.close();}
