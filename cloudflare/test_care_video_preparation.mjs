import assert from 'node:assert/strict';
import {prepareActivityVideo} from './care_video_ui.mjs';
import {videoLimit} from './care_videos.mjs';
let duration=60,calls=0;
const compressed=new File(['mp4'],'compressed.mp4',{type:'video/mp4'});
globalThis.window={compressActivityVideo:async(file,progress)=>{calls++;progress(80);return compressed;}};
globalThis.document={documentElement:{lang:'en'},createElement(tag){
 if(tag==='video')return {duration,readyState:2,set src(url){queueMicrotask(()=>this.onloadedmetadata());},
  set currentTime(time){queueMicrotask(()=>this.onseeked());},pause(){},load(){},removeAttribute(){}};
 return {getContext:()=>new Proxy({},{get:()=>()=>{}}),toBlob:fn=>fn(new Blob(['poster']))};
}};
function clip(size){
 const file=new File(['test'],'video.mov',{type:'video/quicktime'});
 Object.defineProperty(file,'size',{value:size});return file;
}
const exact=clip(videoLimit),large=clip(videoLimit+1);
assert.equal((await prepareActivityVideo(exact,'1')).file,exact);
duration=60.01;
await assert.rejects(prepareActivityVideo(large,'2'),/60 seconds/);
assert.equal(calls,0);
duration=60;
const messages=[];
assert.equal((await prepareActivityVideo(large,'3',s=>messages.push(s))).file,compressed);
assert.equal(calls,1);assert.match(messages.at(-1),/80%/);
window.compressActivityVideo=async()=>large;
await assert.rejects(prepareActivityVideo(large,'4'),/50 MB/);
window.compressActivityVideo=async()=>{throw Error('unsupported');};
await assert.rejects(prepareActivityVideo(large,'5'),/Could not compress/);
console.log('Video preparation boundaries, progress and failure handling passed');
