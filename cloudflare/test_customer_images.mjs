import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {documents,care,booking} from './test_customer_image_fixtures.mjs';
import {documentHtml} from './document_layout.mjs';
import {renderExport} from './document_exports.mjs';
import {customerImageViewport} from './customer_image_styles.mjs';
// Brand styles may change; original text, amounts, dates and document markup must not.
const originalPdfHashes=JSON.parse(await readFile(new URL('./customer_document_content_baseline.json',import.meta.url),'utf8'));
const pdf={...documents('pdf'),'care-th':care('pdf'),'care-en':care('pdf','en')};
for(const [name,html] of Object.entries(pdf))assert.equal(createHash('sha256').update(html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')).digest('hex'),originalPdfHashes[name],name+' document content changed');
const images={...documents('png'),'care-th':care('png'),'care-en':care('png','en')};
for(const name of Object.keys(pdf)){assert.notEqual(images[name],pdf[name]);assert.match(images[name],/Rosie/);}
const originalQr='data:image/png;base64,cXItZml4dHVyZQ==';
const imageWithQr=documentHtml({...booking,kind:'stay',format:'png',due_cents:240000,qr:originalQr});
assert.ok(imageWithQr.includes('src="'+originalQr+'"'));
const calls=[];const env={BROWSER:{quickAction:async(action,options)=>{calls.push({action,options});return new Response('fixture',{headers:{'Content-Type':action==='pdf'?'application/pdf':'image/png'}});}}};
await renderExport(env,{html:pdf['booking-th'],format:'pdf',lang:'th',filename:'fixture.pdf',imageViewport:customerImageViewport});
assert.deepEqual(calls.at(-1),{action:'pdf',options:{html:pdf['booking-th'],pdfOptions:{format:'a4',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false}}});
await renderExport(env,{html:images['booking-th'],format:'png',lang:'th',filename:'fixture.png',imageViewport:customerImageViewport});
assert.equal(calls.at(-1).action,'screenshot');assert.deepEqual(calls.at(-1).options.viewport,{width:540,height:1,deviceScaleFactor:2});assert.equal(calls.at(-1).options.screenshotOptions.fullPage,true);
await renderExport(env,{html:'staff report',format:'png',lang:'en',filename:'report.png'});
assert.deepEqual(calls.at(-1).options.viewport,{width:780,height:1000,deviceScaleFactor:1.5});
console.log('Customer images passed: 8 unchanged document content fixtures, branded layouts, natural-height phone viewport, unchanged report renderer.');
