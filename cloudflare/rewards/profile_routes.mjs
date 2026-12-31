import {timelineSignup,timelineSignupAccount} from '../customer_portal_auth.mjs';
import {timelineSetupPage} from '../customer_site.mjs';
import {presentationTier} from './presentation_tier.mjs';
import {familyExperienceRoute} from './family_experience_routes.mjs';
import {repeatBooking} from './family_experience.mjs';
import {familyBookingPhoto} from '../booking_photos.mjs';
import {customerBrandTheme} from '../customer_brand.mjs';
import {customerBookingPage} from '../customer_booking_page.mjs';
import {customerBookingData,customerBookingQuote,addCustomerBookingPet,submitCustomerBooking} from '../customer_booking.mjs';
import {captureImageHeaders} from '../stay_pass/touch_image.mjs';
import {ownedPassCard} from './profile_pass_card.mjs';
import {familyBrandFont} from './profile_design.mjs';
import {rewardsConfig} from './settings.mjs';
import {profileEnabled,profileSession,loginProfile,logoutProfile,profileResourceKey} from './profile_auth.mjs';
import {familyPage} from './profile_page.mjs';
import {familyProfileOverview,familyProfileSection} from './profile_data.mjs';
import {imageAssets} from '../stay_pass/image_assets.mjs';
import {customerThemeAsset} from '../customer_theme.mjs';
import {validDogPhotoKey} from '../timeline.mjs';
import {initialRewards} from './rules.mjs';
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff'};
const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8',...extra}});
async function input(request,max=1024){
 if(request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')throw Error('invalid');
 const reader=request.body?.getReader();if(!reader)throw Error('invalid');let size=0,chunks=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw Error('invalid');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let i=0;for(const c of chunks){bytes.set(c,i);i+=c.length;}const data=JSON.parse(new TextDecoder().decode(bytes));if(!data||Array.isArray(data)||typeof data!=='object')throw Error('invalid');return data;
}
export async function familyProfileRoute(request,env){
 if(!profileEnabled(env))return json({status:'not_found'},404);
 try{
  const photoUrl=new URL(request.url),photoMatch=/^\/family\/([A-Za-z0-9_-]{43})\/booking\/pets\/([A-Za-z0-9_-]{32,43})\/photo$/.exec(photoUrl.pathname);
  if(photoMatch){const session=await profileSession(env,request,photoMatch[1]);if(!session)return json({status:'authentication_required'},401);if(!['GET','POST'].includes(request.method))return json({status:'method_not_allowed'},405);if(request.method==='POST'&&request.headers.get('Origin')!==photoUrl.origin)return json({status:'invalid_origin'},403);try{const result=await familyBookingPhoto(env,request,session,photoMatch[2]);if(!await profileSession(env,request,photoMatch[1]))return json({status:'authentication_required'},401);return request.method==='GET'?(result?new Response(result.body,{headers:{...headers,'Content-Type':'image/jpeg'}}):json({status:'not_found'},404)):json(result);}catch(error){if(error.code)return json({status:error.code},400);throw error;}}
  const experienceMatch=/^\/family\/([A-Za-z0-9_-]{43})\/experience\/(.+)$/.exec(photoUrl.pathname);
  if(experienceMatch)return familyExperienceRoute(request,env,experienceMatch[1],experienceMatch[2]);
  const bookingUrl=new URL(request.url),bookingMatch=/^\/family\/([A-Za-z0-9_-]{43})\/booking(?:\/(data|quote|pets|submit))?$/.exec(bookingUrl.pathname);
  if(bookingMatch){
   const [,link,action]=bookingMatch,session=await profileSession(env,request,link);
   if(!session&&!action&&env.CUSTOMER_PASSWORD_LOGIN==='1')return new Response(null,{status:303,headers:{...headers,Location:'/login?next=booking'}});
   if(!action&&request.method==='GET')return customerBookingPage({path:'/family/'+link,authenticated:!!session,lang:bookingUrl.searchParams.get('lang')==='en'?'en':'th',theme:customerBrandTheme,vip:!!session&&(await presentationTier(env.DB,session.customer_id))==='vip'});
   if(!session)return json({status:'authentication_required'},401);
   if(action==='data'&&request.method==='GET'){const data=await customerBookingData(env,session);const repeat=bookingUrl.searchParams.get('repeat');if(repeat)data.prefill=(await repeatBooking(env,session,repeat)).prefill;return await profileSession(env,request,link)?json(data):json({status:'authentication_required'},401);}
   if(!['quote','pets','submit'].includes(action)||request.method!=='POST')return json({status:'method_not_allowed'},405);
   if(request.headers.get('Origin')!==bookingUrl.origin)return json({status:'invalid_origin'},403);
   if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({status:'invalid'},415);
   const bytes=Number(request.headers.get('Content-Length'));if(bytes>16384)return json({status:'invalid_size'},413);
   const reader=request.body?.getReader();if(!reader)return json({status:'invalid'},400);const chunks=[];let length=0;
   try{for(;;){const part=await reader.read();if(part.done)break;length+=part.value.length;if(length>16384){await reader.cancel();return json({status:'invalid_size'},413);}chunks.push(part.value);}}finally{reader.releaseLock();}
   const all=new Uint8Array(length);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}let body;try{body=JSON.parse(new TextDecoder().decode(all));}catch{return json({status:'invalid'},400);}
   if(!body||typeof body!=='object'||Array.isArray(body))return json({status:'invalid'},400);
   try{
    if(action==='quote'){const priced=await customerBookingQuote(env,session,body);return json({status:'ready',quote:priced.quote,quote_hash:priced.quote_hash});}
    return json(await (action==='pets'?addCustomerBookingPet:submitCustomerBooking)(env,session,body));
   }catch(error){if(error.code)return json({status:error.code},400);throw error;}
  }
  const url=new URL(request.url),match=/^\/family\/([A-Za-z0-9_-]{43})(?:\/(session|logout|first-password|data|card-data|card-assets|pass-card\/[A-Za-z0-9_-]{43}|pets\/[A-Za-z0-9_-]{43}\.jpg))?$/.exec(url.pathname);
  if(/^\/family\/brand\/(?:noto-sans-thai|cormorant-garamond)\.ttf$/.test(url.pathname)&&request.method==='GET'){
   const font=await familyBrandFont(env,url.pathname.split('/').at(-1));
   return font?new Response(font,{headers:{...headers,'Content-Type':'font/ttf','Cache-Control':'public, max-age=86400'}}):json({status:'unavailable'},503);
  }
  if(url.pathname==='/family/brand/logo.png'&&request.method==='GET'){
   const asset=await customerThemeAsset('little-paws-logo.png',env);
   return asset?new Response(asset.bytes,{headers:{...headers,'Content-Type':asset.type}}):json({status:'unavailable'},503);
  }
  if(!match)return json({status:'not_found'},404);const [,link,action='']=match,path='/family/'+link;
  if(request.method==='POST'){
   if(!['session','logout','first-password'].includes(action))return json({status:'method_not_allowed'},405);
   if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);
   let body;if(action!=='logout'){try{body=await input(request,action==='first-password'?2048:1024);}catch{return json({status:'invalid_request'},400);}}
   const result=action==='first-password'?await timelineSignup(env,request,link,url.searchParams.get('from'),body):action==='logout'?await logoutProfile(env,request,link):await loginProfile(env,request,link,body);
   const {cookie,...publicResult}=result;return json(publicResult,{verified:200,ready:200,authenticated:200,logged_out:200,rate_limited:429,invalid_origin:403}[result.status]||401,{...(cookie?{'Set-Cookie':cookie}:{}),...(result.retry_after?{'Retry-After':String(result.retry_after)}:{})});
  }
  if(request.method!=='GET')return json({status:'method_not_allowed'},405);
  const session=await profileSession(env,request,link);
  const source=url.searchParams.get('from');
  if(!action&&!session&&await timelineSignupAccount(env,link,source))return timelineSetupPage(url.searchParams.get('lang')==='en'?'en':'th',source);
  if(!action){if(!session&&env.CUSTOMER_PASSWORD_LOGIN==='1')return new Response(null,{status:303,headers:{...headers,Location:'/login'}});const from=url.searchParams.get('from');return familyPage({path,theme:customerBrandTheme,language:url.searchParams.get('lang')==='en'?'en':'th',authenticated:!!session,back:/^[A-Za-z0-9_-]{43}$/.test(from||'')?'/updates/'+from:null});}
  if(action==='session')return json({authenticated:!!session},session?200:401);
  if(!session)return json({status:'authentication_required'},401);
  let response;
  if(action.startsWith('pass-card/')){const raw=url.searchParams.get('page'),result=await ownedPassCard(env,session,action.slice(10),{lang:url.searchParams.get('lang')||'th',page:raw===null?null:Number(raw),capture:url.searchParams.get('capture')==='1'});response=result.html?new Response(result.html,{headers:{...headers,...captureImageHeaders}}):result.bytes?new Response(result.bytes,{headers:{...headers,'Content-Type':result.type}}):json(result);
  }else if(action==='data'){
   const section=url.searchParams.get('section');response=json(section?await familyProfileSection(env,session,section,{offset:Number(url.searchParams.get('offset')||0)}):await familyProfileOverview(env,session));
  }else if(action==='card-assets'){
   if(!session.settings.cards||!session.settings.membership)return json({status:'hidden'},404);response=json(await imageAssets(env));
  }else if(action==='card-data'){
   const kind=url.searchParams.get('kind');if(!['membership','stamps'].includes(kind)||!session.settings.cards||!session.settings.membership||kind==='stamps'&&!session.settings.wallet)return json({status:'hidden'},404);
   const revision=await env.DB.prepare('SELECT revision FROM rewards_memberships WHERE customer_id=?').bind(session.customer_id).first();
   const [m,{pets},w]=await Promise.all([
    familyProfileSection(env,session,'membership'),
    session.settings.pets?familyProfileSection(env,session,'pets'):{pets:[]},
    kind==='stamps'?familyProfileSection(env,session,'wallet'):null
   ]);
   if(!revision||revision.revision!==(await env.DB.prepare('SELECT revision FROM rewards_memberships WHERE customer_id=?').bind(session.customer_id).first())?.revision)return json({status:'refresh_required'},409);
   response=json({member:{name:m.name,member_number:m.member_number,current_tier:m.tier,joined_at:m.joined_at,vip_expires_at:m.vip_expires_at},pets:pets.map(p=>({name:p.name})),show_spending:session.settings.spending,
    progress:{progress_basis_points:m.progress_basis_points,...(m.spending?{spending_cents:m.spending.qualifying_cents,remaining_cents:m.spending.remaining_cents}:{})},
    defaults:{vip_discount_basis_points:m.benefits.boarding_discount_basis_points,vip_multiplier:{numerator:Math.round(Number(m.benefits.stamp_multiplier)*100),denominator:100},redemption_units:(await rewardsConfig(env.DB)).redemption_units,...(m.spending?{qualification_cents:m.spending.target_cents}:{})},
    ...(w?{wallet:{balance_units:w.balance_units,earliest_expiry_units:w.expiring_units,earliest_expiry:w.expires_at}}:{}),generated_at:new Date().toISOString()});
  }else if(action.startsWith('pets/')&&session.settings.pets){
   const key=action.slice(5,-4),pets=(await env.DB.prepare('SELECT d.id,p.object_key FROM dogs d JOIN dog_photos p ON p.dog_id=d.id WHERE d.customer_id=? AND d.archived=0').bind(session.customer_id).all()).results;let photo=null;
   for(const p of pets)if(await profileResourceKey(env,session,'pet',p.id)===key&&validDogPhotoKey(p.object_key,p.id)){photo=await env.MEDIA?.get(p.object_key);break;}
   if(!photo)return json({status:'not_found'},404);response=new Response(photo.body,{headers:{...headers,'Content-Type':'image/jpeg'}});
  }else return json({status:'not_found'},404);
  // Revocation/visibility changes during asset or database reads also win.
  const current=await profileSession(env,request,link);if(!current||JSON.stringify(current.settings)!==JSON.stringify(session.settings)){await response.body?.cancel?.();return json({status:'authentication_required'},401);}return response;
 }catch(e){return json({status:['not_found','hidden','wrong_family'].includes(e.code)?'not_found':e.code==='refresh_required'?'refresh_required':'temporarily_unavailable'},['not_found','hidden','wrong_family'].includes(e.code)?404:e.code==='refresh_required'?409:503);}
}
