// Use only an empty synthetic application schema with a fixture admin and Rewards settings.
import assert from 'node:assert/strict';
import {DatabaseSync,backup} from 'node:sqlite';
import {mkdtemp,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readFile} from 'node:fs/promises';
import {statements,policyHash,terms} from './ops/signature_pricing.mjs';
import {initialPolicy} from './stay_pass/policy_content.mjs';
import {initialPlan,pricePreview,sizes} from './stay_pass/pricing.mjs';
import {digest,catalog,savePrice} from './stay_pass/repository.mjs';
import {monthExpiry} from './stay_pass/rules.mjs';
import {quoteSale,recordPaidSale} from './stay_pass/sales.mjs';
import {prepareImage} from './stay_pass/images.mjs';
import {imageHtml} from './stay_pass/image_layout.mjs';
import {balances} from './stay_pass/credits.mjs';
import {quoteRenewal,recordRenewal} from './stay_pass/renewals.mjs';
import {importPaidStayPass} from './rewards/stay_pass.mjs';
import {enrollMember} from './rewards/repository.mjs';
import {bookingRates,saveBooking} from './booking_writes.mjs';
import {publicClubData,publicClubPage} from './public_club.mjs';

const sql=new DatabaseSync(':memory:');
sql.exec(await readFile(process.argv[2],'utf8'));
for(const table of ['customers','stay_pass_plans','transactions','appointments'])assert.equal(sql.prepare('SELECT COUNT(*) n FROM '+table).get().n,0);
const actor={id:1,is_admin:1,email:sql.prepare('SELECT email FROM staff_access_identities WHERE user_id=1').get().email};
assert.match(actor.email,/@example\.test$/);
const date='2026-12-11T13:30:00.000Z',key=()=>crypto.randomUUID().replaceAll('-','');
const classic='fixture-15',signature='fixture-original-id';
const old={...initialPlan(),name_th:'Little Paws Stay Pass 60',name_en:'Little Paws Stay Pass 60',credit_units:240,validity_months:18,pricing_mode:'manual',sales_limit:5,
 manual_prices_cents:{small:1440000,medium:1680000,large:2280000,xl:3000000}};
