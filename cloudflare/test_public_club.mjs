import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFile} from 'node:fs/promises';
import {publicClubData,publicClubPage,clubFiles} from './public_club.mjs';import {customerSiteRoute} from './customer_site.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(await readFile(process.argv[2],'utf8'));let reads=0;
const db={prepare(q){assert(!/\b(customers|dogs|appointments|care_share_links|rewards_memberships|family_profile_sessions)\b/i.test(q),'Homepage must not query customer records');let a=[];return{bind(...v){a=v;return this;},async first(){reads++;return sql.prepare(q).get(...a)||null;},async all(){reads++;return {results:sql.prepare(q).all(...a)};}};}};
const before=sql.prepare('SELECT total_changes() n').get().n,now=new Date('2026-12-03T12:30:00Z'),data=await publicClubData(db,now);
assert.equal(data.rewards.qualify,10000);assert.deepEqual(data.rewards.points,{small:15,medium:20,large:25});assert.equal(data.pass.days,15);assert.equal(data.pass.months,12);assert.equal(data.pass.discount,15);assert.equal(data.pass.prices.small,510000);assert.equal(reads,3);
for(const lang of ['th','en']){
 const res=publicClubPage(data,{lang,preview:true}),html=await res.text();assert.equal(res.status,200);assert(res.headers.get('X-Robots-Tag').includes('noindex'));assert(html.includes('lang="'+lang+'"'));
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1);assert(html.includes('10,000'));assert(!/aggregateRating|reviewCount|ratingValue/.test(html));assert(!/href="\/updates\/|href="\/family\/[A-Za-z0-9_-]{43}/.test(html));assert(!html.includes('แสตมป์'));assert(!html.includes('19.25'));assert(html.includes('tel:0814266241'));assert(html.includes('https://lin.ee/VPgBsN3'));assert(html.includes('https://maps.app.goo.gl/AAUfdD16iwSJG1Nb7'));assert(html.includes('https://www.facebook.com/LittlePawsHomestay'));
 const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));for(const m of html.matchAll(/href="#([^"]+)"/g))assert(ids.has(m[1]),m[1]);
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);assert.equal(schema.name,'Little Paws Homestay Phuket');assert(!schema.review);
 assert(/fetchpriority="high" loading="eager"/.test(html));assert(html.includes('srcset='));assert(html.includes('loading="lazy"'));assert(html.includes('/book?lang='+lang));assert(html.includes('/login?lang='+lang));assert(html.includes('/book/new?lang='+lang));
}
assert.equal(sql.prepare('SELECT total_changes() n').get().n,before);
// Price display follows central pricing configuration, not a second price list.
sql.prepare("UPDATE system_settings SET value=? WHERE key='rates'").run(JSON.stringify({...data.rates,overnight:{small:451,medium:551,large:651}}));const changed=await publicClubData(db,now);assert.equal(changed.rates.overnight.small,451);
const fallback=await publicClubData({prepare(){throw Error('Database unavailable');}},now);assert.equal(fallback.pass,null);assert.equal(fallback.rates,null);assert.equal((await publicClubPage(fallback).text()).includes('Little Paws'),true);
let key=null;const media={async get(k){key=k;return {body:'safe css'};}};let r=await customerSiteRoute(new Request('https://test/site/private-club/club.css'),{MEDIA:media});assert.equal(r.status,200);assert.equal(key,'public-site/private-club/v1/club.css');key=null;r=await customerSiteRoute(new Request('https://test/site/private-club/../../private.jpg'),{MEDIA:media});assert.equal(r.status,404);assert.equal(key,null);assert(!clubFiles.has('originals/7-Photo-7.jpg'));
let assetPath=null;
const staticEnv={PUBLIC_SITE_ASSETS:{async fetch(req){assetPath=new URL(req.url).pathname;return new Response('public css',{headers:{'Content-Type':'text/css'}});}},MEDIA:{get(){throw Error('Public static assets must not read customer media');}}};
r=await customerSiteRoute(new Request('https://test/site/private-club/club.css?v=version'),staticEnv);assert.equal(r.status,200);assert.equal(assetPath,'/club.css');assert.equal(r.headers.get('Content-Type'),'text/css');
assetPath=null;r=await customerSiteRoute(new Request('https://test/site/private-club/private.png'),staticEnv);assert.equal(r.status,404);assert.equal(assetPath,null);
const production=publicClubPage(data,{lang:'en'});assert(!production.headers.get('X-Robots-Tag')?.includes('noindex'));assert((await production.text()).includes('content="index,follow"'));
console.log('Public homepage passed: central current configuration, no customer queries/writes, TH/EN, anchors and SEO, no invented reviews, private asset allowlist, Static Assets routing, production indexing, image loading, existing booking/auth links and missing-data fallback.');
