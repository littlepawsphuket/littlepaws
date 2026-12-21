import assert from 'node:assert/strict';
import {timelineStream,renditionSize} from './timeline_stream.mjs';
import {videoResponse} from './care_videos.mjs';
globalThis.FixedLengthStream??=class extends TransformStream{constructor(){super()}};
const data=Uint8Array.from({length:80000},(_,i)=>i%251);
const key='care/videos/'+'a'.repeat(36)+'.mp4',row={object_key:key,byte_size:data.length,mime:'video/mp4'};
let heads=0;
const reads=[];
const media={async head(){heads++;return null;},async get(k,{range}){
 const {offset,length}=range;reads.push([offset,length]);
 const body=new ReadableStream({start(c){c.enqueue(data.slice(offset,offset+length));c.close();}});
 return {body,size:data.length,range,etag:'one'};
}};
for(const [range,start,end] of [['0-1',0,2],['1400-',1400,80000],['-4096',75904,80000],['0-999999',0,80000],['300-850',300,851]]){
 const res=await videoResponse(media,row,new Request('https://example.test',{headers:{Range:'bytes='+range}}),false,true,true);
 assert.equal(res.status,206);assert.equal(res.headers.get('Content-Range'),'bytes '+start+'-'+(end-1)+'/80000');
 assert.deepEqual(new Uint8Array(await res.arrayBuffer()),data.slice(start,end));
}
assert.equal(heads,1);
for(const failure of ['short','timeout','error']){
 let calls=0;
 const bucket={async get(k,opts){
  if(calls++)return media.get(k,opts);
  return {size:data.length,etag:'one',body:new ReadableStream({start(c){c.enqueue(data.slice(120,250));if(failure==='short')c.close();},pull(c){if(failure==='error')c.error(Error('disconnect'));}})};
 }};
 const body=await timelineStream(bucket,key,120,2000,data.length,new AbortController().signal,20);
 assert.deepEqual(new Uint8Array(await new Response(body).arrayBuffer()),data.slice(120,2120));
 assert.deepEqual(reads.at(-1),[250,1870]);assert.equal(calls,2);
}
console.log('Ranges, metadata cache, interrupted reads, timeout and exact resume passed');
