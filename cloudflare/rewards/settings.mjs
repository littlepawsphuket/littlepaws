import {initialRewards,integer,instant,stampExpiry,fail} from './rules.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
async function admin(db,actor){if(!Number.isSafeInteger(actor?.id)||!await db.prepare(`SELECT 1 WHERE ${adminGuard}`).bind(...actorArgs(actor)).first())fail('forbidden');}
export function validateRewardsConfig(value){
 if(!value||typeof value!=='object'||Array.isArray(value))fail('invalid_settings');const c=structuredClone(value);
 for(const k of ['qualification_cents','renewal_cents'])integer(c[k],10000,1000000000);
 integer(c.vip_discount_basis_points,0,5000);if(c.daycare_discount_enabled!==false)fail('daycare_policy_not_approved');
 if(c.include_late_pickup_spending!==undefined&&typeof c.include_late_pickup_spending!=='boolean')fail('invalid_settings');
 if(c.monthly_earning!==undefined&&typeof c.monthly_earning!=='boolean')fail('invalid_settings');
 if(c.monthly_earning){if(!c.monthly_stamp_units||!['large,medium,small','large,medium,small,xl'].includes(Object.keys(c.monthly_stamp_units).sort().join(',')))fail('invalid_settings');for(const v of Object.values(c.monthly_stamp_units))integer(v,1,100000000);}
 for(const k of ['base_stamp_units','redemption_units']){if(!c[k]||!['large,medium,small','large,medium,small,xl'].includes(Object.keys(c[k]).sort().join(',')))fail('invalid_settings');for(const v of Object.values(c[k]))integer(v,1,100000000);}
 for(const k of ['vip_multiplier','daycare_multiplier']){integer(c[k]?.numerator,1,100);integer(c[k]?.denominator,1,100);}
 c.birthday_claim_days??=30;integer(c.birthday_claim_days,1,366);c.vip_validity_years??=1;c.stamp_validity_years??=1;integer(c.vip_validity_years,1,5);integer(c.stamp_validity_years,1,5);integer(c.priority_days,0,60);
 integer(c.birthday_budget_min_cents,0,100000);integer(c.birthday_budget_max_cents,c.birthday_budget_min_cents,100000);return c;
}
export async function rewardsConfig(db,at=new Date().toISOString()){
 instant(at);let row;try{row=await db.prepare('SELECT version,config FROM rewards_settings_versions WHERE effective_at<=? ORDER BY effective_at DESC,version DESC LIMIT 1').bind(at).first();}catch(e){if(!/no such table.*rewards_settings_versions/i.test(e.message))throw e;}
 const config=row?validateRewardsConfig(JSON.parse(row.config)):validateRewardsConfig(initialRewards);
 // Owner-approved XL policy starts at this release; existing three-size agreements stay intact.
 if(at>='2026-12-11T12:54:24.645Z'){config.base_stamp_units.xl??=20000;config.redemption_units.xl??=300000;if(config.monthly_earning)config.monthly_stamp_units.xl??=300000;}
 return config;
}
export function rewardsExpiry(at,config,kind='stamp'){let expiry;for(let y=0;y<(kind==='vip'?config.vip_validity_years||1:config.stamp_validity_years||1);y++){expiry=stampExpiry(at);at=expiry.expires_exclusive;}return expiry;}
export async function settingsView(db,actor){await admin(db,actor);const history=(await db.prepare('SELECT version,effective_at,config,reason,recorded_at,actor_id FROM rewards_settings_versions ORDER BY version DESC LIMIT 50').all()).results;return {status:'ready',current:await rewardsConfig(db),latest_version:history[0]?.version||0,history:history.map(r=>({...r,config:JSON.parse(r.config)}))};}
export async function quoteSettings(db,input,actor,now=new Date()){
 await admin(db,actor);integer(input.expected_version);const effective=instant(input.effective_at);if(effective<now.toISOString())fail('effective_date_in_past');const state=await db.prepare('SELECT COALESCE(MAX(version),0) version,MAX(effective_at) last_at FROM rewards_settings_versions').first();if(state.version!==input.expected_version)fail('settings_changed');if(state.last_at&&effective<=state.last_at)fail('settings_effective_overlap');
 const config=validateRewardsConfig(input.config),old=await rewardsConfig(db,effective);for(const size of ['small','medium','large','xl'])if(old.redemption_units[size]!==undefined&&config.redemption_units[size]>old.redemption_units[size])fail('redemption_policy_review_required');
 const next={...config,version:'settings-'+(state.version+1),policy_revision:'settings-'+(state.version+1)};const q={expected_version:state.version,effective_at:effective,before:old,config:next};return {status:'ready',...q,quote_hash:await digest(q)};
}
export async function saveSettings(db,input,actor,now=new Date()){
 if(input.confirmed!==true||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>800||!/^[a-f0-9]{64}$/.test(input.quote_hash||''))fail('invalid_settings');
 const q=await quoteSettings(db,input,actor,now);if(q.quote_hash!==input.quote_hash)fail('settings_changed');const id=crypto.randomUUID(),at=now.toISOString();
 const results=await db.batch([db.prepare(`INSERT INTO rewards_settings_versions(id,version,effective_at,config,reason,recorded_at,actor_id) SELECT ?,?,?,?,?,?,? WHERE (SELECT COALESCE(MAX(version),0) FROM rewards_settings_versions)=? AND ${adminGuard}`).bind(id,q.expected_version+1,q.effective_at,JSON.stringify(q.config),input.reason.trim(),at,actor.id,q.expected_version,...actorArgs(actor)),
 db.prepare(`INSERT INTO rewards_audit_logs(id,action,reason,actor_id,recorded_at,before_data,after_data) SELECT ?,'settings_version',reason,actor_id,recorded_at,?,config FROM rewards_settings_versions WHERE id=?`).bind(crypto.randomUUID(),JSON.stringify(q.before),id)]);
 return {status:results[0].meta.changes?'saved':'conflict',version:q.expected_version+1};
}
