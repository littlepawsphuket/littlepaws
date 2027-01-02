// Run from cloudflare in a clean checkout. Produce only standalone staging configs.
import {execFileSync} from 'node:child_process';
import {cp,mkdir,copyFile,rm} from 'node:fs/promises';
import {join,isAbsolute} from 'node:path';
const out=process.argv[2];
if(!out||!isAbsolute(out)||execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim())throw Error('Use clean checkout and new absolute build path');
execFileSync(process.execPath,['build_release.mjs',out]);
const root=join(out,'cloudflare'),stage=join(root,'promo_stage');
await mkdir(join(stage,'public/family/brand'),{recursive:true});
for(const role of ['timeline','staff']){
 await rm(join(root,'wrangler.'+role+'.production.toml'));
 await copyFile('promo_stage/'+role+'.toml',join(stage,role+'.toml'));
 await copyFile('promo_stage/'+role+'.mjs',join(stage,role+'.mjs'));
}
await copyFile('promo_stage/isolation.mjs',join(stage,'isolation.mjs'));
await cp('../public-site/demo-timeline/v1',join(stage,'public/demo-timeline'),{recursive:true});
await copyFile('stay_pass/prototype_assets/noto-sans-thai.ttf',join(stage,'public/family/brand/noto-sans-thai.ttf'));
