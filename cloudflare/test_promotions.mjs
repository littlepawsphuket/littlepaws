import assert from 'node:assert/strict';
import {fixture} from './test_promotion_fixture.mjs';
import {bangkok,catalog,selectOffer,destination,offerHTML,seed,unpack} from './promotions.mjs';
import {validateOffer,uploadBytes} from './promotion_staff.mjs';
import {cloudSnapshot,backupMedia} from './cloud_backup.mjs';
const {sql,db,call,env}=await fixture();
const origin='https://staff.example.test',api=origin+'/api/promotions',site='https://timeline.example.test';
const read=url=>call(new Request(url));
const post=(p,from=origin)=>{
 const body=new FormData();body.append('data',JSON.stringify(p));
 return call(new Request(api,{method:'POST',headers:{Origin:from,'Content-Length':'1024'},body}));
};
assert.equal((await read(api)).status,200);
const first=(await(await read(api+'?list')).json()).items[0];
assert.deepEqual(validateOffer(first),validateOffer(seed));
assert.equal((await read(site+'/offers/stay-pass')).status,404);
assert.equal(await selectOffer(db,1,'member'),null);
const active={...first,status:'active'};
assert.equal((await post(active,site)).status,403);
sql.exec('UPDATE app_users SET is_admin=0');
assert.equal((await post(active)).status,403);
assert.equal((await read(api)).status,403);
sql.exec('UPDATE app_users SET is_admin=1');
assert.equal((await post({...active,url:'javascript:alert(1)'})).status,400);
assert.equal((await post(active)).status,200);
assert.equal((await post(active)).status,409);
for(const url of ['https://line.me@bad.test/','https://lin.ee.evil.test/','https://littlepawsphuket.com/updates/foo','http://lin.ee/path'])assert(!destination(url));
assert(!validateOffer({...active,start:'2026-02-30T12:34'}));
assert(!offerHTML({...active,title_th:'<script>'},false).includes('<script>'));
await assert.rejects(uploadBytes('cover',new File(['junk'],'a.jpg',{type:'image/jpeg'})));
await assert.rejects(uploadBytes('video',new File(['junk'],'a.mp4',{type:'video/mp4'})));
assert.deepEqual((await catalog()).map(p=>p.prices),[[5100,6375,7650,10200],[13500,16875,20250,27000]]);
const count=()=>sql.prepare('select count(*) n from care_events').get().n,before=count();
for(const token of ['a','b'])for(const lang of ['th','en']){
 const html=await(await read(site+'/updates/'+token.repeat(43)+'?day=all&lang='+lang)).text();
 assert.equal(html.split('id="lp-promotion"').length,2);
 const card=html.split('id="lp-promotion"')[1].split('</template>')[0];
 assert(!card.includes(token.repeat(43)));assert(card.includes('noreferrer'));
}
assert.equal(before,count());
const date=new Date('2027-01-31T17:00:00Z');
assert.equal(bangkok(date),'2027-02-01T00:00');
const pick=async(tier='vip')=>(await selectOffer(db,1,tier,date))?.id;
sql.exec(`INSERT INTO promotions(id,status,priority,audience,starts,ends,content)
 SELECT 'priority','active',20,'vip','2027-02-01T00:00','2027-02-02T00:00',content FROM promotions;`);
assert.equal(await pick(),'priority');assert.equal(await pick('member'),'stay-pass');
for(const condition of ["starts='2027-02-01T00:01'","ends='2027-02-01T00:00'","status='off'","status='draft'"]){
 sql.exec("UPDATE promotions SET "+condition+" WHERE id='priority'");assert.equal(await pick(),'stay-pass');
 sql.exec("UPDATE promotions SET status='active',starts='',ends='' WHERE id='priority'");
}
sql.exec("UPDATE promotions SET audience='no_pass' WHERE id='priority'");assert.equal(await pick(),'priority');
sql.exec("INSERT INTO stay_passes VALUES(1,'active','2027-01-01','2027-02-20')");assert.equal(await pick(),'stay-pass');
sql.exec("UPDATE promotions SET audience='expiring' WHERE id='priority'");assert.equal(await pick(),'priority');
sql.exec("UPDATE stay_passes SET expires_at='2027-04-10'");assert.equal(await pick(),'stay-pass');
sql.exec("UPDATE promotions SET priority=10,audience='member' WHERE id='priority'");assert.equal(await pick('member'),'priority');
assert.equal(await pick(),'stay-pass');
sql.exec("UPDATE promotions SET photo='promotions/fixture.jpg' WHERE id='priority'");
assert((await cloudSnapshot(db)).required_media.includes('promotions/fixture.jpg'));
assert.equal(await backupMedia(env,'promotions/other.jpg'),null);
console.log('Promotion API, permissions, selection, dates, stays, backup and demo pricing passed');

// Live catalog must follow the effective price, not the demo or a scheduled revision.
const {initialPlan,pricePreview}=await import('./stay_pass/pricing.mjs');
const c=initialPlan(),prices=pricePreview(c).prices;
sql.exec(`CREATE TABLE stay_pass_plans(id,code);
 CREATE TABLE stay_pass_plan_versions(id,config);
 CREATE TABLE stay_pass_price_versions(plan_id,plan_version_id,effective_at,prices);
 INSERT INTO stay_pass_plans VALUES(1,'LP-SP-15')`);
sql.prepare('INSERT INTO stay_pass_plan_versions VALUES(1,?)').run(JSON.stringify(c));
const insert=sql.prepare('INSERT INTO stay_pass_price_versions VALUES(1,1,?,?)');
insert.run('2099-01-01',JSON.stringify(prices));
prices.small.sale_cents=490000;prices.small.discount_bps=1833;
insert.run('2026-01-01',JSON.stringify(prices));
const [live]=await catalog(db);
assert.equal(live.prices[0],4900);assert.equal(live.discount,0);
assert.equal(live.vip,12);
assert.equal((await read(site+'/offers/stay-pass')).status,200);
const update=unpack(sql.prepare("SELECT * FROM promotions WHERE id='stay-pass'").get());
assert.equal((await post({...update,status:'off'})).status,200);
assert.equal((await read(site+'/offers/stay-pass')).status,404);
assert.equal((await post({...seed,id:undefined,catalog:false,status:'draft'})).status,200);
assert.equal((await post({...seed,id:undefined,status:'active'})).status,422);
