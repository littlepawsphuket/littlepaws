import assert from 'node:assert/strict';
import {sql} from './test_financial_reports.mjs';
import './test_business_reports.mjs';
import {businessNames} from './business_reports.mjs';
import {makeReport,reportFilters} from './reports.mjs';
import {recordDesk,reviewAlert} from './business_tracking.mjs';
import timeline from './timeline.mjs';
import staff from './staff.mjs';
const {Miniflare,convertV4MiniflareOptions}=await import(process.env.REWARDS_MINIFLARE_MODULE||'miniflare');
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{
 name:'business-test',modules:true,script:'export default {fetch(){return new Response("synthetic");}}',
 compatibilityDate:'2026-11-17',d1Databases:['DB']
}]}));
try{
  const db=await mf.getD1Database('DB');
  for(const table of sql.prepare("SELECT name,sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid").all()){
    await db.prepare(table.sql).run();
    for(const row of sql.prepare('SELECT * FROM "'+table.name+'"').all()){
      const values=Object.values(row);
      await db.prepare('INSERT INTO "'+table.name+'" VALUES('+values.map(()=>'?').join(',')+')').bind(...values).run();
    }
  }
  const actor={id:1,email:'admin@example.test'};
  const options={...reportFilters(new URLSearchParams({start:'2026-12-01',end:'2026-12-31'}),new Date('2026-12-21T05:00Z')),actor};
  for(const name of Object.keys(businessNames)){
    const report=await makeReport(db,name,options);
    assert.equal(report.summary.length,4,name);
  }
  await recordDesk(db,'out',1,actor);
  await recordDesk(db,'out',1,actor);
  assert.equal((await db.prepare("SELECT sum(n) n FROM business_staff_events WHERE kind='out'").first()).n,1);
  assert.equal(await reviewAlert(db,'bad',actor),false);
  const review=(who,origin)=>staff.fetch(new Request('https://staff.example.test/api/reports/alerts?review=pass-a',
    {method:'POST',headers:{Origin:origin}}),{DB:db,ACCESS_AUDIENCE:'reports'},{access:{aud:'reports',getIdentity:async()=>({email:who+'@example.test'})}});
  assert.equal((await review('staff','https://staff.example.test')).status,403);
  assert.equal((await review('admin','https://other.test')).status,403);
  assert.equal((await review('admin','https://staff.example.test')).status,200);
  await reviewAlert(db,'pass-a',actor);
  assert.equal((await db.prepare('SELECT count(*) n FROM business_alert_reviews').first()).n,1);
  const token='f'.repeat(43),origin='https://example.test';
  await db.prepare('ALTER TABLE care_share_links ADD COLUMN token').run();
  await db.prepare('UPDATE care_share_links SET token=?').bind(token).run();
  const click=(header=origin)=>timeline.fetch(new Request(origin+'/updates/'+token+'/count/review',{method:'POST',headers:{Origin:header}}),{DB:db});
  assert.equal((await click('https://other.test')).status,404);
  await click();
  assert.equal(await db.prepare("SELECT n FROM business_timeline_daily WHERE kind='review'").first(),null);
  await db.prepare("UPDATE stays SET status='checked_in' WHERE id=1").run();
  assert.equal((await click()).status,204);
  assert.equal((await db.prepare("SELECT n FROM business_timeline_daily WHERE kind='review'").first()).n,1);
  console.log('D1 · all reports, idempotent reviews, active-link restrictions and counters passed');
}finally{await mf.dispose()}
