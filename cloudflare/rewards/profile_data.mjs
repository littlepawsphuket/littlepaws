import {familyPath} from '../family_timeline.mjs';
import {passPointsMultiplier} from './pass_points_policy.mjs';
import {rewardsConfig} from './settings.mjs';
import {membershipView,spendingProgress} from './membership.mjs';
import {walletBalance} from './repository.mjs';
import {redemptionChoices,initialRewards,fail} from './rules.mjs';
import {profileResourceKey} from './profile_auth.mjs';

const parsed=value=>{try{return JSON.parse(value)||{};}catch{return {};}};
const allowedText=value=>typeof value==='string'?value:null;
const settingsSection={membership:'membership',pets:'pets',wallet:'wallet',wallet_history:'wallet',passes:'passes',bookings:'bookings',current:'current',history:'history',memories:'memories',birthday:'birthday',cards:'cards'};
const hasTable=async(db,name)=>!!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind(name).first();

// This function is server-only and accepts an already authenticated family
// context. Routes never obtain a Customer ID from request parameters or JSON.
export async function familyProfileSection(env,session,section,{offset=0,now=new Date(),shared={}}={}){
 const permission=settingsSection[section];if(!permission||session.settings[permission]!==true)return {status:'hidden'};
 if(!Number.isSafeInteger(offset)||offset<0||offset>10000)fail('invalid_offset');
 const db=env.DB,owner=session.customer_id,at=now.toISOString();
 // Only share reads across sections of one authenticated request.
 if(shared.member && shared.member.customer_id!==owner)fail('membership_unavailable');
 const configRead=()=>shared.config??=rewardsConfig(db,at);
 const viewRead=member=>shared.view??=membershipView(db,member,at);
 if(section==='membership'){
  const raw=shared.member??await db.prepare('SELECT m.*,c.name FROM rewards_memberships m JOIN customers c ON c.id=m.customer_id WHERE m.customer_id=? AND c.archived=0').bind(owner).first();if(!raw)fail('membership_unavailable');
  const [config,view,passUsage]=await Promise.all([
   configRead(),viewRead(raw),
   hasTable(db,'rewards_pass_stamp_policies').then(async exists=>exists && !!await db.prepare('SELECT 1 FROM rewards_pass_stamp_policies WHERE effective_at<=? LIMIT 1').bind(at).first())
  ]);
  const progress=await spendingProgress(db,view,at,config);
  const data={status:'ready',name:raw.name,member_number:raw.member_number,tier:view.tier,joined_at:raw.joined_at,
   vip_starts_at:view.tier==='vip'?view.vip_starts_at:null,vip_expires_at:view.tier==='vip'?view.vip_expires_at:null,progress_basis_points:progress.progress_basis_points,
   benefits:{stay_pass_multiplier:String(passPointsMultiplier(config,view.tier,at)),monthly_earning:config.monthly_earning===true,monthly_stamp_units:config.monthly_earning?config.monthly_stamp_units:null,include_late_pickup_spending:config.include_late_pickup_spending===true,stamp_multiplier:view.tier==='vip'?String(config.vip_multiplier.numerator/config.vip_multiplier.denominator):'1',boarding_discount_basis_points:view.tier==='vip'?config.vip_discount_basis_points:0,daycare_discount:false,pass_usage_stamps:passUsage,birthday_claim_days:config.birthday_claim_days??30}};
  if(session.settings.spending===true)data.spending={qualifying_cents:progress.spending_cents,target_cents:progress.threshold_cents,remaining_cents:progress.remaining_cents};
  return data;
 }
 if(section==='pets'){
  const rows=(await db.prepare('SELECT d.id,d.name,d.size,d.profile,p.object_key FROM dogs d LEFT JOIN dog_photos p ON p.dog_id=d.id WHERE d.customer_id=? AND d.archived=0 ORDER BY d.name,d.id').bind(owner).all()).results;
  return {status:'ready',pets:await Promise.all(rows.map(async d=>{const p=parsed(d.profile),key=await profileResourceKey(env,session,'pet',d.id),pet={name:d.name,size:d.size,resource:key,has_photo:!!d.object_key,
   breed:allowedText(p.breed),gender:['male','female'].includes(p.gender)?p.gender:null,birth_date:allowedText(p.birth_date),birth_estimated:p.birth_estimated===true,weight:allowedText(p.weight),neutered:['yes','no'].includes(p.neutered)?p.neutered:null};
   if(session.settings.health===true)pet.health=Object.fromEntries(['vaccinated','rabies','flea_tick'].map(k=>[k,['yes','no'].includes(p[k])?p[k]:null]));
   // medical_history/required_care/medications and dog.note are not a public
   // health-reminder source and are deliberately never serialized.
   return pet;}))};
 }
 const member=shared.member??await db.prepare('SELECT * FROM rewards_memberships WHERE customer_id=?').bind(owner).first();if(!member)fail('membership_unavailable');
 if(section==='wallet'){
  const [config,view,balance]=await Promise.all([configRead(),viewRead(member),walletBalance(db,member.id,at)]);
  return {status:'ready',balance_units:balance.balance_units,expiring_units:balance.earliest_expiry_units,expires_at:balance.earliest_expiry,
   multiplier:view.tier==='vip'?String(config.vip_multiplier.numerator/config.vip_multiplier.denominator):'1',stay_pass_multiplier:String(passPointsMultiplier(config,view.tier,at)),choices:redemptionChoices(balance.balance_units,config),earning_rates:config.base_stamp_units,daycare_multiplier:String(config.daycare_multiplier.numerator/config.daycare_multiplier.denominator)};
 }
 if(section==='wallet_history'){
  const rows=(await db.prepare(`SELECT t.kind,t.delta_units,o.recorded_at,b.earned_at,b.expires_at FROM rewards_stamp_transactions t JOIN rewards_operations o ON o.id=t.operation_id JOIN rewards_stamp_batches b ON b.id=t.batch_id
   WHERE o.member_id=? ORDER BY o.recorded_at DESC,t.rowid DESC LIMIT 21 OFFSET ?`).bind(member.id,offset).all()).results;
  return {status:'ready',entries:rows.slice(0,20),next_offset:rows.length>20?offset+20:null};
 }
 if(section==='passes'){
  if(!await hasTable(db,'stay_passes'))return {status:'unavailable'};
  const {balancesForPasses}=await import('../stay_pass/credits.mjs'),{summarizePassUsage}=await import('../stay_pass/read_models.mjs');
  const passes=(await db.prepare("SELECT id,pass_number,size,snapshot,policy_version_id,purchase_at,expires_at,status,revision FROM stay_passes WHERE customer_id=? AND status!='pending_payment' ORDER BY purchase_at DESC LIMIT 20").bind(owner).all()).results;
  if(!passes.length)return {status:'ready',passes:[]};
  const ids=passes.map(p=>p.id),keys=JSON.stringify(ids);
  const [byPass,policies,entries]=await Promise.all([
   balancesForPasses(db,ids),
   db.prepare('SELECT id,version,content_th,content_en FROM stay_pass_policy_versions WHERE id IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(passes.map(p=>p.policy_version_id))).all(),
   db.prepare(`SELECT t.pass_id,t.kind,t.delta_units,t.recorded_at,original.kind reversed_kind,
    EXISTS(SELECT 1 FROM stay_pass_operations o WHERE o.id=t.operation_id AND o.kind='checkout_reconciliation' AND o.result IS NOT NULL) checkout_adjustment
    FROM stay_pass_credit_transactions t LEFT JOIN stay_pass_credit_transactions original ON original.id=t.reversal_of
    WHERE t.pass_id IN (SELECT value FROM json_each(?)) ORDER BY t.recorded_at,t.rowid`).bind(keys).all()
  ]);
  // Check ownership and revisions again after all ledger reads.
  const revisions=await db.prepare('SELECT id,revision FROM stay_passes WHERE customer_id=? AND id IN (SELECT value FROM json_each(?))').bind(owner,keys).all();
  const historyById=new Map(ids.map(id=>[id,[]]));
  for(const {pass_id,...entry} of entries.results)historyById.get(pass_id).push(entry);
  return {status:'ready',passes:await Promise.all(passes.map(async p=>{
   if(!revisions.results.some(r=>r.id===p.id&&r.revision===p.revision))fail('refresh_required');
   const snapshot=parsed(p.snapshot),policy=policies.results.find(r=>r.id===p.policy_version_id);
   const balance=byPass.get(p.id),history=historyById.get(p.id),
    totals=summarizePassUsage(history,balance.lots),valid=p.expires_at>at&&['active','fully_used','refund_pending'].includes(p.status);
   return {number:p.pass_number,resource:await profileResourceKey(env,session,'pass',p.id),name:allowedText(snapshot.package_name_th),name_en:allowedText(snapshot.package_name_en),size:p.size,purchased_at:p.purchase_at,expires_at:p.expires_at,
    terms:policy?{version:policy.version,th:policy.content_th,en:policy.content_en}:null,
    status:['active','fully_used'].includes(p.status)&&p.expires_at<=at?'expired':p.status,purchased_units:totals.purchased_units,carried_units:totals.carry_units,used_units:totals.used_units,
    remaining_units:valid?balance.remaining_units:0,reserved_units:balance.reserved_units,available_units:valid?balance.available_units:0,
    history:history.slice(-20).reverse().map(h=>({kind:h.kind,delta_units:h.delta_units,recorded_at:h.recorded_at}))};
  }))};
 }
 if(section==='bookings'){
  const [{results:rows},pending]=await Promise.all([
   db.prepare(`SELECT a.booking_number reference,a.checkin,a.checkout,a.service_type service,a.status,a.stay_id,
   (SELECT group_concat(d.name,' · ') FROM appointment_dogs ad JOIN dogs d ON d.id=ad.dog_id WHERE ad.appointment_id=a.id AND d.customer_id=a.customer_id) pets,
   CASE WHEN json_valid(b.details) THEN json_extract(b.details,'$.checkin_time') END checkin_time,
   CASE WHEN json_valid(b.details) THEN json_extract(b.details,'$.checkout_time') END checkout_time
   FROM appointments a LEFT JOIN boarding_charges b ON b.appointment_id=a.id WHERE a.customer_id=? AND a.status='pending' AND a.stay_id IS NULL ORDER BY a.checkin,a.id LIMIT 20`).bind(owner).all(),
   env.CUSTOMER_PASSWORD_LOGIN==='1'?db.prepare(`SELECT reference,status,form FROM customer_booking_requests WHERE customer_id=? AND booking_id IS NULL AND status='awaiting_confirmation' ORDER BY created_at DESC LIMIT 20`).bind(owner).all():{results:[]}
  ]);
  const requests=pending.results.map(r=>{const f=parsed(r.form);return {reference:r.reference,status:r.status,checkin:f.checkin,checkout:f.checkout,checkin_time:f.checkinTime,checkout_time:f.checkoutTime,service:f.service,pets:null};});
  return {status:'ready',bookings:[...requests,...rows.map(({stay_id,...safe})=>({...safe,status:'confirmed'}))]};
 }
 if(section==='current'||section==='history'){
  const current=section==='current',rows=(await db.prepare(`SELECT s.id,s.stay_number reference,s.checkin,s.checkout,s.charged_nights quantity,s.status,s.actual_checkin_at,s.actual_checkout_at,
   CASE WHEN json_valid(s.intake) THEN COALESCE(json_extract(s.intake,'$.service_type'),'overnight') ELSE 'overnight' END service,
   (SELECT group_concat(d.name,' · ') FROM stay_dogs sd JOIN dogs d ON d.id=sd.dog_id WHERE sd.stay_id=s.id AND d.customer_id=s.customer_id) pets,
   (SELECT COUNT(*) FROM stay_dogs sd WHERE sd.stay_id=s.id) pet_count
   FROM stays s WHERE s.customer_id=? AND s.cancelled_at IS NULL AND s.status=? ORDER BY s.checkin DESC,s.id DESC LIMIT 21 OFFSET ?`).bind(owner,current?'checked_in':'completed',offset).all()).results;
  const {shareActive}=await import('../timeline.mjs');
  const page=rows.slice(0,20),ids=JSON.stringify(page.map(row=>row.id));
  const showLinks=current||session.settings.historical_timelines;
  const [earnings,links]=await Promise.all([
   page.length ? hasTable(db,'rewards_stay_earning_commits').then(exists=>exists
    ? db.prepare('SELECT stay_id,awarded_units,snapshot FROM rewards_stay_earning_commits WHERE stay_id IN (SELECT value FROM json_each(?))').bind(ids).all()
    : {results:[]}) : {results:[]},
   page.length && showLinks ? db.prepare(`SELECT l.stay_id,l.dog_id,l.token,d.name,(SELECT COUNT(*) FROM stay_dogs x JOIN dogs y ON y.id=x.dog_id WHERE x.stay_id=l.stay_id AND y.customer_id=s.customer_id AND y.archived=0) pet_total FROM care_share_links l JOIN stays s ON s.id=l.stay_id
    JOIN stay_dogs sd ON sd.stay_id=s.id AND sd.dog_id=l.dog_id JOIN dogs d ON d.id=l.dog_id
    LEFT JOIN system_settings cfg ON cfg.key='care_link_hours'
    WHERE s.id IN (SELECT value FROM json_each(?)) AND s.customer_id=? AND d.customer_id=? AND d.archived=0 AND ${shareActive}`).bind(ids,owner,owner).all() : {results:[]}
  ]);
  const entries=[];for(const {id,...item} of page){
   const earned=earnings.results.find(r=>r.stay_id===id);
   if(earned){item.stamp_units=earned.awarded_units;const lines=parsed(earned.snapshot).lines||[];item.used_pass=lines.some(l=>l.funding==='stay_pass');item.used_free_night=lines.some(l=>l.funding==='free');}
   if(showLinks){
    const pets=links.results.filter(l=>l.stay_id===id).sort((a,b)=>a.dog_id-b.dog_id);
    const path=pets.length===pets[0]?.pet_total && await familyPath(pets);
    item.timelines=path?[{pet:pets.map(p=>p.name).join(' & '),path}]:pets.map(l=>({pet:l.name,path:'/updates/'+l.token}));
   }
   entries.push(item);
  }
  return {status:'ready',stays:entries,next_offset:rows.length>20?offset+20:null};
 }
 if(section==='memories'){
  const row=await db.prepare(`SELECT COUNT(*) completed_stays,MIN(checkin) first_stay,MAX(checkout) latest_stay,
   COALESCE(SUM(CASE WHEN json_valid(intake) AND json_extract(intake,'$.service_type')='daycare' THEN 0 ELSE (CASE WHEN json_valid(intake) AND json_extract(intake,'$.service_type')='monthly' THEN MAX(0,CAST(julianday(substr(actual_checkout_at,1,10))-julianday(COALESCE(substr(actual_checkin_at,1,10),checkin)) AS INTEGER)) ELSE charged_nights END)*(SELECT COUNT(*) FROM stay_dogs d WHERE d.stay_id=s.id) END),0) boarding_pet_nights,
   COALESCE(SUM(CASE WHEN json_valid(intake) AND json_extract(intake,'$.service_type')='daycare' THEN charged_nights*(SELECT COUNT(*) FROM stay_dogs d WHERE d.stay_id=s.id) ELSE 0 END),0) daycare_pet_days
   FROM stays s WHERE customer_id=? AND status='completed' AND cancelled_at IS NULL AND actual_checkout_at IS NOT NULL`).bind(owner).first();return {status:'ready',...row};
 }
 if(section==='birthday'){const pets=(await db.prepare('SELECT name,profile FROM dogs WHERE customer_id=? AND archived=0 ORDER BY name').bind(owner).all()).results;return {status:'ready',pets:pets.map(p=>({name:p.name,birth_date:allowedText(parsed(p.profile).birth_date)})).filter(p=>/^\d{4}-\d\d-\d\d$/.test(p.birth_date||'')),gifts_available:await hasTable(db,'rewards_birthday_gifts'),gifts:await hasTable(db,'rewards_birthday_gifts')?(await db.prepare("SELECT d.name pet,g.birthday_on,g.claim_exclusive,g.status,g.description,g.delivered_at FROM rewards_birthday_gifts g JOIN dogs d ON d.id=g.dog_id WHERE g.member_id=? AND d.customer_id=? ORDER BY g.birthday_on DESC LIMIT 30").bind(member.id,owner).all()).results.map(g=>({...g,status:g.claim_exclusive<=at&&['pending','prepared'].includes(g.status)?'expired':g.status})):[]};} // Only public gift fields; no cost or internal notes.
 if(section==='cards')return {status:'ready',membership:session.settings.membership===true,stamps:session.settings.membership===true&&session.settings.wallet===true,stay_pass:session.settings.passes===true&&session.settings.pets===true};
 return {status:'unavailable'};
}

export async function familyProfileOverview(env,session,options={}){
 const result={status:'ready',sections:[]};for(const section of Object.keys(settingsSection).filter(k=>k!=='wallet_history')){
  if(session.settings[settingsSection[section]])result.sections.push(section);
 }
 try{result.membership=await familyProfileSection(env,session,'membership',options);}catch{result.membership={status:'unavailable'};}
 return result;
}
