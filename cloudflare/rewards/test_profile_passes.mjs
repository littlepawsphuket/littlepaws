import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {db,sqlite,actor,now,bookingPass} from '../stay_pass/test_foundation.mjs';
import {enrollMember} from './repository.mjs';
import {familyProfileSection} from './profile_data.mjs';
import {balances} from '../stay_pass/credits.mjs';
for(const name of ['001_foundation.sql','002_membership_periods.sql'])sqlite.exec(await readFile(new URL('./migrations/'+name,import.meta.url),'utf8'));
await enrollMember(db,1,actor,now);await enrollMember(db,2,actor,now);
const env={DB:db,FAMILY_PROFILE_SECRET:'synthetic-family-pass-read-test-secret-only'},session={customer_id:1,access_id:'synthetic-family',settings:{passes:true}},before=sqlite.prepare('SELECT total_changes() n').get().n;
const result=await familyProfileSection(env,session,'passes',{now});assert.equal(result.status,'ready');assert(result.passes.length>0);
const source=sqlite.prepare('SELECT pass_number FROM stay_passes WHERE id=?').get(bookingPass),pass=result.passes.find(p=>p.number===source.pass_number);assert(pass);const balance=await balances(db,bookingPass);assert.equal(pass.remaining_units,balance.remaining_units);assert.equal(pass.available_units,balance.available_units);assert(pass.terms.th);assert(pass.terms.en);
for(const item of result.passes){assert(!Object.hasOwn(item,'id'));assert(!Object.hasOwn(item,'snapshot'));assert(!Object.hasOwn(item,'price_cents'));}
const other=await familyProfileSection(env,{...session,customer_id:2},'passes',{now});assert(!other.passes.some(p=>p.number===pass.number));
assert.equal(sqlite.prepare('SELECT total_changes() n').get().n,before);
console.log('Family Profile Stay Pass integration passed: original ledger balances, original accepted policy, owned passes only, no money/internal IDs, read-only totals.');
