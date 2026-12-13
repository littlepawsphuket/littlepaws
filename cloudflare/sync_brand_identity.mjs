// Deterministic asset build: no network, AI generation or customer data.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {uiAssets} from './ui_assets.mjs';
import {uiAssetManifest} from './ui_asset_manifest.mjs';
import {staffBrandCss,brandVersion} from './brand_identity.mjs';
const marker='/* Little Paws global brand identity */';
const staticRoot=new URL('../app/static/',import.meta.url);
let css=await readFile(new URL('style.css',staticRoot),'utf8');css=css.split(marker)[0].trimEnd()+'\n'+marker+'\n'+staffBrandCss.replaceAll('body.staff-app[data-theme],body[data-theme].staff-app','body[data-theme]').replaceAll('body.staff-app[data-theme]','body[data-theme]')+'\n';
await writeFile(new URL('style.css',staticRoot),css);
for(const [name,type]of [['style.css','text/css; charset=utf-8'],['little-paws-logo.png','image/png'],['little-paws-icon.png','image/png']]){
 const bytes=await readFile(new URL(name,staticRoot)),hash=createHash('sha256').update(bytes).digest('hex');
 uiAssets[name]=[hash.slice(0,16),bytes.toString('base64')];uiAssetManifest[name]=[hash.slice(0,16),type,bytes.length,hash];
}
await writeFile(new URL('ui_assets.mjs',import.meta.url),'// Generated from allowlisted presentation assets; original supplied wordmark, no redrawing.\nexport const uiAssets = '+JSON.stringify(uiAssets)+';\n');
await writeFile(new URL('ui_asset_manifest.mjs',import.meta.url),'// Content hashes of allowlisted presentation assets.\nexport const uiAssetManifest='+JSON.stringify(uiAssetManifest)+';\n');
console.log('Synchronized '+brandVersion+': local stylesheet, supplied logo/favicon and Worker asset manifest.');
