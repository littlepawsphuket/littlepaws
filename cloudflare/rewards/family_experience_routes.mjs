import {familyMedals,pickup,homeFeedback,familyInvites,passport,conciergeContext} from './family_concierge.mjs';
import {profileSession} from './profile_auth.mjs';
import {experienceOverview,careNotebook,saveCareNotebook,preparation,savePreparation,specialRequests,createSpecialRequest,repeatBooking,album,favoritePhoto,familyPhoto,stayReport,familyNotifications,readFamilyNotifications} from './family_experience.mjs';
import {familyStayReport} from './family_report.mjs';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
async function input(request){if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')throw Object.assign(Error(),{code:'invalid'});let size=0;const chunks=[];for await(const chunk of request.body||[]){size+=chunk.length;if(size>24000)throw Object.assign(Error(),{code:'invalid_size'});chunks.push(chunk);}const bytes=new Uint8Array(size);let i=0;for(const chunk of chunks){bytes.set(chunk,i);i+=chunk.length;}const body=JSON.parse(new TextDecoder().decode(bytes));if(!body||typeof body!=='object'||Array.isArray(body))throw Error('invalid');return body;}
export async function familyExperienceRoute(request,env,link,action){const url=new URL(request.url),session=await profileSession(env,request,link);if(!session)return json({status:'authentication_required'},401);if(!['GET','POST'].includes(request.method))return json({status:'method_not_allowed'},405);if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);
 try{let result;const [kind,key,sub]=action.split('/');if(sub)return json({status:'not_found'},404);const body=request.method==='POST'?await input(request):null;
 if(kind==='concierge'&&key==='context'&&request.method==='GET')result=await conciergeContext(env,session);
 else if(kind==='pickup'&&key)result=await pickup(env,session,key,body);
 else if(kind==='home'&&key)result=await homeFeedback(env,session,key,body);
 else if(kind==='invites'&&key)result=await familyInvites(env,session,key,body);
 else if(kind==='medals'&&!key&&request.method==='GET')result=await familyMedals(env,session);
 else if(kind==='passport'&&!key&&request.method==='GET')result=await passport(env,session,{offset:Number(url.searchParams.get('offset')||0)});
 else if(kind==='overview'&&request.method==='GET')result=await experienceOverview(env,session);
 else if(kind==='notifications')result=request.method==='POST'?await readFamilyNotifications(env,session):await familyNotifications(env,session);
 else if(kind==='care'&&key)result=request.method==='POST'?await saveCareNotebook(env,session,key,body):await careNotebook(env,session,key);
 else if(kind==='preparation'&&key)result=request.method==='POST'?await savePreparation(env,session,key,body):await preparation(env,session,key);
 else if(kind==='requests'&&key)result=request.method==='POST'?await createSpecialRequest(env,session,key,body):await specialRequests(env,session,key);
 else if(kind==='repeat'&&key&&request.method==='GET')result=await repeatBooking(env,session,key);
 else if(kind==='album'&&key&&request.method==='GET')result=await album(env,session,key,{after:Number(url.searchParams.get('after')||0),favorites:url.searchParams.get('favorites')==='1'});
 else if(kind==='favorite'&&key&&request.method==='POST')result=await favoritePhoto(env,session,key,body.favorite);
 else if(kind==='photo'&&key&&request.method==='GET'){const photo=await familyPhoto(env,session,key);if(!photo)return json({status:'not_found'},404);result=new Response(photo.body,{headers:{...headers,'Content-Type':'image/jpeg',...(url.searchParams.has('download')?{'Content-Disposition':'attachment; filename="little-paws-memory.jpg"'}:{})}});}
 else if(kind==='report'&&key&&request.method==='GET')result=familyStayReport(await stayReport(env,session,key),{path:'/family/'+link,lang:url.searchParams.get('lang')==='en'?'en':'th'});
 else return json({status:'not_found'},404);
 const current=await profileSession(env,request,link);if(!current||JSON.stringify(current.settings)!==JSON.stringify(session.settings)){if(result instanceof Response)await result.body?.cancel?.();return json({status:'authentication_required'},401);}return result instanceof Response?result:json(result);
 }catch(e){const code=e.code||(e instanceof SyntaxError?'invalid':'temporarily_unavailable');return json({status:code},['hidden','not_found'].includes(code)?404:['conflict','closed','idempotency_conflict'].includes(code)?409:code==='temporarily_unavailable'?503:400);}
}
