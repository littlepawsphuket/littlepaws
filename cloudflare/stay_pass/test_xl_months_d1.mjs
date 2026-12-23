import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {sqlite,actor,key} from './test_foundation.mjs';import './test_shortening.mjs';
import {savePlan,savePrice,catalog} from './repository.mjs';import {initialPlan} from './pricing.mjs';import {quoteSale,recordPaidSale} from './sales.mjs';
for(const migration of ['019_transfers.sql','020_sale_windows.sql','021_pet_registration.sql','022_sale_drafts.sql','023_policy_approvals.sql'])
 sqlite.exec(await readFile(new URL('./migrations/'+migration,import.meta.url),'utf8'));
const {Miniflare,convertV4MiniflareOptions}=await import(process.env.REWARDS_MINIFLARE_MODULE||'miniflare'),mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'xl-months-test',modules:true,script:'export default {fetch(){return new Response("synthetic");}}',compatibilityDate:'2026-11-17',d1Databases:['DB']}]})),quote=n=>'"'+n.replaceAll('"','""')+'"';
try{const db=await mf.getD1Database('DB'),schema=sqlite.prepare("SELECT type,name,sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'").all();
 for(const row of schema.filter(x=>x.type==='table'))await db.prepare(row.sql).run();
 await db.prepare("CREATE TABLE IF NOT EXISTS dog_breeds(id TEXT PRIMARY KEY,name_th TEXT,name_en TEXT,size TEXT,aliases TEXT,active INTEGER,revision INTEGER,updated_at TEXT)").run();
 const seed=[db.prepare('PRAGMA defer_foreign_keys=ON')];for(const row of schema.filter(x=>x.type==='table'))for(const record of sqlite.prepare('SELECT * FROM '+quote(row.name)).all()){const keys=Object.keys(record);seed.push(db.prepare('INSERT INTO '+quote(row.name)+'('+keys.map(quote).join(',')+') VALUES('+keys.map(()=>'?').join(',')+')').bind(...keys.map(k=>record[k])));}await db.batch(seed);
 for(const row of schema.filter(x=>x.type!=='table'))await db.prepare(row.sql).run();
 const before=await db.prepare('SELECT COUNT(*) n FROM stay_passes').first(),migration=JSON.parse(execFileSync('python3',['-c',`import sqlite3,json,sys
out=[];buf=''
for ch in sys.stdin.read():
 buf+=ch
 if ch==';' and sqlite3.complete_statement(buf):out.append(buf);buf=''
assert not buf.strip()
print(json.dumps(out))`],{input:await readFile(new URL('./migrations/025_xl_sizes.sql',import.meta.url)),encoding:'utf8'}));
 for(let i=0;i<2;i++)await db.batch(migration.map(sql=>db.prepare(sql)));assert.equal((await db.prepare('SELECT COUNT(*) n FROM stay_passes').first()).n,before.n);
 const now=new Date('2026-12-11T10:00:00Z'),policy=await db.prepare("SELECT version FROM stay_pass_policy_versions WHERE status='approved' LIMIT 1").first();
 await db.prepare("INSERT INTO dogs(id,customer_id,name,size,archived) VALUES(990001,1,'Synthetic XL','xl',0)").run();await db.prepare("INSERT INTO dog_breeds(id,name_th,name_en,size,updated_at) VALUES('xl-native','ทดสอบ XL','Synthetic XL','xl',?)").bind(now.toISOString()).run();
 const plan=await savePlan(db,{planId:null,code:'NATIVE-XL-45',expectedRevision:0,config:{...initialPlan(),credit_units:180,discount_bps:2500,validity_months:18,policy_version:policy.version,pricing_mode:'automatic'},key:key(),reason:'Synthetic XL 45-day 18-month offer'},actor,now);assert.equal(plan.status,'saved');await savePrice(db,{planId:plan.planId,planVersionId:plan.id,expectedRevision:1,effectiveAt:null,key:key(),reason:'Synthetic XL price'},actor,now);
 const input={planId:plan.planId,customerId:1,size:'xl',dogIds:[990001]},q=await quoteSale(db,input,actor,now);assert.equal(q.snapshot.paid_cents,2700000);assert.equal(q.snapshot.validity_months,18);assert.equal(q.snapshot.last_valid_day,'2028-06-10');assert(!q.blockers.includes('validity_rule_approval_required'));
 const pay={...input,key:key(),quoteHash:q.quote_hash,paidCents:q.snapshot.paid_cents,paymentMethod:'transfer',reference:'SYNTHETIC-ONLY',reason:'Synthetic native XL test, no real payment',acceptance:{confirmed:true,channel:'document',evidence:'Synthetic acceptance only',acceptedAt:now.toISOString()}},saved=await recordPaidSale(db,pay,actor,now);assert.equal(saved.status,'saved');assert.equal((await recordPaidSale(db,pay,actor,now)).replayed,true);
 const actual=await db.prepare('SELECT size,expires_at,snapshot FROM stay_passes WHERE id=?').bind(saved.passId).first();assert.equal(actual.size,'xl');assert.equal(JSON.parse(actual.snapshot).validity_months,18);assert.equal((await catalog(db,now)).summaries.find(p=>p.plan_id===plan.planId).sold,1);assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
 console.log('Native D1 XL/months passed: migration replay and existing rows preserved; XL breed and 18-month paid pass; exact advertised price, immutable snapshot, replay once and clean foreign keys. Synthetic only.');
}finally{await mf.dispose();}
