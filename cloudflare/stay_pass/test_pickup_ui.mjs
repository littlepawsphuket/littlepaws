import assert from 'node:assert/strict';
import {passExtensionUi} from './extension_ui.mjs';
import {passShorteningUi} from './shortening_ui.mjs';
const {webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await webkit.launch({executablePath:process.env.WEBKIT_BIN});
try{
 for(const en of [false,true]){
  const page=await browser.newPage({viewport:{width:390,height:760}});
  page.setDefaultTimeout(3000);
  page.on('pageerror',err=>console.error(err.message));
  await page.addScriptTag({content:passExtensionUi.toString()+'\n'+passShorteningUi.toString()});
  await page.evaluate(en=>{
   window.displayDate=x=>x;
   window.calls=[];
   const args={root:document.body,node:(tag,text)=>Object.assign(document.createElement(tag),{textContent:text}),
    stay:{id:1,checkin:'2099-01-01',checkout:'2099-01-11',pricing:{checkout_time:'15:00',stay_pass:{}}},
    en,writes:true,money:c=>String(c/100),onBack:()=>{},api:async(path,input)=>{
     if(path.startsWith('/customer-'))return {passes:[]};
     window.calls.push([path,input.checkoutTime]);
     return {checkout:input.checkout,checkout_time:input.checkoutTime,old_checkout:input.checkout,old_checkout_time:'15:00',
       old_total_cents:140000,total_cents:130000,due_cents:130000,review:{settlement:{rows:[],blockers:[],restored_units:0}}};
    }};
   window.passExtensionUi({...args,onEarlier:initial=>window.passShorteningUi({...args,initial})});
  },en);
  await page.locator('textarea').fill('Owner request');
  const review=page.getByRole('button',{name:en?'Review charges':'ตรวจยอด',exact:true});
  await review.click();
  assert.deepEqual(await page.evaluate(()=>window.calls),[]);
  await page.locator('input[type=time]').first().fill('14:00');
  await review.click();
  assert.deepEqual(await page.evaluate(()=>window.calls),[['/shortening-quote','14:00']]);
  assert.equal(await page.locator('textarea').inputValue(),'Owner request');
  assert.match(await page.locator('body').innerText(),/1300/);
  assert.equal(await page.locator('button[type=submit]').isEnabled(),true);
 }
 console.log('Earlier pickup WebKit TH/EN passed');
}finally{await browser.close();}
