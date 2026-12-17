import assert from 'node:assert/strict';
import {env,sql} from './test_timeline_journal.mjs';
import {timelinePersonalContext,timelineMemorySummary} from './timeline_personal.mjs';
sql.exec(`INSERT INTO care_events VALUES
(90,2,1,1,'food','Meal','2019-12-30','Meal'),
(91,2,1,0,'food','Hidden','2019-12-30','Hidden'),
(92,2,1,1,'custom','เดินเล่นในสวน','2019-12-30','Walk'),
(93,2,2,1,'food','Other dog','2019-12-30','Other'),
(94,2,1,1,'food','Dinner','2019-12-30','Dinner');
INSERT INTO care_photos VALUES(90,90,'a'),(91,90,'b'),(92,91,'c'),(93,93,'d');
INSERT INTO care_photo_hearts VALUES(90,'now'),(91,'now'),(92,'now'),(93,'now');`);
const link={stay_id:1,dog_id:1,customer_id:1,dog_customer_id:1,status:'checked_in',checkin:'2026-12-03'};
let ctx=await timelinePersonalContext(env.DB,link,'2026-12-04');
assert.equal(ctx.previous.activities.find(x=>x.type==='food').count,2);
assert.equal(ctx.previous.activities.find(x=>x.type==='walk').count,1);
assert.equal(ctx.previous.hearts,2); // Missing legacy video tables supported; hidden/other dog excluded.
sql.exec(`CREATE TABLE care_videos(id INTEGER PRIMARY KEY,event_id); CREATE TABLE care_video_hearts(video_id INTEGER PRIMARY KEY,created_at);
INSERT INTO care_videos VALUES(90,90),(91,91),(92,93);INSERT INTO care_video_hearts VALUES(90,'now'),(91,'now'),(92,'now');`);
ctx=await timelinePersonalContext(env.DB,link,'2026-12-04');assert.equal(ctx.previous.hearts,3);
sql.exec('DELETE FROM care_photo_hearts WHERE photo_id=90');
assert.equal((await timelinePersonalContext(env.DB,link,'')).previous.hearts,2);
for(const lang of ['th','en']){const markup=timelineMemorySummary(ctx.previous,lang);assert(markup.includes(lang==='th'?'มื้อ':'meals'));assert(markup.includes(lang==='th'?'หัวใจจากผู้ปกครอง':'Love from your family'));assert(!markup.includes('Hidden'));}
assert(timelineMemorySummary({activities:[],hearts:0}).includes('0'));
assert(timelineMemorySummary({activities:[{type:'custom',label:'<script>',count:1}],hearts:0}).includes('&lt;script&gt;'));
sql.exec("UPDATE stays SET customer_id=2 WHERE id=2");assert.equal((await timelinePersonalContext(env.DB,link,'')).previous,null);
console.log('Previous stay summary passed: event counts independent of photo count, custom walk grouping, photo/video hearts, removed hearts, hidden/other dog/family isolation, legacy video tables, zero hearts, TH/EN and escaping.');
