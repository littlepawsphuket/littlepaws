import {authorizedStaff} from './stay_payments.mjs';
import {staffConcierge,reviewConcierge} from './rewards/family_concierge.mjs';
import {staffExperience,reviewExperience} from './rewards/family_experience.mjs';
export async function staffFamilyExperience(request,env,user){const url=new URL(request.url),headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'},json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers});try{
 if(request.method==='GET'){if(url.searchParams.get('summary')==='1')return json({pending:await familyPendingCount(env.DB,user)});
 const dog=url.searchParams.get('dog'),customer=url.searchParams.get('customer');if(dog!==null&&(!/^\d+$/.test(dog)||Number(dog)<1)||customer!==null&&(!/^\d+$/.test(customer)||Number(customer)<1))return json({status:'invalid'},400);const [result,extra]=await Promise.all([
  staffExperience(env,user,{dogId:dog?Number(dog):null,customerId:customer?Number(customer):null}),
  !dog&&!customer?staffConcierge(env,user):{}
 ]);
 return json({...result,...extra});}
 if(request.method!=='POST')return json({status:'method_not_allowed'},405);if(request.headers.get('Origin')!==url.origin)return json({status:'invalid_origin'},403);if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json({status:'invalid'},415);let size=0;const chunks=[];for await(const chunk of request.body||[]){size+=chunk.length;if(size>6000)return json({status:'invalid_size'},413);chunks.push(chunk);}const bytes=new Uint8Array(size);let i=0;for(const c of chunks){bytes.set(c,i);i+=c.length;}const input=JSON.parse(new TextDecoder().decode(bytes));return json(await (['pickup_ready','pickup_cancel','home_acknowledge'].includes(input.action)?reviewConcierge:reviewExperience)(env,user,input));
 }catch(e){return json({status:e.code||'temporarily_unavailable'},e.code==='forbidden'?403:e.code==='conflict'?409:e.code==='invalid'||e instanceof SyntaxError?400:503);}}

// Match the same 50-row windows as the staff concierge lists, without fetching messages.
export async function familyPendingCount(db,actor){
 const row=await db.prepare(`SELECT
  (SELECT COUNT(*) FROM family_special_requests WHERE status='submitted')+
  (SELECT COUNT(*) FROM family_pet_care WHERE revision>reviewed_revision)+
  (SELECT COUNT(*) FROM (
    SELECT p.status FROM family_pickups p JOIN customers c ON c.id=p.customer_id JOIN stays s ON s.id=p.stay_id AND s.customer_id=p.customer_id
    WHERE s.status='checked_in' AND s.checkout=date('now','+7 hours') AND s.cancelled_at IS NULL AND p.status IN('submitted','ready')
    ORDER BY p.created_at LIMIT 50) WHERE status='submitted')+
  (SELECT MIN(50,COUNT(*)) FROM family_home_feedback f JOIN customers c ON c.id=f.customer_id JOIN stays s ON s.id=f.stay_id AND s.customer_id=f.customer_id
    WHERE s.status='completed' AND s.cancelled_at IS NULL AND f.status='submitted') pending
  WHERE ${authorizedStaff}`).bind(actor.id,actor.email).first();
 if(!row)throw Object.assign(Error('forbidden'),{code:'forbidden'});
 return row.pending;
}
