import assert from 'node:assert/strict';
import {capturePassHtml,captureImageHeaders,renderExactPassImage} from './touch_image.mjs';
import {localDocumentEnv as env,localDocumentFixture as fixture} from './test_local_documents.mjs';
import {stayPassRoute} from './routes.mjs';
import {actor,sqlite} from './test_foundation.mjs';
const routeEnv={...env,STAY_PASS_ENVIRONMENT:'production',STAY_PASS_ENABLED:'1',STAY_PASS_RELEASE:'v1.9'},admin={...actor,is_admin:true};
const counts=()=>[sqlite.prepare('SELECT count(*) n FROM transactions').get().n,sqlite.prepare('SELECT count(*) n FROM stay_pass_credit_transactions').get().n,sqlite.prepare('SELECT revision FROM stay_passes WHERE id=?').get(fixture.passId).revision],before=counts();
for(const language of ['th','en','bi']){
 const req=new Request('https://staff.example.test/api/stay-pass/images/capture?'+new URLSearchParams({pass:fixture.passId,kind:'card',language,page:'0'})),res=await stayPassRoute(req,routeEnv,admin);assert.equal(res.status,200);assert.equal(res.headers.get('Cache-Control'),'private, no-store');assert.equal(res.headers.get('Content-Security-Policy'),captureImageHeaders['Content-Security-Policy']);const html=await res.text();assert(html.includes('id="image-card"'));assert(html.includes('MEMBER NO.'));assert(!html.includes('<script'));assert(!html.includes('http-equiv="Content-Security-Policy"'));assert(html.includes('data:font/ttf;base64,'));assert(html.includes('data:image/png;base64,'));assert.equal((await stayPassRoute(req,routeEnv,{is_admin:false})).status,403);assert.equal((await stayPassRoute(req,{...routeEnv,STAY_PASS_ENABLED:'0'},admin)).status,404);
}
const receipt=await stayPassRoute(new Request('https://staff.example.test/api/stay-pass/images/capture?'+new URLSearchParams({pass:fixture.passId,kind:'receipt',language:'th'})),routeEnv,admin);assert.equal(receipt.status,400);
assert.equal(capturePassHtml('<div>safe</div><script nonce="a">bad()</script>'),'<div>safe</div>');assert.deepEqual(counts(),before);new Function('return '+renderExactPassImage.toString());
console.log('Touch-save capture passed: original layout and embedded assets TH/EN/BI, scripts prohibited, admin-only/no-store, unsupported receipt rejected and zero credit/payment mutations.');
