import assert from 'node:assert/strict';
import {deliverCareBatch} from './care_batch_ui.mjs';
import {outstandingPage} from './staff_ui.mjs';
const original=globalThis.fetch;
try{
 const recipients=[2,3].map(n=>({stay_id:n,dog_id:n,dog_name:'Dog '+n}));
 const messages=[],copied=new Set(),key='a'.repeat(32);
 const options={recipients,copied,key,source:{eventId:1},signal:new AbortController().signal,
   report:s=>messages.push(s),en:false,sendMs:15,checkMs:15};
 const calls=[];
 const hang=signal=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout')),{once:true}));
 globalThis.fetch=async(path,{signal,body})=>{
  const payload=JSON.parse(body);calls.push([path,payload]);
  if(payload.action==='copy-event')return hang(signal);
  return Response.json({status:path.includes('/dogs/2/')?'saved':'pending'});
 };
 assert.equal(await deliverCareBatch(options),false);
 assert.equal(calls.length,4);
 assert.equal(calls[1][1].action,'copy-event','second recipient starts before first timeout');
 assert.deepEqual([...copied],['2:2']);
 assert.match(messages.at(-1),/2 \/ 3/);
 assert.match(messages.at(-1),/Dog 3/);assert.doesNotMatch(messages.at(-1),/Dog 2/);
 globalThis.fetch=async(path,{body})=>{calls.push([path,JSON.parse(body)]);return Response.json({status:'saved'});};
 assert.equal(await deliverCareBatch(options),true);
 assert.equal(calls.length,5);assert.match(calls.at(-1)[0],/dogs\/3/);
 assert(calls.every(([,form])=>form.key===key&&form.source.eventId===1));
 copied.clear();
 globalThis.fetch=async(path,{body})=>{if(JSON.parse(body).action==='copy-event')throw Error('lost response');return Response.json({status:'saved'});};
 assert.equal(await deliverCareBatch(options),true);assert.equal(copied.size,2);
 copied.clear();
 globalThis.fetch=async(path,{signal})=>hang(signal);
 assert.equal(await deliverCareBatch({...options,en:true}),false);
 assert.match(messages.at(-1),/Not confirmed/);assert.equal(copied.size,0);
 for(const lang of ['en','th']){
  const html=await outstandingPage(true,true,'classic','Test',lang).text();
  assert(html.includes('async function deliverCareBatch('));
  for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new Function(m[1]);
 }
 console.log('Passed delayed, lost, partially saved and unconfirmed group deliveries, retry scope, TH/EN.');
}finally{globalThis.fetch=original;}
