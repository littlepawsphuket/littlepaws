import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
process.env.REDEMPTION_D1_ONLY='1';process.env.CANCELLATION_CASH_D1_ONLY='1';process.env.PARTIAL_CASH_D1_ONLY='1';
const {cashFixtureSql,partialCashTests}=await import('./test_partial_cash.mjs');
const {Miniflare,convertV4MiniflareOptions}=await import(process.env.REWARDS_MINIFLARE_MODULE||'miniflare');
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'rewards-partial-cash-test',modules:true,script:"export default {fetch(){return new Response('Synthetic redemption test only')}}",compatibilityDate:'2026-11-17',d1Databases:['DB']}]}));
const split=sql=>JSON.parse(execFileSync('python3',['-c',"import sqlite3,json,sys; out=[]; buf='';\nfor ch in sys.stdin.read():\n buf+=ch\n if ch==';' and sqlite3.complete_statement(buf): out.append(buf); buf=''\nassert not buf.strip(); print(json.dumps(out))"],{input:sql,encoding:'utf8'}));
try{const db=await mf.getD1Database('DB');for(const sql of [cashFixtureSql,...await Promise.all(['001_foundation.sql','002_membership_periods.sql','003_service_earning.sql','006_redemptions.sql','007_cancellation_cash.sql','008_partial_cash_handoff.sql'].map(n=>readFile(new URL('./migrations/'+n,import.meta.url),'utf8')))])for(const stmt of split(sql))await db.prepare(stmt).run();await partialCashTests(db);console.log('Partial refund/check-in passed on native local D1: atomic handoff, once-only existing cash, correct net balance and protected evidence.');}finally{await mf.dispose();}
