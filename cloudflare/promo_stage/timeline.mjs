import {demoTimelineRoute,demoTimelinePage} from '../demo_timeline.mjs';
import {offerRoute,selectOffer} from '../promotions.mjs';
import {staffAsset} from '../staff_assets.mjs';
import {isolated,missing} from './isolation.mjs';
export default {async fetch(req,bindings){
 const u=new URL(req.url),path=u.pathname;
 if(u.hostname!==bindings.STAGE_HOST||!['GET','HEAD'].includes(req.method))return missing();
 const env=isolated(bindings);
 if(path==='/')return Response.redirect(u.origin+'/demo/timeline',302);
 if(path==='/family/brand/logo.png')return staffAsset(req,'little-paws-logo.png',env);
 if(path==='/family/brand/noto-sans-thai.ttf')return bindings.PUBLIC_SITE_ASSETS.fetch(req);
 if(path==='/demo/timeline'){
  const tier=u.searchParams.get('tier')==='member'?'member':'vip';
  const offer=await selectOffer(env.DB,tier==='vip'?1:2,tier);
  const response=demoTimelinePage(u,offer,tier);
  response.headers.set('Cache-Control','no-store');
  return response;
 }
 if(path.startsWith('/demo/timeline/'))return demoTimelineRoute(req,env);
 if(path.startsWith('/offers/'))return offerRoute(req,env);
 return missing();
}};
