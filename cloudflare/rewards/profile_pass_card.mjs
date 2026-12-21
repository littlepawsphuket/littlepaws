import {presentationTier} from './presentation_tier.mjs';
import {profileResourceKey} from './profile_auth.mjs';
import {passCardFields,presentPass,summarizePassUsage} from '../stay_pass/read_models.mjs';
import {currentTemplate} from '../stay_pass/template_settings.mjs';
import {imageHtml,imagePageSpecs,imageTemplateVersion} from '../stay_pass/image_layout.mjs';
import {imageAssets} from '../stay_pass/image_assets.mjs';
import {renderPassImage} from '../stay_pass/images.mjs';
import {capturePassHtml} from '../stay_pass/touch_image.mjs';
import {fail} from './rules.mjs';
export async function ownedPassCard(env,session,resource,{lang='th',page=null,capture=false}={}){
 if(!session.settings.cards||!session.settings.passes||!session.settings.pets)fail('hidden');if(!['th','en'].includes(lang)||!/^[A-Za-z0-9_-]{43}$/.test(resource||''))fail('not_found');
 const db=env.DB,at=new Date().toISOString(),ids=(await db.prepare('SELECT id FROM stay_passes WHERE customer_id=? AND status!=? ORDER BY purchase_at DESC LIMIT 100').bind(session.customer_id,'pending_payment').all()).results;let id=null;
 for(const p of ids)if(await profileResourceKey(env,session,'pass',p.id)===resource){id=p.id;break;}if(!id)fail('not_found');
 const [records,ledger,lots,policy,{results:ownership}]=await db.batch([
 db.prepare(`SELECT ${passCardFields} FROM stay_passes p JOIN customers c ON c.id=p.customer_id WHERE p.id=? AND p.customer_id=? AND p.status!='pending_payment'`).bind(at,at,id,session.customer_id),
 db.prepare(`SELECT t.kind,t.delta_units,t.delta_reserved,t.delta_refund_held,original.kind reversed_kind,EXISTS(SELECT 1 FROM stay_pass_operations o WHERE o.id=t.operation_id AND o.kind='checkout_reconciliation' AND o.result IS NOT NULL) checkout_adjustment FROM stay_pass_credit_transactions t JOIN stay_passes p ON p.id=t.pass_id LEFT JOIN stay_pass_credit_transactions original ON original.id=t.reversal_of WHERE t.pass_id=? AND p.customer_id=? ORDER BY t.rowid`).bind(id,session.customer_id),
 db.prepare('SELECT l.* FROM stay_pass_credit_lots l JOIN stay_passes p ON p.id=l.pass_id WHERE p.id=? AND p.customer_id=? ORDER BY l.created_at,l.id').bind(id,session.customer_id),
 db.prepare('SELECT v.version,v.content_th,v.content_en FROM stay_passes p JOIN stay_pass_policy_versions v ON v.id=p.policy_version_id WHERE p.id=? AND p.customer_id=?').bind(id,session.customer_id),
 db.prepare('SELECT pp.dog_id FROM stay_pass_pets pp JOIN dogs d ON d.id=pp.dog_id WHERE pp.pass_id=? AND d.customer_id!=?').bind(id,session.customer_id)]);
 const row=records.results[0];if(!row||!policy.results[0])fail('not_found');const pass=presentPass(row,at),totals=summarizePassUsage(ledger.results,lots.results),p=policy.results[0];
 if(ownership.length)fail('wrong_family');
 for(const [key,field] of [['delta_units','remaining_units'],['delta_reserved','reserved_units'],['delta_refund_held','refund_held_units']])if(ledger.results.reduce((n,t)=>n+t[key],0)!==pass[field])fail('ledger_mismatch');
 if(!p.content_th||!p.content_en||p.version!==pass.snapshot.policy_version)fail('image_policy_missing');
 const [template,tier]=await Promise.all([currentTemplate(db),presentationTier(db,session.customer_id,at)]);template.config={...template.config,show_pet_photos:false};
 const snapshot={version:1,presentation_tier:tier,template_version:imageTemplateVersion,template,kind:'card',language:lang,as_of:at,source_revision:pass.revision,hide_prices:!session.settings.spending,
 pass:{...pass,expires_at_ms:Date.parse(pass.expires_at),pets:pass.pets},purchase:{...pass.snapshot,benefits_th:pass.snapshot.benefits_th||[],benefits_en:pass.snapshot.benefits_en||[]},totals,policy:{version:p.version,th:p.content_th,en:p.content_en},refunded_cents:0,recent:null};
 const specs=imagePageSpecs(snapshot);if(specs.length>16)fail('image_too_many_pages');if(page===null)return {status:'ready',pages:specs.map((_,index)=>({index})),number:pass.pass_number,source_revision:pass.revision};
 if(!Number.isSafeInteger(page)||page<0||page>=specs.length)fail('not_found');const assets=await imageAssets(env),html=imageHtml(snapshot,assets,page),result=capture?{html:capturePassHtml(html)}:await renderPassImage(env,html,'png');
 if(pass.revision!==(await db.prepare('SELECT revision FROM stay_passes WHERE id=? AND customer_id=?').bind(id,session.customer_id).first())?.revision)fail('refresh_required');return capture?result:{bytes:result.bytes,type:result.type};
}
