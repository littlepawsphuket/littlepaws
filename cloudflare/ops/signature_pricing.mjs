// Offline release builder. Never connects to a database. Submit the entire output as one D1 import.
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {initialPolicy} from '../stay_pass/policy_content.mjs';
import {initialPlan,pricePreview,sizes} from '../stay_pass/pricing.mjs';
import {digest} from '../stay_pass/repository.mjs';
import {signature,overnightBaht,monthlyRates} from '../stay_pass/collections.mjs';

const originalHash='d14b896dfadec6581eb8a12f15296973194fcf2e6747ac6385c67704bf1a0d6f';
if(await digest({th:initialPolicy.th,en:initialPolicy.en})!==originalHash) throw Error('Review base policy before generating 1.6');
export const terms={
  th:initialPolicy.th.replace('เวอร์ชัน 1.5','เวอร์ชัน 1.6')
    .replace('Little Paws Stay Pass เริ่มต้นมีสิทธิ์ 15 วัน ใช้ได้ 1 ปีนับจากวันที่ซื้อ','Signature Stay Pass 45 ให้สิทธิ์ 45 วัน อายุ 18 เดือนนับจากวันที่ซื้อ ลด 25% จากราคาฝากค้างคืนปกติ หากเป็นการซื้อ Stay Pass ครั้งแรก รับ Paws VIP 18 เดือน')
    .replace('ย้ายโควตาเดิมได้สูงสุด 3 วัน','ย้ายโควตาจากบัตร Signature นี้ได้สูงสุด 5 วัน')
    .replace('ส่วนเกิน 3 วัน','ส่วนเกิน 5 วัน')
    .replace('ราคา 5,100 บาท ซื้อ 15 วัน เหลือที่คืนได้ 10 วัน เท่ากับ 3,400 บาท','ราคา 13,500 บาท ซื้อ 45 วัน เหลือที่คืนได้ 10 วัน เท่ากับ 3,000 บาท'),
  en:initialPolicy.en.replace('Version 1.5','Version 1.6')
    .replace('The initial Little Paws Stay Pass provides 15 days of credit, valid for one year from purchase.', 'Signature Stay Pass 45 provides 45 days at 25% off the regular overnight rate, valid for 18 months from purchase. If this is your first Stay Pass purchase, you receive 18 months of Paws VIP.')
    .replace('up to three remaining days','up to five remaining days from this Signature pass')
    .replace('above three days','above five days')
    .replace('a 5,100-baht, 15-day pass with ten refundable days has a basic proportional refund of 3,400 baht','a 13,500-baht, 45-day pass with ten refundable days has a basic proportional refund of 3,000 baht')
};
export const policyHash=await digest(terms);
const oldPrices={small:1440000,medium:1680000,large:2280000,xl:3000000};
const oldMonthly={small:7500,medium:9000,large:12000,xl:16000};
const plan={...initialPlan(),name_th:signature.name,name_en:signature.name,credit_units:signature.days*4,
  validity_months:signature.months,discount_bps:signature.discountBps,policy_version:signature.policy,sales_limit:5};
