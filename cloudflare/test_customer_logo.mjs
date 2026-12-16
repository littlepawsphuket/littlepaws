import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=process.env.CUSTOMER_LOGO_BUILD?resolve(process.env.CUSTOMER_LOGO_BUILD,'cloudflare'):fileURLToPath(new URL('.',import.meta.url));
const {customerThemeAsset}=await import(pathToFileURL(resolve(root,'customer_theme.mjs'))),{uiAssetManifest}=await import('./ui_asset_manifest.mjs');
let reads=0;const env={MEDIA:{get(){reads++;throw Error('Brand logo must not depend on a missing media object');}}};
if(process.env.CUSTOMER_LOGO_BUILD)globalThis.LITTLE_PAWS_EMBED_UI_ASSETS=false;
try{const logo=await customerThemeAsset('little-paws-logo.png',env);assert(logo);assert.equal(logo.type,'image/png');assert.equal(logo.bytes.length,uiAssetManifest['little-paws-logo.png'][2]);assert.equal(createHash('sha256').update(logo.bytes).digest('hex'),uiAssetManifest['little-paws-logo.png'][3]);assert.equal(reads,0);for(const name of ['../customer.jpg','constructor','__proto__','unknown.png'])assert.equal(await customerThemeAsset(name,env),null);
if(process.env.CUSTOMER_LOGO_BUILD){const worker=(await import(pathToFileURL(resolve(root,'timeline.mjs')))).default;let active=true;const db={prepare(){const statement={bind(){return statement;},async first(){return active?{allowed:1}:null;}};return statement;}};const request=new Request('https://littlepawsphuket.com/updates/'+'A'.repeat(43)+'/theme/little-paws-logo.png');const response=await worker.fetch(request,{...env,DB:db});assert.equal(response.status,200);assert.equal(response.headers.get('Content-Type'),'image/png');assert.equal((await response.arrayBuffer()).byteLength,logo.bytes.length);active=false;assert.equal((await worker.fetch(request,{...env,DB:db})).status,404);}
console.log('Customer logo passed: original PNG hash/size, no media dependency, allowlist and built timeline token protection.');
}finally{delete globalThis.LITTLE_PAWS_EMBED_UI_ASSETS;}
