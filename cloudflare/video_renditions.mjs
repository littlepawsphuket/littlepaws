import {validVideoKey,videoSeconds,inspectStoredVideo,videoResponse} from './care_videos.mjs';
import {mobileKey} from './care_shared.mjs';

// Only the authenticated administrator can select a source. Never accept storage paths from the browser.
export async function optimizeVideo(request,env,json,boundedBody){
 const url=new URL(request.url),id=Number(url.searchParams.get('id'));
 if(!id&&request.method==='GET'){
  const rows=await env.DB.prepare('SELECT MIN(id) id FROM care_videos GROUP BY object_key ORDER BY id').all();
  return json({ids:rows.results.map(r=>r.id)});
 }
 if(!Number.isSafeInteger(id)||id<1)return json({error:'invalid'},400);
 const row=await env.DB.prepare('SELECT * FROM care_videos WHERE id=?').bind(id).first();
 if(!row||!validVideoKey(row.object_key))return json({error:'missing'},404);
 const key=mobileKey(row.object_key);
 if(request.method==='GET'){
  if(await env.MEDIA.head(key))return new Response(null,{status:204});
  return videoResponse(env.MEDIA,row,request,false,false);
 }
 if(request.method!=='POST'||request.headers.get('Origin')!==url.origin||request.headers.get('Content-Type')!=='video/mp4')return json({error:'invalid'},403);
 const bytes=await boundedBody(request,row.byte_size);
 if(!bytes?.length||bytes.length>=row.byte_size)return json({error:'size'},413);
 const local={get:async(_,opts)=>({arrayBuffer:async()=>bytes.slice(opts.range.offset,opts.range.offset+opts.range.length).buffer})};
 let info;
 // Existing one-minute clips must retain their full duration on mobile.
 const maxSeconds=row.duration_ms>videoSeconds*1000?60:videoSeconds;
 try{info=await inspectStoredVideo(local,key,bytes.length,maxSeconds);}catch{return json({error:'invalid'},422);}
 if(info.mime!=='video/mp4'||info.codec!=='avc1'||Math.abs(info.duration_ms-row.duration_ms)>600)return json({error:'invalid'},422);
 if(!await env.DB.prepare('SELECT 1 FROM care_videos WHERE id=? AND object_key=?').bind(id,row.object_key).first())return json({error:'missing'},404);
 await env.MEDIA.put(key,bytes,{httpMetadata:{contentType:'video/mp4'}});
 return json({saved:true});
}
