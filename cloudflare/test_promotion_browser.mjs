import {fixture} from './test_promotion_fixture.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const {call}=await fixture();
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
const site='https://timeline.example.test',staff='https://staff.example.test';
const shot=async(page,name)=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})};
try{
 for(const width of [390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'});
  await ctx.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url());
   if(![site,staff].includes(u.origin))return route.abort();
   const headers=await r.allHeaders(),body=r.postDataBuffer();
   if(body)headers['content-length']=String(body.length);
   const res=await call(new Request(r.url(),{headers,method:r.method(),body:body||undefined}));
   if(res.status>=400&&u.pathname.includes('promotions'))console.error(res.status,u.pathname);
   await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
  });
  const page=await ctx.newPage();page.setDefaultTimeout(5000);
  page.on('pageerror',err=>console.error(err.message));
  const fit=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(site+'/demo/timeline?promo=off');
  await page.waitForSelector('[data-journey-ready]');assert.equal(await page.locator('.lp-offer').count(),0);
  for(const lang of ['th','en']){
   await page.goto(site+'/demo/timeline?lang='+lang);
   const card=page.locator('.lp-offer');
   await card.waitFor();assert.equal(await card.count(),1);assert.equal(await page.locator('.journal-event').count(),15);
   await card.evaluate(n=>n.scrollIntoView({block:'center'}));await page.waitForTimeout(350);
   await fit(page);
   assert(await card.evaluate(n=>{
    const event=n.parentElement.previousElementSibling.getBoundingClientRect(),offer=n.getBoundingClientRect();
    return Math.abs(offer.width-Math.min(580,event.width))<1 &&
     Math.abs(offer.left+offer.right-event.left-event.right)<1;
   }),'Promotion must stay centered inside the activity column');
   assert(await card.evaluate(n=>[...document.querySelectorAll('.journal-event')][1].nextElementSibling===n.parentElement));
   assert(await card.evaluate(n=>[...n.querySelectorAll('img')].every(i=>i.naturalWidth>0)));
   assert.equal(await page.locator('.journal-ad').innerText(),'Ad');
   assert(await card.evaluate(n=>{
    const row=n.parentElement,prev=row.previousElementSibling;
    const line=getComputedStyle(row,'::before'),rail=getComputedStyle(prev,'::after');
    return row.offsetLeft+parseFloat(line.left)===prev.offsetLeft+prev.clientLeft+parseFloat(rail.left)
     && row.getBoundingClientRect().bottom-parseFloat(line.bottom)>=row.nextElementSibling.getBoundingClientRect().top;
   }));
   if(lang==='th')await shot(page,'feed-'+width);
   const y=await page.evaluate(()=>scrollY);
   const [detail]=await Promise.all([ctx.waitForEvent('page'),card.locator('a').click()]);
   await detail.waitForLoadState();await fit(detail);
   assert.equal(await detail.evaluate(()=>document.referrer),'');
   assert.equal(await detail.locator('.offer-prices').count(),2);
   if(lang==='th'&&process.env.SHOTS)await detail.screenshot({path:process.env.SHOTS+"/detail-"+width+".png",fullPage:true});
   await Promise.all([detail.waitForEvent('close',{timeout:4000}),detail.locator('body > button').click()]);
   assert(Math.abs(await page.evaluate(()=>scrollY)-y)<3);
   await page.locator('nav.journal-days a[href*="2026-11-25"]').click();
   assert.equal(await card.count(),1);
   assert.equal(await card.evaluate(n=>n.parentElement.previousElementSibling.dataset.journalEntryDay),'2026-11-25');
  }
  await page.goto(staff+'/?lang=th#settings');
  await page.getByText('จัดการโปรโมชั่น',{exact:true}).first().click();
  await page.getByText('แก้ไข',{exact:true}).first().click();
  await fit(page);await shot(page,'editor-'+width);
  await page.locator('[name=cover]').setInputFiles('../app/static/balen-gucci-dashboard.jpg');
  await page.locator('canvas').waitFor();
  await page.locator('input[type=range]').first().fill('120');
  assert.equal(await page.locator('canvas').evaluate(c=>c.width/c.height),16/9);
  await page.locator('canvas').evaluate(c=>c.scrollIntoView({block:'center'}));
  await shot(page,'crop-'+width);
  await page.locator('[name=status]').selectOption('active');
  await page.locator('[name=video]').setInputFiles({name:'demo.mp4',mimeType:'video/mp4',buffer:await readFile('../public-site/demo-timeline/v1/garden-walk.mp4')});
  await page.locator('#preview video').waitFor();
  await page.getByText('บันทึก',{exact:true}).click();
  await page.getByText('บันทึกแล้ว',{exact:true}).waitFor();
  await page.goto(site+'/offers/stay-pass');
  const video=page.locator('video');assert(await video.evaluate(v=>v.paused&&!v.autoplay));
  assert(await page.locator('.offer-cover img').evaluate(i=>i.naturalWidth===1280));
  assert.equal((await call(new Request(site+'/offers/stay-pass/video',{headers:{Range:'bytes=0-9'}}))).status,206);
  await page.goto(staff+'/?lang=en#settings');
  await page.getByText('Manage promotions',{exact:true}).first().click();
  await page.getByText('+ New promotion').click();await fit(page);
  await ctx.close();console.log(width,'passed');
 }
}finally{await browser.close()}
