import {requireAdmin} from './repository.mjs';
import {validateServiceSnapshot} from './service_terms.mjs';
import {integer,roundedDivision,fail} from './rules.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
export async function rewardStayExtension(db,stay,price,dogs,quote,actor){
 let record;try{record=await db.prepare(`SELECT r.*,a.id linked_booking,a.cloud_revision booking_revision FROM rewards_service_agreements r LEFT JOIN appointments a ON a.id=r.booking_id WHERE (a.stay_id=? AND r.source_revision=a.cloud_revision) OR r.direct_stay_id=? ORDER BY r.recorded_at DESC,r.rowid DESC LIMIT 1`).bind(stay.id,stay.id).first();}catch(e){if(/no such table.*rewards_service_agreements/i.test(e.message))return null;throw e;}
 if(!record){if(price?.rewards_redemption)fail('service_terms_missing');return null;}
 await requireAdmin(db,actor);const original=validateServiceSnapshot(JSON.parse(record.snapshot)),member=await db.prepare('SELECT id,revision FROM rewards_memberships WHERE id=? AND customer_id=?').bind(record.member_id,stay.customer_id).first();if(!member)fail('wrong_family');
 const {snapshot,added,total,discount}=additionalServiceTerms(original,record,stay,price,dogs,quote);
 return {member_id:member.id,member_revision:member.revision,booking_id:record.booking_id||null,booking_revision:record.booking_revision||null,snapshot,hash:await digest(snapshot),added_cents:added,total_cents:total,added_discount_cents:discount};
}
export function rewardExtensionGuard(change,actor){return change?{sql:`EXISTS(SELECT 1 FROM rewards_memberships WHERE id=? AND revision=?) AND ${adminGuard}`,args:[change.member_id,change.member_revision,...actorArgs(actor)]}:{sql:'1',args:[]};}
export function rewardExtensionWrites(db,change,{id,revision,actor,reason,key,requestHash}){
 if(!change)return [];const op=crypto.randomUUID(),at=new Date().toISOString(),snapshot=change.snapshot;
 return [db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason) SELECT ?,?,?,?,'stay_extension',?,?,?,? WHERE EXISTS(SELECT 1 FROM stays WHERE id=? AND cloud_revision=?)`).bind(op,change.member_id,'stay-extension:'+id+':'+key,requestHash,change.member_revision,actor.id,at,reason,id,revision),
 ...(change.booking_id?[db.prepare('UPDATE appointments SET cloud_revision=? WHERE id=? AND stay_id=? AND EXISTS(SELECT 1 FROM rewards_operations WHERE id=?)').bind(revision,change.booking_id,id,op)]:[]),
 db.prepare(`INSERT INTO rewards_service_agreements(id,member_id,booking_id,direct_stay_id,source_revision,snapshot,snapshot_hash,recorded_at,actor_id) SELECT ?,member_id,?,?,?,?,?,recorded_at,actor_id FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),change.booking_id,change.booking_id?null:id,revision,JSON.stringify(snapshot),change.hash,op),
 db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify({prior_agreement_id:snapshot.prior_agreement_id}),JSON.stringify({stay_id:id,total_cents:snapshot.total_cents,additional_cash_cents:change.added_cents}),op)];
}

export function additionalServiceTerms(original,record,stay,price,dogs,quote){
 const delta=quote.quantity100*100-Math.round(stay.charged_nights*10000),lines=structuredClone(original.lines);if(delta<0)fail('service_duration_review_required');let baseExtra=0,discountTotal=0;
 for(const row of quote.rows){const pet=dogs.find(d=>d.id===row.dog_id),old=original.lines.find(l=>l.dog_id===row.dog_id&&l.service==='overnight');if(!old||!pet)fail('service_pets_changed');if(!delta)continue;
  const raw=Number(BigInt(pet.nightly_rate_cents)*BigInt(delta)/10000n),discount=original.vip_discount_applied?roundedDivision(BigInt(raw)*BigInt(original.config.vip_discount_basis_points),10000n):0,cash=raw-discount;
  let entitled=Number(BigInt(old.reference_rate_cents||pet.nightly_rate_cents)*BigInt(delta)/10000n);if(original.tier==='vip')entitled-=roundedDivision(BigInt(entitled)*BigInt(original.config.vip_discount_basis_points),10000n);
  lines.push({...old,key:old.key+':extension:'+record.id,funding:'cash',quantity_units:delta,cash_cents:cash,entitled_cents:Math.max(1,entitled)});baseExtra+=cash;discountTotal+=discount;
 }
 const lateDelta=quote.late_delta_cents,late=lines.find(l=>l.key==='additional:late-pickup');
 if(lateDelta){if(late){late.cash_cents+=lateDelta;late.entitled_cents=late.cash_cents;if(late.cash_cents<0)fail('service_fee_review_required');if(!late.cash_cents)lines.splice(lines.indexOf(late),1);}else if(lateDelta>0)lines.push({key:'additional:late-pickup',service:'extra',funding:'cash',quantity_units:10000,cash_cents:lateDelta,entitled_cents:lateDelta});else fail('service_fee_review_required');}
 const added=baseExtra+lateDelta;integer(added);const total=stay.total_cents+added,snapshot=validateServiceSnapshot({...original,total_cents:total,prior_agreement_id:record.id,lines});
 return {snapshot,added,total,discount:discountTotal};
}
