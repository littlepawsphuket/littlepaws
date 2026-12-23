import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFile} from 'node:fs/promises';import {publicClubData,publicClubPage,clubFiles} from './public_club.mjs';import {selectedReviews} from './public_home_content.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(await readFile(process.argv[2],'utf8'));const prices15={small:510000,medium:637500,large:765000,xl:1020000},prices45={small:1350000,medium:1687500,large:2025000,xl:2700000};
for(const [days,months,prices]of [[15,12,prices15],[45,18,prices45]]){const id='plan'+days,v='v'+days,at='2026-12-01T00:00:00.000Z';sql.prepare('INSERT INTO stay_pass_plans(id,code,revision,created_at,created_by) VALUES(?,?,1,?,1)').run(id,id,at);sql.prepare('INSERT INTO stay_pass_plan_versions(id,plan_id,version,plan_revision,config,reason,created_at,actor_id,request_key,request_hash) VALUES(?,?,1,1,?,?,?,1,?,?)').run(v,id,JSON.stringify({credit_units:days*4,validity_months:months,discount_bps:days===15?1500:2500}),'synthetic',at,'plan-key'+days,'hash');for(const [version,effective,mult]of [[1,'2026-12-01T00:00:00.000Z',1],[2,'2099-01-01T00:00:00.000Z',2]])sql.prepare('INSERT INTO stay_pass_price_versions(id,plan_id,plan_version_id,version,plan_revision,effective_at,prices,reason,created_at,actor_id,request_key,request_hash) VALUES(?,?,?,?,1,?,?,?, ?,1,?,?)').run('price'+days+'-'+version,id,v,version,effective,JSON.stringify(Object.fromEntries(Object.entries(prices).map(([k,v])=>[k,{sale_cents:v*mult}]))),'synthetic',at,'price-key'+days+'-'+version,'hash');}
sql.prepare("INSERT INTO system_settings(key,value) VALUES('rates',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(JSON.stringify({overnight:{small:400,medium:500,large:600,xl:800},daycare:{small:200,medium:250,large:300,xl:400},monthly:{small:8400,medium:10500,large:12600,xl:16800}}));
const queries=[],db={prepare(q){assert(!/\b(customers|dogs|appointments|care_share_links|family_profile_sessions)\b/i.test(q));queries.push(q);let args=[];return {bind(...a){args=a;return this;},async first(){return sql.prepare(q).get(...args)||null;},async all(){return {results:sql.prepare(q).all(...args)};}};}};const before=sql.prepare('SELECT total_changes() n').get().n,data=await publicClubData(db,new Date('2026-12-12T01:00:00Z'));assert.equal(data.packages.length,2);assert.equal(data.packages[1].days,45);assert.equal(data.packages[1].months,18);assert.deepEqual(data.packages[1].prices,prices45);assert.equal(data.rates.overnight.xl,800);assert.equal(data.rates.daycare.xl,400);assert.equal(data.rates.monthly.xl,16800);assert.equal(sql.prepare('SELECT total_changes() n').get().n,before);
for(const lang of ['th','en']){const html=await publicClubPage(data,{lang}).text();assert(html.includes('Signature Stay Pass 45'));assert(!html.includes('Stay Pass 60'));assert(html.includes('25%'));assert(html.includes('30%'));assert(html.includes('27,000'));assert(html.includes('16,875'));assert(html.includes('20,250'));assert(html.includes('13,500'));assert(html.includes('10,200'));assert(html.includes('16,800'));assert(html.includes('/demo/timeline?lang='+lang));assert(html.includes('id="thoughtful-care"'));assert(!html.includes('id="family-stories"'));assert(html.includes('id="guest-reviews"'));assert.equal((html.match(/class="home-review-card"/g)||[]).length,3);for(const review of selectedReviews.slice(0,3))assert(html.includes(review.name));assert(!/aggregateRating|ratingValue|reviewCount/.test(html));assert(!/href="\/updates\//.test(html));assert(html.includes('stories.css'));assert.equal((html.match(/id="stay-pass"/g)||[]).length,1);assert.equal((html.match(/<h3>Stay Pass 15 /g)||[]).length,1);assert.equal((html.match(/<figure class="public-pass-preview/g)||[]).length,2);assert.equal((html.match(/class="home-pass-shared"/g)||[]).length,1);const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));for(const m of html.matchAll(/href="#([^"]+)"/g))assert(ids.has(m[1]));}
assert(clubFiles.has('stories.css'));console.log('Public home passed: XL live central rates, effective 15/45-day prices, future-price exclusion, three featured supplied named review excerpts with curated attribution, four content sections, TH/EN and no private customer queries or invented aggregate ratings.');

for (const lang of ['th', 'en']) {
 const html = await publicClubPage(data, {lang}).text();
 const welcome = html.match(/<section class="hero"[^>]*>([\s\S]*?)<\/section>/)?.[1];
 assert(welcome);
 const slides = [...welcome.matchAll(/<img src="\/site\/private-club\/([^"]+)" alt="([^"]+)" ([^>]+)>/g)];
 assert.equal(slides.length, 4);
 assert.equal(new Set(slides.map(m => m[1])).size, 4);
 assert.match(slides[0][3], /fetchpriority="high" loading="eager"/);
 assert(slides.slice(1).every(m => m[3].includes('hidden loading="lazy"')));
 assert(slides.every(m => clubFiles.has(m[1]) && (lang === 'th') === /[ก-๙]/.test(m[2])));
 assert(welcome.includes('href="/book?lang=' + lang + '"'));
 for (const name of ['little-hosts', 'garden-sprig', 'paw-trail', 'home-sketch']) {
   assert(html.includes('<svg class="' + name + '"'));
 }
 const viewer = html.match(/<dialog class="tour-viewer"[\s\S]*?<\/dialog>/)?.[0];
 assert(viewer);
 const full = [...viewer.matchAll(/href="\/site\/private-club\/([^"]+\.webp)"/g)].map(match => match[1]);
 assert.equal(new Set(full).size, 11);
 assert(full.includes('garden-1280.webp'));
 assert.equal(full.filter(name => name.startsWith('tour-')).length, 10);
 assert(html.includes(lang === 'th' ? 'ดูภาพทั้งหมด 11 รูป' : 'View all 11 photos'));
 const thumbnails = [...viewer.matchAll(/loading="lazy"[^>]*src="\/site\/private-club\/([^"]+)" alt="[^"]+"/g)].map(match => match[1]);
 assert.equal(new Set(thumbnails).size, 11);
 for (const file of [...full, ...thumbnails, 'tour.js', 'tour.css']) {
   assert(clubFiles.has(file), file);
   const bytes = await readFile(new URL('../public-site/private-club/dist/' + file, import.meta.url));
   if (file.endsWith('.webp')) assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
 }
}
console.log('Home tour passed: 10 new photos and existing garden, thumbnails, captions and public assets.');
