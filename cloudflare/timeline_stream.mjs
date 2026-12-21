// Only cache immutable object metadata. Authorization stays in the request handler.
const sizes=new WeakMap();
export async function renditionSize(bucket,key){
 let cache=sizes.get(bucket);
 if(!cache){cache=new Map();sizes.set(bucket,cache);}
 const hit=cache.get(key);
 if(hit?.until>Date.now())return hit.size;
 const head=await bucket.head(key);
 const size=head?.size||0;
 if(cache.size>=256)cache.delete(cache.keys().next().value);
 cache.set(key,{size,until:Date.now()+60000});
 return size;
}

async function deadline(promise,ms){
 let timer;
 try{return await Promise.race([promise,new Promise((_,reject)=>{
  timer=setTimeout(()=>reject(Error('storage timeout')),ms);
 })]);}finally{clearTimeout(timer);}
}

// Keep one continuous HTTP response. Retry only missing bytes on R2 failure.
// Reads are backpressured by the client. A slow downstream write is not a stalled read.
export async function timelineStream(bucket,key,offset,length,size,signal,timeout=8000){
 let remaining=length,retries=0,reader,etag,stopped=false;
 const cancel=()=>{stopped=true;reader?.cancel().catch(()=>{});};
 async function open(){
  const pending=bucket.get(key,{range:{offset,length:remaining}});
  let obj;
  try{obj=await deadline(pending,timeout);}
  catch(e){pending.then(o=>o?.body?.cancel?.()).catch(()=>{});throw e;}
  if(!obj)return null;
  if(stopped||signal.aborted||(obj.size!=null&&obj.size!==size)||
     (obj.range?.offset!=null&&obj.range.offset!==offset)||(etag&&obj.etag!==etag)){
   obj.body.cancel?.().catch(()=>{});throw Error('invalid range or version');
  }
  etag=obj.etag;
  return obj.body;
 }
 let body;
 while(!signal.aborted){
  try{body=await open();break;}catch(e){if(++retries>2)throw e;}
 }
 if(!body||!body.getReader)return body;
 const pipe=new FixedLengthStream(length),writer=pipe.writable.getWriter();
 reader=body.getReader();
 signal.addEventListener('abort',cancel,{once:true});
 writer.closed.catch(cancel);
 async function pump(){
  try{
   while(remaining>0&&!stopped){
    let chunk;
    try{
     if(!reader)reader=(await open()).getReader();
     const {done,value}=await deadline(reader.read(),timeout);
     if(done||!value?.length||value.length>remaining)throw Error('incomplete storage read');
     chunk=value;
    }catch(e){
     reader?.cancel().catch(()=>{});reader=null;
     if(stopped||++retries>2)throw e;
     continue;
    }
    await writer.write(chunk);offset+=chunk.length;remaining-=chunk.length;
   }
   if(remaining)throw Error('cancelled');
   await writer.close();
  }catch(e){await writer.abort(e).catch(()=>{});}
  finally{signal.removeEventListener('abort',cancel);cancel();}
 }
 void pump();
 return pipe.readable;
}
