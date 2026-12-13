import {rewardsConfig} from './settings.mjs';
import {membershipView} from './membership.mjs';
import {digest} from '../stay_pass/repository.mjs';
import {bookingRates,bookingValues} from '../booking_writes.mjs';
import {initialRewards,integer,effectiveTier,roundedDivision,fail} from './rules.mjs';

export const isLatePickupLine=line=>line.service==='extra'&&(['additional:late-pickup','late_fee'].includes(line.key)||line.qualifying_service==='late_pickup');
export const qualifyingCashLine=(line,config)=>line.funding==='cash'&&(line.service!=='extra'||line.qualifying_service==='booking_extra'||config.include_late_pickup_spending===true&&isLatePickupLine(line));

// Cumulative allocation conserves every satang, even across many partial receipts.
export function allocateCash(lines,receivedCents,previous=lines.map(()=>0)){
 integer(receivedCents);if(previous.length!==lines.length)fail('invalid_allocation');
 const remaining=lines.map((line,i)=>integer(line.cash_cents)-integer(previous[i],0,line.cash_cents)),total=remaining.reduce((n,x)=>n+x,0),already=previous.reduce((n,x)=>n+x,0),payment=receivedCents-already;
 integer(total);integer(payment);if(payment>total)fail('payment_allocation_review_required');if(!total)return [...previous];
 const rows=remaining.map((amount,i)=>{const n=BigInt(payment)*BigInt(amount),d=BigInt(total);return {i,amount:Number(n/d),remainder:n%d};});
 let extra=payment-rows.reduce((n,r)=>n+r.amount,0);for(const row of [...rows].sort((a,b)=>a.remainder>b.remainder?-1:a.remainder<b.remainder?1:a.i-b.i)){if(!extra)break;if(row.amount<remaining[row.i]){row.amount++;extra--;}}
 if(extra)fail('invalid_allocation');return rows.map(row=>previous[row.i]+row.amount);
}
export function validateServiceSnapshot(snapshot){
 if(!snapshot||snapshot.version!==1||!['member','vip'].includes(snapshot.tier)||!Array.isArray(snapshot.lines)||!snapshot.lines.length||snapshot.lines.length>90)fail('invalid_service_snapshot');
 integer(snapshot.total_cents);const keys=new Set();let total=0;
 for(const line of snapshot.lines){if(typeof line.key!=='string'||!line.key||keys.has(line.key)||!['overnight','daycare','monthly','extra'].includes(line.service)||!['cash','stay_pass','free'].includes(line.funding))fail('invalid_service_snapshot');keys.add(line.key);integer(line.cash_cents);integer(line.quantity_units,1);integer(line.entitled_cents,1);
  if(line.service!=='extra'){integer(line.dog_id,1);if(!['small','medium','large','xl'].includes(line.size))fail('invalid_service_snapshot');}
  if(line.funding!=='cash'&&line.cash_cents!==0)fail('invalid_service_snapshot');total+=line.cash_cents;
 }
 if(total!==snapshot.total_cents)fail('invalid_service_snapshot');return snapshot;
}

// Called before the existing booking writer. It does not alter the agreed price.
// Unsupported discounts/mixed payment sources require reviewed line attribution.
export async function prepareServiceTerms(db,form,data,actor,{bookingId=null,now=new Date()}={}){
 let member=await db.prepare('SELECT * FROM rewards_memberships WHERE customer_id=?').bind(form.customerId).first();if(!member)return null;member=await membershipView(db,member,now.toISOString());
 if(!['overnight','daycare','monthly'].includes(form.service)||data.quotePending||form.quantity100<=0)return null;
 const old=bookingId===null?null:await db.prepare(`SELECT r.snapshot FROM rewards_service_agreements r JOIN appointments a ON a.id=r.booking_id AND (a.cloud_revision=r.source_revision OR (a.cloud_revision IS NULL AND json_extract(r.snapshot,'$.legacy_null_revision')=1)) WHERE a.id=? ORDER BY r.recorded_at DESC,r.id DESC LIMIT 1`).bind(bookingId).first();
 const original=old?JSON.parse(old.snapshot):null,config=original?.config||await rewardsConfig(db,now.toISOString()),tier=original?.tier||effectiveTier(member,now.toISOString());
 if(form.service==='monthly'&&(config.monthly_earning!==true||form.quantity100%100!==0))return {review:'monthly_cycle_review_required'};
 const rates=await bookingRates(db);
 const dogs=(await db.prepare('SELECT id,size FROM dogs WHERE customer_id=? AND id IN(SELECT value FROM json_each(?))').bind(form.customerId,JSON.stringify(data.dogIds)).all()).results;
 if(dogs.length!==data.dogIds.length)fail('invalid_service_snapshot');
 const discount=data.fields[6]+data.fields[7],fee=data.pricing?.fee_cents||0;
 const normalVip=tier==='vip'&&form.service==='overnight'&&(form.rewardsApplyVip===true||original?.vip_discount_applied===true)&&data.fields[6]===roundedDivision(BigInt(data.subtotal-fee)*BigInt(config.vip_discount_basis_points),10000n);
 if(discount&&dogs.length>1&&!normalVip) return {review:'multi_pet_discount_allocation'};
 if(data.pricing?.stay_pass)return {review:'mixed_pass_service_allocation'};
 const lines=form.dogs.map(d=>{
  const dog=dogs.find(p=>p.id===d.id),saved=original?.lines.find(l=>l.dog_id===d.id&&l.service===form.service);
  const base=Number(BigInt(integer(d.rate))*BigInt(form.quantity100)/100n),oldRate=saved?.reference_rate_cents;
  // If no configured reference exists, the agreed rate is the only evidenced rate.
  // Keep that explicit in the snapshot instead of inferring S/M/L price examples.
  const reference=oldRate??(Number.isFinite(rates?.[form.service]?.[dog.size])?Math.round(rates[form.service][dog.size]*100):d.rate);
  integer(reference,1);let entitled=Number(BigInt(reference)*BigInt(form.quantity100)/100n);
  if(tier==='vip'&&form.service==='overnight')entitled-=roundedDivision(BigInt(entitled)*BigInt(config.vip_discount_basis_points),10000n);
  return {key:`${d.id}:${form.service}`,dog_id:d.id,size:saved?.size||dog.size,service:form.service,funding:'cash',quantity_units:form.quantity100*100,
   reference_rate_cents:reference,entitled_cents:Math.max(1,entitled),cash_cents:base-(dogs.length===1?discount:0)};
 });
 if(normalVip&&dogs.length>1){const net=allocateCash(lines,data.netCents-fee);for(let i=0;i<lines.length;i++){lines[i].cash_cents=net[i];lines[i].entitled_cents=Math.max(1,net[i]);}}
 if(fee)lines.push({key:'additional:late-pickup',service:'extra',funding:'cash',quantity_units:10000,entitled_cents:fee,cash_cents:fee});
 const snapshot=validateServiceSnapshot({version:1,tier,member_id:member.id,member_revision:member.revision,config,
  confirmed_at:original?.confirmed_at||now.toISOString(),vip_discount_applied:normalVip,total_cents:data.netCents,lines});
 return {member_id:member.id,snapshot,hash:await digest(snapshot)};
}

