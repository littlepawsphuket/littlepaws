import {familyProfileSection} from './profile_data.mjs';
import {fullProfileSections} from './profile_auth.mjs';
// Called only after the existing staff customer endpoint authorizes its reader.
// Uses the same projections as the family portal; no write or customer-input identity.
export async function customerRewards(env,customerId){
 const m=await env.DB.prepare('SELECT m.*,c.name,c.owner_phone FROM rewards_memberships m JOIN customers c ON c.id=m.customer_id WHERE m.customer_id=? AND c.archived=0').bind(customerId).first();if(!m)return {status:'not_enrolled'};
 const [access,{results:membership_history}]=await Promise.all([
  env.DB.prepare('SELECT id,link_token,enabled FROM family_profile_access WHERE customer_id=?').bind(customerId).first(),
  env.DB.prepare('SELECT kind,recorded_at FROM rewards_membership_history WHERE member_id=? ORDER BY recorded_at DESC LIMIT 30').bind(m.id).all()
 ]);
 const context={customer_id:customerId,access_id:access?.id||'staff-read-only',settings:fullProfileSections};
 const options={now:new Date(),shared:{member:m}};
 const results=await Promise.allSettled(['membership','wallet','passes','wallet_history'].map(s=>familyProfileSection(env,context,s,options)));
 const sections=Object.fromEntries(['membership','wallet','passes','wallet_history'].map((s,i)=>[s,results[i].status==='fulfilled'?results[i].value:{status:'unavailable'}]));
 const phoneReady=/^[+\d\s()-]+$/.test(m.owner_phone||'')&&/^\d{8,15}$/.test((m.owner_phone||'').replace(/\D/g,''));
 const origin=new URL(env.TIMELINE_ORIGIN);if(origin.protocol!=='https:')throw Error('invalid_origin');
 return {status:'ready',member_id:m.id,membership_history,...sections,profile:access?{enabled:!!access.enabled,phone_ready:phoneReady,url:origin.origin+'/family/'+access.link_token}:null};
}