const {prices}=pricePreview(plan,Object.fromEntries(sizes.map(s=>[s,{sale_cents:oldPrices[s]}])));
plan.manual_prices_cents=Object.fromEntries(sizes.map(s=>[s,prices[s].sale_cents]));
const literal=x=>"'"+String(x).replaceAll("'","''")+"'";
const json=x=>literal(JSON.stringify(x));
const check=(column,path,values)=>sizes.map(s=>`json_extract(${column},'$.${path.replace('*',s)}')=${values[s]}`).join(' AND ');
const id=`(SELECT id FROM stay_pass_plans WHERE code=${literal(signature.code)})`;
const rates="(SELECT value FROM system_settings WHERE key='rates')";
const previous=`(SELECT config FROM stay_pass_plan_versions WHERE plan_id=${id} AND version=3)`;
const stamp="(SELECT executed_at FROM lp_price_guard)";
const apply="(SELECT apply_change FROM lp_price_guard)=1";
const completed=`EXISTS(SELECT 1 FROM stay_pass_audit_logs WHERE id='lp-signature-45-release' AND subject_id=${id})`;
const assertSql=condition=>`INSERT INTO lp_price_assert(ok) SELECT CASE WHEN (${condition}) THEN 1 ELSE 0 END`;
export async function statements({actorId,approvedHash}){
 if(!Number.isSafeInteger(actorId)||actorId<1||approvedHash!==policyHash)throw Error('Active approving admin and exact policy hash required');
 const preflight=(await readFile(new URL('./signature_preflight.sql',import.meta.url),'utf8'))
   .replace(/^--[^\n]*\n/gm,'').trim().replace(/;$/,'');
 const schema=(await readFile(new URL('../stay_pass/migrations/029_signature_rollover.sql',import.meta.url),'utf8'))
   .trim().split('\n-- statement\n').map(s=>s.replace(/^--[^\n]*\n/gm,'').replace(/;$/,''));
 const hash=literal(await digest({plan,prices,monthly:monthlyRates(),policyHash,actorId}));
 const reason="'Approved Signature 45 and Monthly Stay 30-day pricing'";
 const configPatch={name_th:plan.name_th,name_en:plan.name_en,credit_units:plan.credit_units,validity_months:plan.validity_months,
   discount_bps:plan.discount_bps,pricing_mode:plan.pricing_mode,manual_prices_cents:plan.manual_prices_cents,policy_version:plan.policy_version};
 return [
  "CREATE TABLE lp_price_assert(ok INTEGER NOT NULL CONSTRAINT signature_release_precondition CHECK (ok=1))",
  "CREATE TABLE lp_price_guard(apply_change INTEGER NOT NULL,executed_at TEXT NOT NULL)",
  `INSERT INTO lp_price_guard SELECT NOT ${completed},strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
  assertSql(`EXISTS(SELECT 1 FROM app_users u JOIN staff_access_identities a ON u.id=a.user_id WHERE u.id=${actorId} AND u.active=1 AND u.is_admin=1)
    AND (SELECT MAX(version) FROM stay_pass_schema_versions) IN(28,29)
    AND (SELECT COUNT(*) FROM sqlite_schema WHERE type='trigger' AND tbl_name='stay_pass_renewals')=3
    AND NOT EXISTS(SELECT 1 FROM sqlite_schema WHERE type='table' AND sql LIKE '%REFERENCES stay_pass_renewals%')`),
  // No historical, pending, cancelled or orphaned Signature sale is safe to reinterpret.
  assertSql(`NOT (${apply}) OR (
    (SELECT revision FROM stay_pass_plans WHERE id=${id})=6
    AND (SELECT max(version) FROM stay_pass_plan_versions WHERE plan_id=${id})=3
    AND EXISTS(SELECT 1 FROM stay_pass_plan_versions v JOIN stay_pass_price_versions p ON p.plan_version_id=v.id
      WHERE v.plan_id=${id} AND p.version=3 AND v.version=3 AND p.effective_at<=${stamp}
      AND json_extract(v.config,'$.credit_units')=240 AND json_extract(v.config,'$.validity_months')=18
      AND json_extract(v.config,'$.policy_version')='1.5' AND json_extract(v.config,'$.sales_limit')=5
      AND ${check('v.config','daily_reference_cents.*',plan.daily_reference_cents)}
      AND ${check('p.prices','*.sale_cents',oldPrices)})
    AND NOT EXISTS(SELECT 1 FROM stay_pass_price_versions WHERE plan_id=${id} AND (version>3 OR effective_at>${stamp}))
    AND NOT EXISTS(SELECT 1 FROM stay_pass_plan_versions WHERE plan_id<>${id} AND json_extract(config,'$.credit_units') IN(180,240))
    AND EXISTS(SELECT 1 FROM stay_pass_policy_versions WHERE version='1.5' AND status='approved' AND content_hash='${originalHash}')
    AND (SELECT plans=1 AND passes+drafts+booking_events+payments+credits+lots+operations+renewals+transfers+cash_review+charge_review=0
         FROM (${preflight}))
    AND ${check(rates,'overnight.*',overnightBaht)} AND ${check(rates,'monthly.*',oldMonthly)}
  )`),
  ...schema,
  `INSERT INTO stay_pass_policy_versions(id,version,content_th,content_en,content_hash,reason,request_key,request_hash,status,created_at,actor_id)
    SELECT 'lp-signature-terms-16','1.6',${literal(terms.th)},${literal(terms.en)},'${policyHash}',${reason},'lp-45-policy',${hash},'draft',${stamp},${actorId} WHERE ${apply}`,
  `INSERT INTO stay_pass_policy_approvals(id,policy_id,content_hash,actor_id,created_at,reason,request_key,request_hash)
    SELECT 'lp-45-approval','lp-signature-terms-16','${policyHash}',${actorId},${stamp},${reason},'lp-45-approval',${hash} WHERE ${apply}`,
  `UPDATE stay_pass_policy_versions SET status='approved',approved_at=${stamp},approved_by=${actorId} WHERE id='lp-signature-terms-16' AND ${apply}`,
  `UPDATE stay_pass_plans SET revision=revision+2,write_token=lower(hex(randomblob(16))) WHERE id=${id} AND revision=6 AND ${apply}`,
  `INSERT INTO stay_pass_plan_versions(id,plan_id,version,plan_revision,config,reason,created_at,actor_id,request_key,request_hash)
    SELECT 'lp-signature-45-v4',${id},4,7,json_patch(${previous},${json(configPatch)}),${reason},${stamp},${actorId},'lp-45-plan',${hash} WHERE ${apply}`,
  `INSERT INTO stay_pass_price_versions(id,plan_id,plan_version_id,version,plan_revision,effective_at,prices,reason,created_at,actor_id,request_key,request_hash)
    SELECT 'lp-signature-45-price-v4',${id},'lp-signature-45-v4',4,8,${stamp},${json(prices)},${reason},${stamp},${actorId},'lp-45-price',${hash} WHERE ${apply}`,
  `INSERT INTO stay_pass_audit_logs(id,subject_type,subject_id,action,actor_id,recorded_at,reason,before_data,after_data)
    SELECT 'lp-signature-45-release','plan',${id},'signature_pricing',${actorId},${stamp},${reason},
    json_object('plan_version',3,'price_version',3,'rates',json(${rates})),
    json_object('plan_version',4,'price_version',4,'policy_hash','${policyHash}','rates',json_set(${rates},'$.monthly',json(${json(monthlyRates())}))) WHERE ${apply}`,
  `UPDATE system_settings SET value=json_set(value,'$.monthly',json(${json(monthlyRates())})) WHERE key='rates' AND ${apply}`,
  assertSql(`${completed} AND EXISTS(SELECT 1 FROM stay_pass_price_versions p JOIN stay_pass_plan_versions v ON v.id=p.plan_version_id
   JOIN stay_pass_policy_versions po ON po.version=json_extract(v.config,'$.policy_version')
   WHERE p.id='lp-signature-45-price-v4' AND v.plan_id=${id} AND json_extract(v.config,'$.credit_units')=180
   AND po.status='approved' AND po.content_hash='${policyHash}' AND ${check('p.prices','*.sale_cents',plan.manual_prices_cents)})
   AND (NOT (${apply}) OR ${check(rates,'monthly.*',monthlyRates())})`),
  'DROP TABLE lp_price_guard','DROP TABLE lp_price_assert'
 ];
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const [, ,actor,hash]=process.argv;
 if(!actor)console.log(JSON.stringify({policyHash,terms,plan,prices,monthly:monthlyRates()},null,2));
 else console.log((await statements({actorId:Number(actor),approvedHash:hash})).join(';\n')+';');
}
