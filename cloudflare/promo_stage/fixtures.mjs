// Emit synthetic catalog data only for the dedicated staging D1.
import {initialPlan,pricePreview} from '../stay_pass/pricing.mjs';
import {signature} from '../stay_pass/collections.mjs';
console.log(`CREATE TABLE app_users(id INTEGER PRIMARY KEY,is_admin INTEGER,active INTEGER);
CREATE TABLE staff_access_identities(user_id INTEGER,email TEXT);
INSERT INTO app_users VALUES(1,1,1);
INSERT INTO staff_access_identities VALUES(1,'preview@example.invalid');
CREATE TABLE stay_passes(customer_id INTEGER,status TEXT,purchase_at TEXT,expires_at TEXT);
INSERT INTO stay_passes VALUES(1,'active','2026-01-01',strftime('%Y-%m-%dT%H:%M:%fZ','now','+14 days'));
CREATE TABLE stay_pass_plans(id INTEGER PRIMARY KEY,code TEXT);
CREATE TABLE stay_pass_plan_versions(id INTEGER PRIMARY KEY,config TEXT);
CREATE TABLE stay_pass_price_versions(plan_id INTEGER,plan_version_id INTEGER,prices TEXT,effective_at TEXT);
CREATE TABLE rewards_settings_versions(version INTEGER,config TEXT,effective_at TEXT);`);
for(const [id,code,c] of [[1,'LP-SP-15',initialPlan()],[2,signature.code,{...initialPlan(),credit_units:signature.days*4,validity_months:signature.months,discount_bps:signature.discountBps}]]){
 const json=x=>JSON.stringify(x).replaceAll("'","''");
 console.log(`INSERT INTO stay_pass_plans VALUES(${id},'${code}');
 INSERT INTO stay_pass_plan_versions VALUES(${id},'${json(c)}');
 INSERT INTO stay_pass_price_versions VALUES(${id},${id},'${json(pricePreview(c).prices)}','2026-01-01');`);
}
