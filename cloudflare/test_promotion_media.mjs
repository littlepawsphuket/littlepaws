// Opt-in integration test. Uses only local D1/R2 emulators and the two approved compressed files.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import timeline from './timeline.mjs';
import {sampleMedia} from './promotions.mjs';
import {uploadBytes} from './promotion_staff.mjs';
import {cloudSnapshot,backupMedia} from './cloud_backup.mjs';
import {storedArchive} from './portable_archive.mjs';

const {Miniflare,convertV4MiniflareOptions=options=>options}=await import(process.env.MINIFLARE_MODULE||'miniflare');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const dir=process.env.PROMO_ASSETS||'.wrangler/stay-pass-preview';
const root=await mkdtemp(join(tmpdir(),'lp-media-'));
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'local',modules:true,script:'export default {fetch(){return new Response()}}',d1Databases:['DB'],r2Buckets:['MEDIA']}]}));
const server=createServer();
let browser;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const assets=[
 ['photo','rates.jpg','image/jpeg','7925a3395aeb03cb36a619759c4bf106205bcd18c3ba7d934f71745c5d3aed53'],
 ['video','reel.mp4','video/mp4','4b7216283de596c77fde9e80032b45805f896fcc9816bdfb6b657a2f2851206a']
];
try{
 const env={DB:await mf.getD1Database('DB'),MEDIA:await mf.getR2Bucket('MEDIA')};
 async function migrate(file){
  const sql=await readFile(new URL(file,import.meta.url),'utf8');
  for(const statement of sql.split(';').filter(s=>s.trim()))await env.DB.prepare(statement).run();
 }
 await migrate('promotions.sql');
 const site='https://timeline.example.test';
 const get=(path,headers={})=>timeline.fetch(new Request(site+path,{headers}),env);
 assert(!(await (await get('/offers/demo')).text()).includes('<video'));
 for(const [slot,file,type,digest] of assets){
  const data=await readFile(join(dir,file));
  assert.equal(hash(data),digest);
  await uploadBytes(slot,new File([data],file,{type}));
  await env.MEDIA.put(sampleMedia[slot],data,{httpMetadata:{contentType:type}});
 }
 await migrate('promotion_media_seed.sql');
 await migrate('promotion_media_seed.sql');
 const snapshot=await cloudSnapshot(env.DB),[draft]=snapshot.rows.promotions;
 assert.equal(draft.status,'draft');assert.equal(draft.revision,2);
 assert.equal((await get('/offers/stay-pass/video')).status,404);
 assert.deepEqual(snapshot.required_media,Object.values(sampleMedia).sort());
 const files={'snapshot.json':JSON.stringify(snapshot)},manifest=[];
 for(const [slot,,,digest] of assets){
  const key=sampleMedia[slot],obj=await backupMedia(env,key);
  const data=new Uint8Array(await obj.arrayBuffer());
  assert.equal(hash(data),digest);
  files['objects/'+key]=data;manifest.push({key,bytes:data.length,sha256:digest});
 }
 files['objects.json']=JSON.stringify(manifest);
 const archive=join(root,'test.zip'),restore=join(root,'restore');
 await writeFile(archive,new Uint8Array(await storedArchive(files).arrayBuffer()));
 execFileSync(process.env.PYTHON||'python3',['restore_backup.py',archive,restore]);
 for(const {key,sha256} of manifest)assert.equal(hash(await readFile(join(restore,'objects',key))),sha256);
 console.log('D1 draft, R2, snapshot and restore passed');
 for(const range of ['bytes=0-1','bytes=-64','bytes=7200000-']){
  const response=await get('/offers/demo/video',{Range:range});
  assert.equal(response.status,206);
  const data=await response.arrayBuffer();
  assert.equal(data.byteLength,Number(response.headers.get('Content-Length')));
 }
 assert.equal((await get('/offers/demo/video',{Range:'bytes=8000000-'})).status,416);
 let requests=0;
 server.on('request',async(req,res)=>{
  try{
   if(!req.url.startsWith('/offers/')){res.writeHead(404);res.end();return}
   if(req.url.startsWith('/offers/demo/video'))requests++;
   const response=await timeline.fetch(new Request(site+req.url,{method:req.method,headers:req.headers}),env);
   res.writeHead(response.status,Object.fromEntries(response.headers));
   res.end(Buffer.from(await response.arrayBuffer()));
  }catch(e){console.error(e);res.destroy()}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390});
  const before=requests;
  await page.goto('http://127.0.0.1:'+server.address().port+'/offers/demo?lang='+(width===390?'th':'en'));
  const video=page.locator('video');await video.scrollIntoViewIfNeeded();
  assert(await video.evaluate(v=>v.paused&&!v.autoplay&&v.playsInline&&v.preload==='none'));
  assert.equal(requests,before);
  const start=page.locator('.offer-start');
  if(width===390)await start.tap();else await start.click();
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.5,null,{timeout:10000});
  assert.deepEqual(await video.evaluate(v=>[v.videoWidth,v.videoHeight,Math.round(v.duration)]),[720,1280,28]);
  await video.evaluate(v=>{v.currentTime=12});
  await page.waitForFunction(()=>document.querySelector('video').currentTime>12.3);
  await video.evaluate(v=>{v.pause();v.scrollIntoView({block:'center'})});
  if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,'stay-pass-reel-'+width+'.png')});
  const photo=page.locator('.offer-photo img');
  await photo.evaluate(async img=>{img.scrollIntoView({block:'center'});await img.decode()});
  assert(await photo.evaluate(img=>img.naturalWidth>1200&&document.documentElement.scrollWidth<=innerWidth));
  if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,'stay-pass-rates-'+width+'.png')});
  const [full]=await Promise.all([page.context().waitForEvent('page'),photo.click()]);
  await full.waitForLoadState();assert.equal(await full.evaluate(()=>document.referrer),'');
  await page.context().close();console.log(width,'playback, seek, full image passed');
 }
}finally{
 await browser?.close();server.close();await mf.dispose();await rm(root,{recursive:true,force:true});
}
