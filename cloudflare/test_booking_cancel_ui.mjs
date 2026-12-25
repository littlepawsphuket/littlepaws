import assert from 'node:assert/strict';
import {cancellationButton} from './booking_cancel_ui.mjs';
const {webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await webkit.launch({executablePath:process.env.WEBKIT_BIN});
try {
  const page=await browser.newPage({viewport:{width:375,height:680}});
  page.setDefaultTimeout(3000);
  page.on('dialog',d=>d.accept());
  const posted=[];
  await page.route('**/*',r=>{
    if(r.request().method()==='POST'){
      posted.push(r.request().postDataJSON());
      return r.fulfill({json:{cancelled:true}});
    }
    return r.fulfill({contentType:'text/html',body:'<main></main>'});
  });
  for(const lang of ['th','en'])for(const mode of ['keep','refund','credit']){
    await page.goto('https://test.invalid/');
    await page.addScriptTag({content:cancellationButton.toString()});
    await page.evaluate(lang=>{
      document.documentElement.lang=lang;
      const root=document.querySelector('main');
      root.append(window.cancellationButton({booking:{id:1,customer:'Test',paid_cents:100000,customer_id:2,cloud_revision:null},
        node:(tag,text)=>Object.assign(document.createElement(tag),{textContent:text}),money:String,root,saved:()=>root.textContent='done'}));
    },lang);
    await page.locator('button').click();
    await page.locator('input[value="'+mode+'"]').check();
    if(mode==='refund')await page.locator('[type=number]').fill('125.25');
    await page.locator('input:not([type])').fill('Test');
    await page.locator('button').first().click();
    await page.getByText('done').waitFor();
    assert.equal(posted.at(-1).mode,mode);
    assert.equal(posted.at(-1).refund,mode==='refund'?12525:0);
  }
  assert.equal(posted.length,6);
  console.log('WebKit TH/EN passed');
} finally {await browser.close();}
