// No production routes, customer data or Access identities in this standalone sandbox.
export function isolated(env){
 const key=k=>{
  if(!/^promotions\/[a-f0-9-]{36}\.(jpg|mp4)$/.test(k))throw Error('Invalid staging media');
  return 'promo-preview-v6/'+k;
 };
 const bucket=env.MEDIA;
 return {DB:env.DB,PUBLIC_SITE_ASSETS:env.PUBLIC_SITE_ASSETS,MEDIA:{
  get:(k,opts)=>bucket.get(key(k),opts),head:k=>bucket.head(key(k)),
  put:(k,b,opts)=>bucket.put(key(k),b,opts),
  delete:keys=>bucket.delete(keys.map(key))
 }};
}
export const missing=()=>new Response(null,{status:404});
