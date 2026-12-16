import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('./staff_ui.mjs',import.meta.url),'utf8'),start=source.indexOf('    let active = null;',source.indexOf('function bookingCheckIn')),end=source.indexOf('    let termsVersion;',start);
assert(start>0&&end>start);
const listeners={},area={},captures=new Set(),noop=()=>{},canvas={addEventListener:(n,f)=>listeners[n]=f,getBoundingClientRect:()=>({left:0,top:0,width:720,height:240}),setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id),getContext:()=>({beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop})};
let clock=0;const state={canvas,signatureArea:{addEventListener:(n,f)=>area[n]=f},clear:{addEventListener:noop},strokes:[],paintSignature:noop,performance:{now:()=>clock}};vm.runInNewContext(source.slice(start,end),state);
const event=(pointerId,pointerType,x=10)=>({pointerId,pointerType,clientX:x,clientY:10,button:0,width:1,height:1,isPrimary:true,preventDefault(){this.prevented=true;}});
listeners.pointerdown(event(1,'touch'));assert.equal(state.strokes.length,1);
listeners.pointerdown(event(2,'pen',30));assert.equal(state.strokes.length,1);assert.equal(state.strokes[0][0][0],30);assert(!captures.has(1));
listeners.pointerdown(event(3,'touch'));listeners.pointermove(event(3,'touch',50));assert.equal(state.strokes[0].length,1);
listeners.pointermove(event(2,'pen',60));assert.equal(state.strokes[0].length,2);listeners.pointerup(event(2,'pen'));
clock=500;listeners.pointerdown(event(4,'touch'));assert.equal(state.strokes.length,1);
clock=1500;listeners.pointerdown(event(5,'touch'));assert.equal(state.strokes.length,2);listeners.pointercancel(event(5,'touch'));listeners.pointerdown(event(6,'mouse'));assert.equal(state.strokes.length,3);
for(const type of ['contextmenu','selectstart']){const e=event(7,'touch');area[type](e);assert(e.prevented);}
console.log('Signature input passed: pen takes over accidental touch, palm cannot interrupt pen, touch resumes after pen debounce, cancel releases input, and area suppresses selection/callout. Hardware palm rejection requires device testing.');
