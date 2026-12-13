// Read-only export: authoritative snapshots and original assets, no browser-rendering quota or financial writes.
import {prepareImage} from './images.mjs';
import {imageHtml,imagePageSpecs} from './image_layout.mjs';
import {imageAssets} from './image_assets.mjs';
import {adminGuard,actorArgs} from './repository.mjs';
import {presentationTier} from '../rewards/presentation_tier.mjs';
import {fail} from './rules.mjs';
export async function localPassDocument(env,input,actor,now=new Date()){
 if(!input||Object.keys(input).some(k=>!['passId','kind','language','page','quoteHash'].includes(k)))fail('invalid_image_request');
 if(input.kind!=='receipt'){
  const q=await prepareImage(env.DB,{passId:input.passId,kind:input.kind,language:input.language},actor,now),page=input.page??0;if(input.quoteHash&&q.quote_hash!==input.quoteHash)fail('image_confirmation_required');
  if(!Number.isSafeInteger(page)||!q.pages[page])fail('image_page_not_found');
  const assets=await imageAssets(env,q.snapshot);return {status:'ready',kind:input.kind,language:input.language,snapshot:q.snapshot,page:imagePageSpecs(q.snapshot)[page],pageIndex:page,pageCount:q.pages.length,html:imageHtml(q.snapshot,assets,page),assets};
 }
 if(typeof input.passId!=='string'||!input.passId||input.passId.length>100||!['th','en','bi'].includes(input.language)||!Number.isSafeInteger(actor?.id)||typeof actor.email!=='string')fail('invalid_image_request');
 if(!await env.DB.prepare(`SELECT 1 WHERE ${adminGuard}`).bind(...actorArgs(actor)).first())fail('forbidden');
 const row=await env.DB.prepare(`SELECT p.id,p.pass_number,p.customer_id,c.name AS customer,p.snapshot,p.purchase_at,p.expires_at,p.size,l.id AS payment_link_id,l.amount_cents,l.created_at,t.id AS transaction_id,t.kind,t.amount,t.payment_type,t.payment_method,t.occurred_on,t.received_time FROM stay_passes p JOIN customers c ON c.id=p.customer_id JOIN stay_pass_payment_links l ON l.pass_id=p.id AND l.purpose='sale' JOIN transactions t ON t.id=l.transaction_id WHERE p.id=?`).bind(input.passId).first();
 if(!row)fail('receipt_payment_required');const purchase=JSON.parse(row.snapshot);
 if(row.kind!=='income'||row.payment_type!=='stay_pass'||!Number.isSafeInteger(row.amount_cents)||row.amount_cents<=0||Math.round(row.amount*100)!==row.amount_cents||purchase.paid_cents!==row.amount_cents)fail('receipt_payment_mismatch');
 const refunds=await env.DB.prepare("SELECT COALESCE(SUM(amount_cents),0) AS cents FROM stay_pass_payment_links WHERE pass_id=? AND purpose='refund'").bind(row.id).first();
 return {status:'ready',kind:'receipt',language:input.language,pageIndex:0,pageCount:1,assets:await imageAssets(env),receipt:{number:'LP-SP-R'+row.transaction_id,pass_number:row.pass_number,customer:row.customer,purchase,paid_cents:row.amount_cents,paid_at:row.created_at,payment_day:row.occurred_on,payment_time:row.received_time,payment_method:row.payment_method,refunded_cents:refunds.cents,expires_at:row.expires_at,size:row.size},presentation_tier:await presentationTier(env.DB,row.customer_id,now.toISOString())};
}
