import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fixtureSql,repositoryTests} from './test_rewards.mjs';
const {Miniflare,convertV4MiniflareOptions}=await import(process.env.REWARDS_MINIFLARE_MODULE||'miniflare');
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'rewards-local-test',modules:true,script:"export default {fetch(){return new Response('Synthetic local Rewards test')}}",compatibilityDate:'2026-11-01',d1Databases:['DB']}]}));
const split=sql=>JSON.parse(execFileSync('python3',['-c',"import sqlite3,json,sys; out=[]; buf='';\nfor ch in sys.stdin.read():\n buf+=ch\n if ch==';' and sqlite3.complete_statement(buf): out.append(buf); buf=''\nassert not buf.strip(); print(json.dumps(out))"],{input:sql,encoding:'utf8'}));
try{const db=await mf.getD1Database('DB');const migration=await readFile(new URL('./migrations/001_foundation.sql',import.meta.url),'utf8');for(const sql of [fixtureSql,migration,migration,await readFile(new URL('./migrations/002_membership_periods.sql',import.meta.url),'utf8')])for(const statement of split(sql))await db.prepare(statement).run();
 await repositoryTests(db,async enabled=>db.prepare(enabled?"CREATE TRIGGER fail_rewards_audit BEFORE INSERT ON rewards_audit_logs BEGIN SELECT RAISE(ABORT,'simulated_audit_failure');END;":'DROP TRIGGER fail_rewards_audit').run());
 console.log('Rewards local Cloudflare D1/workerd passed: repeatable migration, real batch atomicity, concurrency, immutable ledger and privacy. No remote resources used.');
}finally{await mf.dispose();}