export function serviceTermsStatements(db,terms,{revision,marker=null,now=new Date(),actor}){
 if(!terms?.snapshot)return [];const id=crypto.randomUUID(),at=now.toISOString(),selector=marker?'SELECT id FROM stays WHERE create_key=?':'SELECT id FROM appointments WHERE cloud_revision=?',source=marker?'direct_stay_id':'booking_id',token=marker||revision;
 return [db.prepare(`INSERT INTO rewards_service_agreements(id,member_id,${source},source_revision,snapshot,snapshot_hash,recorded_at,actor_id)
  SELECT ?,?,id,?,?,?,?,? FROM (${selector})`).bind(id,terms.member_id,revision||marker,JSON.stringify(terms.snapshot),terms.hash,at,actor.id,token)];
}

// Read-only quote; canonical rates come from the existing price master. The
// resulting hash binds the reviewed total and tier, never an editable client label.
export async function quoteVipBooking(db,form,now=new Date()){
 const config=await rewardsConfig(db,now.toISOString()),initial=bookingValues(form);if(!initial||initial.quotePending)return {status:'not_applicable'};
 let member=await db.prepare('SELECT * FROM rewards_memberships WHERE customer_id=?').bind(form.customerId).first();if(!member)return {status:'not_applicable'};member=await membershipView(db,member,now.toISOString());
 const tier=effectiveTier(member,now.toISOString()),rates=await bookingRates(db),dogs=(await db.prepare('SELECT id,size FROM dogs WHERE customer_id=? AND id IN(SELECT value FROM json_each(?))').bind(form.customerId,JSON.stringify(initial.dogIds)).all()).results;
 const canonical=dogs.length===form.dogs.length&&form.dogs.every(d=>d.rate===Math.round((rates[form.service]?.[dogs.find(p=>p.id===d.id)?.size]??-1)*100));
 if(tier!=='vip'||form.service!=='overnight'||!canonical||(form.discountCents!==0&&form.rewardsApplyVip!==true))return {status:'not_applicable'};
 const base=initial.subtotal-(initial.pricing?.fee_cents||0),discount=roundedDivision(BigInt(base)*BigInt(config.vip_discount_basis_points),10000n);
 const next={...form,discountCents:discount,rewardsApplyVip:true},priced=bookingValues(next);if(!priced)return {status:'not_applicable'};
 const binding={config,member_id:member.id,tier,vip_expires_at:member.vip_expires_at,customer_id:form.customerId,service:form.service,checkin:form.checkin,checkout:form.checkout,
  checkinTime:form.checkinTime||null,checkoutTime:form.checkoutTime||null,quantity100:form.quantity100,dogs:form.dogs,discount_cents:discount,total_cents:priced.netCents};
 return {status:'ready',discount_cents:discount,total_cents:priced.netCents,quote_hash:await digest(binding),form:next};
}
export async function confirmVipQuote(db,form){
 if(form.rewardsApplyVip!==true)return form;
 const quote=await quoteVipBooking(db,form);if(quote.status!=='ready'||quote.quote_hash!==form.rewardsQuoteHash||quote.discount_cents!==form.discountCents)fail('rewards_quote_changed');return quote.form;
}
