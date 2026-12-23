import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const script=await readFile(new URL('../public-site/private-club/dist/pass-samples.js',import.meta.url),'utf8');
for(const loaded of [false,true]){
 const box={clientWidth:300,style:{},dataset:{}},card={getBoundingClientRect:()=>({height:1736})},doc={getElementById:()=>card,fonts:{load:async()=>[],ready:Promise.resolve()},images:[{decode:async()=>{}}]};let listener;
 const frame={parentElement:box,style:{setProperty(key,value,priority){assert.equal(priority,'important');this[key]=value;}},dataset:{},contentDocument:loaded?doc:null,addEventListener(name,fn){assert.equal(name,'load');listener=fn;}};
 runInNewContext(script,{document:{querySelectorAll:()=>[frame]},window:{},addEventListener(){}});
 if(!loaded){frame.contentDocument=doc;await listener();}else await new Promise(resolve=>setImmediate(resolve));
 assert.equal(box.dataset.ready,'true');assert.equal(box.style.height,'483px');assert.equal(frame.style.transform,'scale('+300/1080+')');
}
for(const days of [15,45])for(const lang of ['th','en']){const html=await readFile(new URL('../public-site/private-club/dist/stay-pass-sample-'+days+'-'+lang+'.html',import.meta.url),'utf8');assert(html.includes('id="image-card"'));assert(!html.includes('<script'));assert(html.includes('LP-SP-SAMPLE'+days));if(days===45){assert(html.includes('45 DAYS · SIGNATURE COLLECTION'));assert(html.includes('vip-signature'));assert(!html.includes('SAMPLE60'));}assert(html.includes('script-src \'none\''));}
console.log('Public pass samples passed: late and early iframe load, real card geometry, four script-free fictional documents.');