const rates={overnight:{small:400,medium:500,large:600,xl:800},daycare:{small:200,medium:250,large:300,xl:400},monthly:{small:7500,medium:9000,large:12000,xl:16000}};
sql.prepare("INSERT OR REPLACE INTO system_settings(key,value) VALUES('rates',?)").run(JSON.stringify(rates));
sql.exec("INSERT OR IGNORE INTO stay_pass_schema_versions VALUES(1,CURRENT_TIMESTAMP),(28,CURRENT_TIMESTAMP)");
const {th,en}=initialPolicy;
sql.prepare("INSERT INTO stay_pass_policy_versions(id,version,content_th,content_en,content_hash,status,created_at,actor_id,approved_at,approved_by) VALUES('classic','1.5',?,?,?,'approved',?,1,?,1)").run(th,en,await digest({th,en}),date,date);
for(const [id,code,config] of [[classic,'LP-SP-15',initialPlan()],[signature,'LP-SP-2EDCF164',old]]){
 sql.prepare('INSERT INTO stay_pass_plans(id,code,revision,created_at,created_by) VALUES(?,?,6,?,1)').run(id,code,date);
 const prices=id===classic?pricePreview(config).prices:Object.fromEntries(sizes.map(s=>[s,{sale_cents:old.manual_prices_cents[s]}]));
 for(let n=1;n<=3;n++){
  const v=id+n,at=date.replace('13:30','13:0'+n);
  sql.prepare("INSERT INTO stay_pass_plan_versions VALUES(?,?,?,?,?,'fixture',?,1,?,'test')").run(v,id,n,2*n-1,JSON.stringify(config),at,v);
  sql.prepare("INSERT INTO stay_pass_price_versions VALUES(?,?,?,?,?,?,?,'fixture',NULL,?,1,?,'test')").run(v,id,v,n,n*2,at,JSON.stringify(prices),at,v);
 }
}
for(let i=1;i<=6;i++){
 sql.prepare('INSERT INTO customers(id,name) VALUES(?,?)').run(i,'Family '+i);
 sql.prepare('INSERT INTO dogs(id,customer_id,name,size) VALUES(?,?,?,?)').run(i,i,'Pet '+i,sizes[(i-1)%4]);
}
sql.exec("INSERT INTO appointments(id,customer_id,checkin,checkout,charged_nights,agreed_total,service_type) VALUES(700,1,'2026-12-11','2027-01-10',1,7500,'monthly');INSERT INTO appointment_dogs(appointment_id,dog_id,nightly_rate_cents) VALUES(700,1,750000);INSERT INTO transactions(occurred_on,kind,category,description,amount,customer_id) VALUES('2026-12-11','income','test','fixture',7500,1)");
// Exercise a complete pre-release restore without retaining even the synthetic backup.
const directory=await mkdtemp(join(tmpdir(),'lp-signature-test-')),file=join(directory,'fixture.sqlite');
try{
 await backup(sql,file);
 const restored=new DatabaseSync(file,{readOnly:true});
 try{
  assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  assert.deepEqual(restored.prepare('PRAGMA foreign_key_check').all(),[]);
  for(const {name} of sql.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()){
   const query='SELECT * FROM "'+name.replaceAll('"','""')+'"';
   assert.deepEqual(restored.prepare(query).all(),sql.prepare(query).all());
  }
 }finally{restored.close();}
}finally{await unlink(file);await rmdir(directory);}
console.log('Synthetic backup round trip passed.');
const migration=await statements({actorId:1,approvedHash:policyHash});
await assert.rejects(()=>statements({actorId:1,approvedHash:'wrong'}));
assert(terms.th.includes('สูงสุด 5 วัน')&&terms.en.includes('five remaining days'));
assert.throws(()=>pricePreview(old));
function atomic(list){
 sql.exec('BEGIN');
 try{for(const statement of list)sql.exec(statement);sql.exec('COMMIT');}
 catch(error){sql.exec('ROLLBACK');throw error;}
}
for(const insert of [
 `INSERT INTO stay_pass_sale_drafts(id,plan_id,customer_id,selection,quoted_snapshot,created_at,actor_id,request_key,request_hash,reason) VALUES('pending','fixture-original-id',1,'{}','{}','${date}',1,'test','test','test')`,
 `INSERT INTO stay_passes(id,pass_number,customer_id,plan_version_id,price_version_id,policy_version_id,size,snapshot,purchase_at,expires_at,status) VALUES('sold','X',1,'fixture-original-id1','fixture-original-id1','classic','small','{}','${date}','2028-01-01','cancelled')`,
 "INSERT INTO transactions(occurred_on,kind,category,description,amount,customer_id) VALUES('2026-12-11','income','test','Stay Pass 60',1,1)",
 "UPDATE system_settings SET value=json_set(value,'$.monthly.small',99) WHERE key='rates'"
]){
 sql.exec('SAVEPOINT change');
 try{sql.exec(insert);assert.throws(()=>sql.exec(migration.join(';\n')+';'),/signature_release_precondition/);}
 finally{sql.exec('ROLLBACK TO change;RELEASE change');}
}
assert.throws(()=>atomic([...migration,'SELECT * FROM simulated_failure']),/simulated_failure/);
assert.equal(sql.prepare("SELECT count(*) n FROM stay_pass_plans WHERE revision=6").get().n,2);
assert.equal(sql.prepare("SELECT max(version) v FROM stay_pass_schema_versions").get().v,28);
console.log('Preconditions passed for pending draft, historical sale, changed master, approval hash and forced rollback.');
let mf;
const adapter={prepare(query){let args=[];return {bind(...v){args=v;return this;},async first(){return sql.prepare(query).get(...args)||null;},async all(){
 const stmt=sql.prepare(query);
 return stmt.columns().length?{results:stmt.all(...args)}:{results:[],meta:{changes:stmt.run(...args).changes}};
 },async run(){return this.all();}};},async batch(batch){sql.exec('BEGIN');try{const out=[];for(const st of batch)out.push(await st.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
try{
 let db=adapter;
 if(process.argv.includes('--d1')){
  const {Miniflare,convertV4MiniflareOptions}=await import(process.env.REWARDS_MINIFLARE_MODULE||'miniflare');
  mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'pricing-test',modules:true,script:'export default {fetch(){return new Response("fixture");}}',compatibilityDate:'2026-11-17',d1Databases:['DB']}]}));
  db=await mf.getD1Database('DB');
  const schema=sql.prepare("SELECT type,name,sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'").all();
  const seed=[db.prepare('PRAGMA defer_foreign_keys=ON')];
  for(const row of schema.filter(x=>x.type==='table')){
   seed.push(db.prepare(row.sql));
   for(const record of sql.prepare('SELECT * FROM "'+row.name+'"').all()){
    const args=Object.values(record);
    seed.push(db.prepare('INSERT INTO "'+row.name+'" VALUES('+args.map(()=>'?').join(',')+')').bind(...args));
   }
  }
  for(const row of schema.filter(x=>x.type!=='table'))seed.push(db.prepare(row.sql));
  await db.batch(seed);
 }
 const first=query=>db.prepare(query).first();
 const migrate=()=>db.batch(migration.map(s=>db.prepare(s)));
 const history=async()=>Promise.all(['appointments','appointment_dogs','transactions','stay_pass_plan_versions WHERE version<=3','stay_pass_price_versions WHERE version<=3','stay_pass_plans WHERE code=\'LP-SP-15\''].map(async t=>(await db.prepare('SELECT * FROM '+t).all()).results));
 const before=await history();
 await migrate();await migrate();
 assert.deepEqual(await history(),before);
 assert.equal((await first('SELECT count(*) n FROM stay_pass_plans')).n,2);
 assert.equal((await first("SELECT id FROM stay_pass_plans WHERE code='LP-SP-2EDCF164'")).id,signature);
 assert.equal((await first('SELECT count(*) n FROM stay_pass_policy_approvals')).n,1);
 const now=new Date(Date.now()+60000);
 const data=await publicClubData(db,now);
 assert.deepEqual(data.packages.map(p=>p.days),[15,45]);
 assert.deepEqual(await bookingRates(db),{...rates,monthly:{small:8400,medium:10500,large:12600,xl:16800}});
 assert.deepEqual(Object.values(data.packages[1].prices),[1350000,1687500,2025000,2700000]);
 const admin=await catalog(db,now);
 assert.equal(admin.summaries.find(s=>s.plan_id===signature).sellable_now,5);
 await assert.rejects(()=>savePrice(db,{planId:signature,planVersionId:signature+'3',expectedRevision:8,effectiveAt:null,key:key(),reason:'Try old price'},actor,now),e=>e.code==='invalid_plan');
 for(const lang of ['th','en']){
  const html=await publicClubPage(data,{lang}).text();
  assert(!html.includes('Stay Pass 60')&&html.includes('Signature Stay Pass 45')&&html.includes('30%'));
 }
 console.log('Two atomic migrations, unchanged historical rows, package identity, old price blocked, TH/EN website and staff catalogue passed.');
 const paid=(input,q,total)=>({...input,key:key(),quoteHash:q.quote_hash,paidCents:total,paymentMethod:'cash',reference:'SYNTHETIC',reason:'Synthetic test only',acceptance:{confirmed:true,channel:'document',evidence:'Fixture only',acceptedAt:now.toISOString()}});
 for(let i=1;i<=5;i++){
  const sig=i!==5,size=sizes[(i-1)%4];
  await enrollMember(db,i,actor,new Date(now.getTime()-10000));
  const input={planId:sig?signature:classic,customerId:i,size,dogIds:[i]};
  const q=await quoteSale(db,input,actor,now);
  const total=sig?[1350000,1687500,2025000,2700000][i-1]:510000;
  assert.equal(q.snapshot.paid_cents,total);
  assert.equal(q.snapshot.discount_bps,sig?2500:1500);
  assert.equal(q.snapshot.regular_cents,rates.overnight[size]*(sig?45:15)*100);
  const payment=paid(input,q,total),sale=await recordPaidSale(db,payment,actor,now);
  assert.equal(sale.status,'saved');assert((await recordPaidSale(db,payment,actor,now)).replayed);
  assert.equal((await balances(db,sale.passId)).remaining_units,sig?180:60);
  if(i===1){
   for(const language of ['th','en']){
    const card=await prepareImage(db,{passId:sale.passId,kind:'card',language},actor,now);
    const html=imageHtml(card.snapshot,{logo:'data:image/png;base64,AA==',thai:'data:font/ttf;base64,AA==',serif:'data:font/ttf;base64,AA==',petPhotos:{}},0);
    assert(html.includes('45 DAYS · SIGNATURE COLLECTION')&&html.includes('class="wallet-card vip-signature'));
   }
  }
  const vipUntil=monthExpiry(now.toISOString(),sig?18:12).expires_exclusive;
  assert.equal(q.snapshot.expires_at,vipUntil);
  await importPaidStayPass(db,sale.passId,actor,now);
  const vip=async()=>first('SELECT tier,vip_expires_at FROM rewards_memberships WHERE customer_id='+i);
  assert.equal((await vip()).vip_expires_at,vipUntil);
  assert.equal((await vip()).tier,'vip');
  if(i===1||i===5){
   if(sig)assert.equal((await quoteRenewal(db,{...input,oldPassId:sale.passId},actor,now)).carried_units,20);
   const renewal={...input,oldPassId:sale.passId,planId:sig?classic:signature};
   const quote=await quoteRenewal(db,renewal,actor,now);
   assert.equal(quote.carried_units,sig?20:12);
   const payment=paid(renewal,quote,quote.sale.snapshot.paid_cents);
   const renewed=await recordRenewal(db,payment,actor,now);
   assert.equal(renewed.status,'saved');
   assert.equal((await balances(db,sale.passId)).remaining_units,sig?160:48);
   const fresh=(await db.prepare('SELECT new_pass_id FROM stay_pass_renewals WHERE old_pass_id=?').bind(sale.passId).first()).new_pass_id;
   assert.equal((await balances(db,fresh)).remaining_units,sig?80:192);
   await importPaidStayPass(db,fresh,actor,now);
   assert.equal((await vip()).vip_expires_at,vipUntil);
  }
  const form={key:key(),customerId:i,checkin:'2027-05-01',checkout:'2027-05-31',checkinTime:'09:00',checkoutTime:'09:00',service:'monthly',pricingVersion:1,quantity100:100,dogs:[{id:i,rate:data.rates.monthly[size]*100}],discountCents:0,note:''};
  const result=await saveBooking(db,null,form,actor,true);
  assert.equal(result.status,'created');
  assert.equal((await first('SELECT agreed_total FROM appointments WHERE id='+result.id)).agreed_total,data.rates.monthly[size]);
  assert.equal((await saveBooking(db,null,{...form,key:key(),checkout:'2027-05-30'},actor)).status,'invalid');
 }
 const legacy={customerId:1,revision:null,service:'monthly',checkin:'2026-12-12',checkout:'2027-01-11',checkinTime:'09:00',checkoutTime:'09:00',
   pricingVersion:1,quantity100:100,dogs:[{id:1,rate:750000}],discountCents:0,note:'Rescheduled'};
 assert.equal((await saveBooking(db,700,legacy,actor)).status,'saved');
 assert.equal((await first('SELECT agreed_total FROM appointments WHERE id=700')).agreed_total,7500);
 const prior=await first('SELECT * FROM stay_pass_renewals ORDER BY id LIMIT 1');
 await migrate();assert.deepEqual(await first('SELECT * FROM stay_pass_renewals ORDER BY id LIMIT 1'),prior);
 assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
 console.log('Actual synthetic sales, all sizes, credit balances, VIP, cross-package renewals, monthly bookings, history and foreign keys passed.',mf?'D1':'SQLite');
}finally{await mf?.dispose();}
