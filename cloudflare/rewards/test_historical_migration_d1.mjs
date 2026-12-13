import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
process.env.MIGRATION_D1_ONLY='1';
const {migrationFixtureSql,migrationTests}=await import('./test_historical_migration.mjs');
const {Miniflare,convertV4MiniflareOptions}=await import(process.env.REWARDS_MINIFLARE_MODULE||'miniflare');
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'rewards-migration-local-test',modules:true,script:"export default {fetch(){return new Response('Synthetic migration test only')}}",compatibilityDate:'2026-11-17',d1Databases:['DB']}]}));
const split=sql=>JSON.parse(execFileSync('python3',['-c',"import sqlite3,json,sys; out=[]; buf='';\nfor ch in sys.stdin.read():\n buf+=ch\n if ch==';' and sqlite3.complete_statement(buf): out.append(buf); buf=''\nassert not buf.strip(); print(json.dumps(out))"],{input:sql,encoding:'utf8'}));
try{const db=await mf.getD1Database('DB');for(const sql of [migrationFixtureSql,...await Promise.all(['001_foundation.sql','002_membership_periods.sql','003_service_earning.sql','005_historical_migration.sql'].map(n=>readFile(new URL('./migrations/'+n,import.meta.url),'utf8')))])for(const stmt of split(sql))await db.prepare(stmt).run();await migrationTests(db);console.log('Approved migration passed on local Cloudflare D1: resumable atomic import, no duplicate cash/stamps, original tables, null-revision booking continuation and VIP year opening/reset.');}finally{await mf.dispose();}
