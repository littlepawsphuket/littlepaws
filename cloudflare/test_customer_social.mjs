import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {contactHtml,socialMark,parseSocial,socialPicker,socialCss} from './customer_social.mjs';
const db=new DatabaseSync(':memory:');
db.exec('CREATE TABLE customers(id INTEGER PRIMARY KEY, line_id TEXT, archived INTEGER DEFAULT 0)');
for(const name of ['A(FB)','B (Line)','Line : C','D','', 'E (Facebook)','F (staff)','G (FB) (LINE)'])
  db.prepare('INSERT INTO customers(line_id) VALUES(?)').run(name);
const migrate=db.prepare(readFileSync(new URL('./customer_social.sql',import.meta.url),'utf8'));
assert.equal(migrate.run().changes,3);
assert.equal(migrate.run().changes,0);
assert.deepEqual(db.prepare('SELECT line_id FROM customers ORDER BY id').all().map(x=>x.line_id),
  ['A (Facebook)','B (LINE)','C (LINE)','D','','E (Facebook)','F (staff)','G (FB) (LINE)']);
assert.deepEqual(parseSocial('Test（ fb ）'),{name:'Test',channel:'Facebook'});
assert.deepEqual(parseSocial('Line : C'),{name:'C',channel:'LINE'});
for(const [value,platform] of [['Test (LINE)','LINE'],['Test(FB)','Facebook'],['Test (Facebook)','Facebook']]){
 const html=contactHtml('080-000-0000 / '+value,parseSocial,socialMark);
 assert.ok(html.startsWith('080-000-0000 / '));
 assert.ok(html.includes('aria-label="'+platform+'"'));
 assert.ok(html.endsWith('</svg>&nbsp;Test</span>'));
}
assert.equal(contactHtml('Test',parseSocial,socialMark),'Test');
assert.ok(!contactHtml('<img src=x> (LINE)',parseSocial,socialMark).includes('<img'));
const {webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await webkit.launch({executablePath:process.env.WEBKIT_BIN});
try{
 const page=await browser.newPage();
 for(const width of [320,390,768]) {
  await page.setViewportSize({width,height:800});
  await page.setContent('<style>'+socialCss+'</style><form id="customer-content" style="padding:24px"></form>');
  await page.addScriptTag({content:socialMark.toString()+'\n'+parseSocial.toString()+'\n'+socialPicker.toString()});
  for(const raw of ['','A(FB)','B (Line)','Unknown']){
   await page.evaluate(value=>{
    const input=document.createElement('input');input.value=value;
    window.picker=window.socialPicker((tag,text)=>Object.assign(document.createElement(tag),{textContent:text}),input,window.parseSocial,false,window.socialMark);
    document.querySelector('form').replaceChildren(window.picker.box);
   },raw);
   assert.equal(await page.evaluate(()=>window.picker.read()),raw);
   assert.equal(await page.locator('input').inputValue(),parseSocial(raw).name);
   assert.equal(await page.locator('[aria-pressed=true]').count(),parseSocial(raw).channel?1:0);
   for(const platform of ['Facebook','LINE']){
    await page.locator('[data-platform="'+platform+'"]').click();
    assert.ok(await page.locator('button').evaluateAll(btns=>btns.every(b=>b.scrollWidth<=b.clientWidth+1)));
    await page.fill('input','Demo');
    assert.equal(await page.evaluate(()=>window.picker.read()),'Demo ('+platform+')');
   }
   await page.fill('input','');
   assert.equal(await page.evaluate(()=>window.picker.read()),'');
  }
 }
 console.log('Migration and WebKit contact picker passed');
}finally{await browser.close();}
