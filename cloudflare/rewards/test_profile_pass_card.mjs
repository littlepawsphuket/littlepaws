import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../stay_pass/test_images.mjs';
import {db,sqlite} from '../stay_pass/test_foundation.mjs';
import {ownedPassCard} from './profile_pass_card.mjs';
import {profileResourceKey} from './profile_auth.mjs';
import {imageFontManifest,imageFontKey} from '../stay_pass/image_assets.mjs';
const fonts=new Map();for(const entry of imageFontManifest)fonts.set(imageFontKey(entry),new Uint8Array(await readFile(new URL('../stay_pass/prototype_assets/'+entry[1],import.meta.url))));
const png=new Uint8Array(33);png.set([137,80,78,71,13,10,26,10]);png.set([73,72,68,82],12);new DataView(png.buffer).setUint32(16,1080);new DataView(png.buffer).setUint32(20,1350);let html='';
const env={DB:db,FAMILY_PROFILE_SECRET:'synthetic-owned-card-secret-minimum-32-characters',MEDIA:{async get(key){const bytes=fonts.get(key);return bytes?{size:bytes.length,body:new Response(bytes).body}:null;}},BROWSER:{async quickAction(action,options){assert.equal(action,'screenshot');html=options.html;return new Response(png,{headers:{'Content-Type':'image/png'}});}}};
const session={customer_id:99,access_id:'synthetic-owned-family',settings:{cards:true,passes:true,pets:true,spending:false}},pass=sqlite.prepare('SELECT id,revision FROM stay_passes WHERE customer_id=99 ORDER BY purchase_at LIMIT 1').get(),resource=await profileResourceKey(env,session,'pass',pass.id),before={ledger:sqlite.prepare('SELECT COUNT(*) n FROM stay_pass_credit_transactions').get().n,money:sqlite.prepare('SELECT COUNT(*) n FROM transactions').get().n,images:sqlite.prepare('SELECT COUNT(*) n FROM stay_pass_generated_images').get().n};
const manifest=await ownedPassCard(env,session,resource);assert(manifest.pages.length>=2);for(const p of manifest.pages){const result=await ownedPassCard(env,session,resource,{page:p.index});assert.equal(result.type,'image/png');assert(!html.includes('PRIVATE PAYMENT'));assert(!html.includes('PRIVATE CONSENT'));assert(!html.includes('ชำระเมื่อซื้อ'));assert(!html.includes(pass.id));}
// The local capture route uses the same HTML without invoking the screenshot provider.
const oldBrowser=env.BROWSER;env.BROWSER={quickAction(){throw Error('Paid capture must not run');}};
const capture=await ownedPassCard(env,session,resource,{page:0,capture:true});assert(capture.html.includes('id="image-card"'));assert(!capture.html.includes('<script'));assert(!capture.html.includes('PRIVATE PAYMENT'));assert(!capture.html.includes('ชำระเมื่อซื้อ'));env.BROWSER=oldBrowser;
await assert.rejects(()=>ownedPassCard(env,{...session,customer_id:1},resource),/not_found/);await assert.rejects(()=>ownedPassCard(env,{...session,settings:{...session.settings,passes:false}},resource),/hidden/);await assert.rejects(()=>ownedPassCard(env,session,resource,{page:999}),/not_found/);
assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM stay_pass_credit_transactions').get().n,before.ledger);assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM transactions').get().n,before.money);assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM stay_pass_generated_images').get().n,before.images);assert.equal(sqlite.prepare('SELECT revision FROM stay_passes WHERE id=?').get(pass.id).revision,pass.revision);
console.log('Owned Profile Stay Pass card passed: original template/renderer/assets, owner/visibility checks, hidden prices and read-only rendering. Pixel rendering is covered separately.');
