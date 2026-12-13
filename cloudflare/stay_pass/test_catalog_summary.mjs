import assert from 'node:assert/strict';
import {packageSummaries} from './catalog_summary.mjs';
import {initialPlan,pricePreview} from './pricing.mjs';
import {catalog} from './repository.mjs';
import {quoteSale} from './sales.mjs';
import {db,sqlite,actor} from './test_foundation.mjs';
const now=new Date('2026-12-11T05:00:00Z'),config=initialPlan(),newConfig={...config,sales_limit:100};
const c={plans:[{id:'plan'}],versions:[{id:'future',plan_id:'plan',config:newConfig},{id:'current',plan_id:'plan',config}],prices:[{id:'later',plan_id:'plan',plan_version_id:'future',effective_at:'2027-01-01T00:00:00Z'},{id:'now',plan_id:'plan',plan_version_id:'current',effective_at:'2026-01-01T00:00:00Z'}],policies:[{version:config.policy_version,status:'approved'}]};
let [s]=packageSummaries(c,[{plan_id:'plan',sold:3,buyers:2}],[],[{plan_id:'plan',pending:5}],now);
assert.equal(s.sales_limit,10);assert.equal(s.remaining_capacity,7);assert.equal(s.sellable_now,7);assert.equal(s.pending,5);assert.equal(s.buyers,2);assert.equal(s.unpublished_changes,true);
[s]=packageSummaries(c,[{plan_id:'plan',sold:11,buyers:4}],[],[],now);assert.equal(s.remaining_capacity,0);assert.ok(s.blockers.includes('sold_out'));
for(const w of [{enabled:0},{enabled:1,starts_at:'2027-01-01T00:00:00Z'},{enabled:1,ends_at:now.toISOString()}]){[s]=packageSummaries(c,[{plan_id:'plan',sold:3}],[{plan_id:'plan',...w}],[],now);assert.equal(s.sellable_now,0);assert.equal(s.remaining_capacity,7);}
[s]=packageSummaries({...c,prices:[]},[],[],[],now);assert.equal(s.remaining_capacity,null);assert.equal(s.sellable_now,0);
[s]=packageSummaries({...c,policies:[{version:config.policy_version,status:'draft'}]},[],[],[],now);assert.equal(s.sellable_now,0);
const changes=sqlite.prepare('SELECT total_changes() n').get().n,actual=await catalog(db,now);assert.equal(sqlite.prepare('SELECT total_changes() n').get().n,changes,'Catalog is read-only');
for(const summary of actual.summaries){const q=await quoteSale(db,{planId:summary.plan_id,customerId:1,size:'small',dogIds:[1]},actor,now);assert.equal(summary.sold,q.paid_sales_recorded,'Counts match the authoritative sale quote, not all passes or drafts');assert.equal(summary.sales_limit,q.sales_limit,'Limit uses effective price config');}
console.log('Catalog summary passed: paid-sale parity, effective vs future versions, customers vs passes, pending drafts, windows, sold-out clamp and read-only queries.');
