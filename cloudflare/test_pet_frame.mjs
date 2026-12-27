import assert from 'node:assert/strict';
import {macStyleBridge} from './staff_shell.mjs';
import {customerBookingPage} from './customer_booking_page.mjs';
import {familyPage} from './rewards/profile_page.mjs';
const {webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await webkit.launch({executablePath:process.env.WEBKIT_BIN});
try{
  const page=await browser.newPage();
  await page.route('**/*',route=>route.abort());
  const cases=[
    [macStyleBridge,'<div class="current-dog-identity"><span class="dog-avatar target"><img></span></div><img class="customer-dog-photo target"><img class="target" src="/api/customers/1/dogs/2/photo"><div class="guest-pets"><img class="target"></div>'],
    [await customerBookingPage({path:'/test',authenticated:true}).text(),'<img class="booking-pet-photo target">'],
    [await familyPage({path:'/test',authenticated:true}).text(),'<div class="family-pet"><img class="target"></div>']
  ];
  for(const [source,html] of cases){
    const css=source.includes('<style')?[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n'):source;
    await page.setContent('<style>'+css+'</style><body class="staff-app family-private" data-theme="classic">'+html+'<img class="care-timeline-photo">');
    for(const width of [320,390,768]){
      await page.setViewportSize({width,height:800});
      const styles=await page.locator('.target').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).borderTopColor));
      assert.ok(styles.length && styles.every(color=>color==='rgb(255, 250, 241)'),styles.join(','));
      assert.notEqual(await page.locator('.care-timeline-photo').evaluate(el=>getComputedStyle(el).borderTopColor),'rgb(255, 250, 241)');
    }
  }
}finally{await browser.close();}
console.log('Pet frames passed');
