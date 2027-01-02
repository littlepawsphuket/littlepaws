import {promotionStaff} from '../promotion_staff.mjs';
import {sampleMedia} from '../promotions.mjs';
import {isolated,missing} from './isolation.mjs';
const encode=s=>new TextEncoder().encode(s);
const approved={
 video:'4b7216283de596c77fde9e80032b45805f896fcc9816bdfb6b657a2f2851206a',
 photo:'7925a3395aeb03cb36a619759c4bf106205bcd18c3ba7d934f71745c5d3aed53'
};
export default {async fetch(req,bindings){
 const u=new URL(req.url),path=u.pathname;
 if(u.protocol!=='https:'||u.hostname!==bindings.STAGE_HOST||!bindings.PREVIEW_PASSWORD)return missing();
 const expected=encode('Basic '+btoa('preview:'+bindings.PREVIEW_PASSWORD));
 const auth=encode(req.headers.get('Authorization')||'');
 if(expected.length!==auth.length||!crypto.subtle.timingSafeEqual(expected,auth))
  return new Response('Staging only',{status:401,headers:{'WWW-Authenticate':'Basic realm="Little Paws Staging"','Cache-Control':'no-store'}});
 const env=isolated(bindings);
 if(path==='/')return Response.redirect(u.origin+'/api/promotions'+u.search,302);
 const admin=await env.DB.prepare('SELECT u.id,u.is_admin,a.email FROM app_users u JOIN staff_access_identities a ON a.user_id=u.id WHERE u.active=1 AND u.id=1').first();
 if(!admin?.is_admin)return missing();
 // Installation accepts only the two approved binary digests. Never replace other objects.
 const install=/^\/install\/(video|photo)$/.exec(path);
 if(install&&req.method==='PUT'&&req.headers.get('Origin')===u.origin){
  const slot=install[1],key=sampleMedia[slot];
  if(+req.headers.get('Content-Length')!==(slot==='video'?7530503:571931))return missing();
  const bytes=await req.arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==approved[slot])return missing();
  await env.MEDIA.put(key,bytes,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:slot==='video'?'video/mp4':'image/jpeg'}});
  return new Response(null,{status:204});
 }
 if(path==='/api/promotions'||path.startsWith('/api/promotions/'))return promotionStaff(req,env,admin);
 return missing();
}};
