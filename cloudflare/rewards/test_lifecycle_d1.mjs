import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
process.env.LIFECYCLE_D1_ONLY='1';
const {lifecycleTests}=await import('./test_lifecycle.mjs'),{fixtureSql}=await import('./test_rewards.mjs');
const {Miniflare,convertV4MiniflareOptions}=await import(process.env.REWARDS_MINIFLARE_MODULE||'miniflare');
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'rewards-expiry-local-test',modules:true,script:"export default {fetch(){return new Response('Synthetic expiry test')}}",compatibilityDate:'2026-11-17',d1Databases:['DB']}]}));
const split=sql=>JSON.parse(execFileSync('python3',['-c',"import sqlite3,json,sys; out=[]; buf='';\nfor ch in sys.stdin.read():\n buf+=ch\n if ch==';' and sqlite3.complete_statement(buf): out.append(buf); buf=''\nassert not buf.strip(); print(json.dumps(out))"],{input:sql,encoding:'utf8'}));
try{const db=await mf.getD1Database('DB');for(const sql of [fixtureSql,...await Promise.all(['001_foundation.sql','002_membership_periods.sql'].map(n=>readFile(new URL('./migrations/'+n,import.meta.url),'utf8')))])for(const statement of split(sql))await db.prepare(statement).run();await lifecycleTests(db);console.log('Stamp lifecycle passed on local Cloudflare D1: exact expiry, retry/concurrency, rollback, reminders and no cash mutation.');}finally{await mf.dispose();}
