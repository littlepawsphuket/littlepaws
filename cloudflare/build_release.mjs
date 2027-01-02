import {releases} from './staff_releases.mjs';
// Copies only deployable source into a fresh directory, replacing embedded brand
// bytes with private-R2 reads. Does not upload, migrate, or read credentials/data.
import {mkdir,readdir,copyFile,writeFile,readFile,lstat,symlink} from 'node:fs/promises';
import {resolve,join,dirname,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {imageFontManifest} from './stay_pass/image_fonts.mjs';
import {uiAssets} from './ui_assets.mjs';
import {uiAssetManifest} from './ui_asset_manifest.mjs';
const output=process.argv[2];if(!output||!isAbsolute(output))throw Error('Provide a new absolute output directory.');
const source=dirname(fileURLToPath(import.meta.url)),root=resolve(output),target=join(root,'cloudflare');if(root===source||source.startsWith(root+'/'))throw Error('Use a separate build directory');
try{await lstat(root);throw Error('Output already exists; choose a new empty build directory');}catch(e){if(e.code!=='ENOENT')throw e;}
await mkdir(target,{recursive:true});
async function copy(dir,dest){await mkdir(dest,{recursive:true});for(const entry of await readdir(dir,{withFileTypes:true})){if(entry.isDirectory()){if(['stay_pass','rewards'].includes(entry.name)||dir!==source&&!['dev','prototype_assets'].includes(entry.name))await copy(join(dir,entry.name),join(dest,entry.name));}else if((entry.name.endsWith('.mjs')&&!entry.name.startsWith('test_'))||dir===source&&['ui_english.json','package.json','wrangler.staff.production.toml','wrangler.timeline.production.toml'].includes(entry.name))await copyFile(join(dir,entry.name),join(dest,entry.name));}}
await copy(source,target);await copyFile(join(source,'ui_assets_r2_only.mjs'),join(target,'ui_assets.mjs'));
// The staff header and sign-in share this original PNG even on a cold asset cache.
const revision=execFileSync('git',['rev-parse','--short=12','HEAD'],{cwd:source,encoding:'utf8'}).trim();
const modified=execFileSync('git',['status','--porcelain','--untracked-files=normal'],{cwd:source,encoding:'utf8'}).trim();
// Only an exact release tag on a clean source tree identifies a tagged build.
const tags=execFileSync('git',['tag','--points-at','HEAD','--list','staff-*'],{cwd:source,encoding:'utf8'})
  .trim().split('\n').filter(tag=>/^staff-v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag)||/^staff-\d{4}\.\d{2}\.\d{2}\.[1-9]\d*$/.test(tag));
if(!modified && tags.length>1)throw Error('Multiple staff release tags point at HEAD');
if(process.env.STAFF_PRODUCTION==='1' && (modified || !tags[0]?.startsWith('staff-v')))
  throw Error('Staff production requires a clean checkout tagged staff-vMAJOR.MINOR.PATCH');
const version=modified?revision+'-modified':tags[0]?.replace(/^staff-v/,'')||revision;
if(process.env.STAFF_PRODUCTION==='1' && releases[0]?.version!==version)
  throw Error('Add matching staff release notes before deploying');
async function bundledPng(name){
 const bytes=await readFile(resolve(source,'../app/static',name));
 const [etag,,size,hash]=uiAssetManifest[name];
 if(bytes.length!==size || createHash('sha256').update(bytes).digest('hex')!==hash)throw Error(name+' differs from the asset manifest');
 return [etag,bytes.toString('base64')];
}
// Keep the standard promotion cover independent of private object storage.
const mascotName='balen-gucci-relax.webp',mascots=uiAssets[mascotName];
if(createHash('sha256').update(Buffer.from(mascots[1],'base64')).digest('hex')!==uiAssetManifest[mascotName][3])throw Error('Invalid mascot asset');
await writeFile(join(target,'staff_build.mjs'),
  'export const promotionMascots = '+JSON.stringify(mascots)+';\n'+
  'export const staffRevision = '+JSON.stringify(version)+';\n'+
  'export const staffWordmark = '+JSON.stringify(await bundledPng('little-paws-logo.png'))+';\n'+
  'export const staffPetIcon = '+JSON.stringify(await bundledPng('little-paws-icon.png'))+';\n');
const fonts={};
for(const [family,name,hash,limit] of imageFontManifest){
 const bytes=await readFile(join(source,'stay_pass','prototype_assets',name));
 if(bytes.length>limit||createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Invalid card font: '+name);
 fonts[family]=bytes.toString('base64');
}
await writeFile(join(target,'stay_pass','image_fonts.mjs'),'export const imageFontManifest='+JSON.stringify(imageFontManifest)+';\nexport const bundledImageFonts='+JSON.stringify(fonts)+';\n');
// Dependencies are installed locally by the existing application, never bundled
// from arbitrary personal folders. This link is only for the local build step.
await symlink(join(source,'node_modules'),join(target,'node_modules'),'dir');
await mkdir(join(root,'app'),{recursive:true});await symlink(resolve(source,'../app/static'),join(root,'app','static'),'dir');
for(const name of ['wrangler.staff.production.toml','wrangler.timeline.production.toml']){
 const path=join(target,name),{readFile}=await import('node:fs/promises');let text=await readFile(path,'utf8');text+='\n[define]\nLITTLE_PAWS_EMBED_UI_ASSETS = "false"\n';await writeFile(path,text);
}
console.log('Prepared private-R2 deployment source only; original repository assets unchanged. No remote action.');
