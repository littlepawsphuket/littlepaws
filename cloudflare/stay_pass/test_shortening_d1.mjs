import assert from 'node:assert/strict';
import {sqlite,actor,key} from './test_foundation.mjs';
import {fixture,clock} from './test_shortening.mjs';
import {quotePassShortening,confirmPassShortening} from './shortening.mjs';
import {quotePassExtension,confirmPassExtension} from './extensions.mjs';
import {quotePassCheckout,confirmPassCheckout} from './checkout.mjs';
const fresh=await fixture({quantity:5});
const {Miniflare,convertV4MiniflareOptions}=await import(process.env.REWARDS_MINIFLARE_MODULE||'miniflare');
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'stay-shortening-local',modules:true,script:'export default {fetch(){return new Response("synthetic");}}',compatibilityDate:'2026-11-17',d1Databases:['DB']}]}));
const quoted=name=>'"'+name.replaceAll('"','""')+'"';
try{const db=await mf.getD1Database('DB'),schema=sqlite.prepare("SELECT type,name,sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'").all();
 for(const row of schema.filter(s=>s.type==='table'))await db.prepare(row.sql).run();
 const seed=[db.prepare('PRAGMA defer_foreign_keys=ON')];
 for(const row of schema.filter(s=>s.type==='table'))for(const data of sqlite.prepare('SELECT * FROM '+quoted(row.name)).all()){const columns=Object.keys(data);seed.push(db.prepare('INSERT INTO '+quoted(row.name)+'('+columns.map(quoted).join(',')+') VALUES('+columns.map(()=>'?').join(',')+')').bind(...columns.map(c=>data[c])));}
 await db.batch(seed);for(const row of schema.filter(s=>s.type!=='table'))await db.prepare(row.sql).run();
 const input={stayId:fresh.stayId,checkout:'2027-08-03',checkoutTime:'14:00'},q=await quotePassShortening(db,input,actor,clock),form={...input,key:key(),quoteHash:q.quote_hash,reason:'Synthetic native planned return',confirmed:true};
 const replies=await Promise.all([confirmPassShortening(db,form,actor,clock),confirmPassShortening(db,form,actor,clock)]);assert(replies.every(r=>r.status==='saved'));assert.equal((await db.prepare('SELECT COUNT(*) n FROM stay_pass_stay_adjustments WHERE stay_id=?').bind(fresh.stayId).first()).n,1);assert.equal((await db.prepare('SELECT status FROM stays WHERE id=?').bind(fresh.stayId).first()).status,'checked_in');
 const extInput={stayId:fresh.stayId,checkout:'2027-08-04',checkoutTime:'14:00'},ext=await quotePassExtension(db,extInput,actor,clock);assert.equal((await confirmPassExtension(db,{...extInput,key:key(),quoteHash:ext.quote_hash,reason:'Native extension after shortened plan'},actor,clock)).status,'saved');
 const outInput={stayId:fresh.stayId,actualCheckoutAt:'2027-08-04T14:00:00+07:00'},end=new Date('2027-08-04T07:00:00Z'),out=await quotePassCheckout(db,outInput,actor,end);assert.equal(out.settlement.restored_units,0);assert.equal((await confirmPassCheckout(db,{...outInput,key:key(),quoteHash:out.quote_hash,reason:'Native final actual checkout',confirmed:true,amountCents:0,paymentDate:'2027-08-04',receivedTime:'14:00'},actor,end)).status,'completed');
 assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
 console.log('Native D1 shortening passed: exact snapshot restore, new triggers, concurrent one-time restoration, active stay retained, extension sequence after shortening and final checkout without duplicate return. Synthetic only.');
}finally{await mf.dispose();}
