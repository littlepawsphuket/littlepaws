import {membershipView} from './membership.mjs';
// Uses the existing read projection, including renewals. No writes or entitlements.
export async function presentationTier(db,customerId,at=new Date().toISOString()){
 if(!await db.prepare("SELECT name FROM sqlite_master WHERE name='rewards_memberships'").first())return 'member';
 const member=await db.prepare('SELECT * FROM rewards_memberships WHERE customer_id=?').bind(customerId).first();
 return member?(await membershipView(db,member,at)).tier:'member';
}
