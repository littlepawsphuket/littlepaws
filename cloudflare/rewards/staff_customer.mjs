import {familyProfileSection} from './profile_data.mjs';
import {fullProfileSections} from './profile_auth.mjs';
// Called only after the existing staff customer endpoint authorizes its reader.
// Uses the same projections as the family portal; no write or customer-input identity.
export async function customerRewards(env,customerId){
 const m=await env.DB.prepare('SELECT id FROM rewards_memberships WHERE customer_id=?').bind(customerId).first();if(!m)return {status:'not_enrolled'};
 const access=await env.DB.prepare('SELECT id,link_token,enabled FROM family_profile_access WHERE customer_id=?').bind(customerId).first();
 const context={customer_id:customerId,access_id:access?.id||'staff-read-only',settings:fullProfileSections};
 const results=await Promise.allSettled(['membership','wallet','passes','wallet_history'].map(s=>familyProfileSection(env,context,s)));
 const sections=Object.fromEntries(['membership','wallet','passes','wallet_history'].map((s,i)=>[s,results[i].status==='fulfilled'?results[i].value:{status:'unavailable'}]));
 const phone=await env.DB.prepare('SELECT owner_phone FROM customers WHERE id=?').bind(customerId).first();const phoneReady=/^[+\d\s()-]+$/.test(phone?.owner_phone||'')&&/^\d{8,15}$/.test((phone?.owner_phone||'').replace(/\D/g,''));
 const origin=new URL(env.TIMELINE_ORIGIN);if(origin.protocol!=='https:')throw Error('invalid_origin');
 const membership_history=(await env.DB.prepare('SELECT kind,recorded_at FROM rewards_membership_history WHERE member_id=? ORDER BY recorded_at DESC LIMIT 30').bind(m.id).all()).results;
 return {status:'ready',member_id:m.id,membership_history,...sections,profile:access?{enabled:!!access.enabled,phone_ready:phoneReady,url:origin.origin+'/family/'+access.link_token}:null};
}
