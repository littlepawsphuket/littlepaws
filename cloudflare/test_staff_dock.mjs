import assert from 'node:assert/strict';
import {staffDesk} from './staff_desk.mjs';
import {outstandingPage} from './staff_ui.mjs';

class Element extends EventTarget {
 children=[];
 append(...items){this.children.push(...items)}
 setAttribute(key,value){this[key]=value}
 removeAttribute(key){delete this[key]}
}
for(const lang of ['th','en']){
 globalThis.document=Object.assign(new Element(),{
  documentElement:{lang},body:new Element(),getElementById:()=>null,createElement:()=>new Element()
 });
 globalThis.window={scrollTo(){}};
 const desk=staffDesk();
 desk.install(desk.setActive);
 const buttons=document.body.children.at(-1).children;
 const active=()=>buttons.filter(b=>b['aria-current']==='page');
 for(const index of [0,3,1,0]){
  buttons[index].onclick();
  assert.deepEqual(active(),[buttons[index]]);
  assert.deepEqual(buttons.filter(b=>b.className==='lp-primary'),active());
 }
 let opened=false;
 document.addEventListener('daily-care:open',()=>opened=true);
 buttons[2].onclick();
 assert.ok(opened);
 assert.equal(buttons[2].className,'secondary');
 desk.setActive('history');
 assert.equal(active().length,0);
 delete globalThis.document;
 delete globalThis.window;
 const html=await outstandingPage(true,true,'classic','',lang).text();
 assert.ok(html.includes('desk.setActive(activeMode)'));
 assert.ok(!html.includes('daily-care-summary'));
}
console.log('Staff shortcuts passed in Thai and English');
