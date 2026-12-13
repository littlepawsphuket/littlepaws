import assert from 'node:assert/strict';
import {env,sql} from './test_timeline_journal.mjs';
import worker from './timeline.mjs';
import {linkExpiryDisplay as display} from './link_expiry_display.mjs';

const root='https://timeline.example/updates/'+'a'.repeat(43);
const get=(suffix='')=>worker.fetch(new Request(root+suffix),env);
env.MEDIA={get:async key=>key==='care/1.jpg'?{body:new Uint8Array([1,2,3])}:null};
sql.exec("UPDATE stays SET status='completed',actual_checkout_at='2020-01-01' WHERE id=1");
assert.equal((await get()).status,404,'Default 48 hours still expires');
sql.exec("INSERT INTO system_settings(key,value) VALUES('care_link_hours','0')");
for(const lang of ['th','en']){
  const response=await get('?lang='+lang);
  assert.equal(response.status,200,'Zero allows old completed stays');
  const html=await response.text();
  assert(!/<footer>/.test(html),'No expiry footer for unlimited link');
  assert.equal((await get('/photos/1')).status,200);
  const reaction=await worker.fetch(new Request(root+'/interactions',{method:'POST',headers:{Origin:'https://timeline.example','Content-Type':'application/json'},body:JSON.stringify({action:'heart',eventId:1,photoId:1,liked:true})}),env);
  assert.equal(reaction.status,200,'Unlimited link still permits authorized reactions');
}
sql.exec("UPDATE stays SET cancelled_at='2026-01-01' WHERE id=1");
assert.equal((await get()).status,404,'Unlimited does not bypass cancellation');
sql.exec("UPDATE stays SET cancelled_at=NULL WHERE id=1;UPDATE system_settings SET value='48' WHERE key='care_link_hours'");
assert.equal((await get()).status,404,'Positive hours restore expiry enforcement');
sql.exec("UPDATE system_settings SET value='0' WHERE key='care_link_hours';DELETE FROM care_share_links WHERE stay_id=1 AND dog_id=1");
assert.equal((await get()).status,404,'Unlimited does not bypass revocation');
assert.equal((await get('/photos/1')).status,404);
assert.equal(display(0),'ลิงก์ไม่มีวันหมดอายุ');
assert.equal(display(0,'en'),'Link has no expiry.');
assert.match(display(48),/2 วัน/);
assert.match(display(12000),/ประมาณ 17 เดือน/);
console.log('Expiry passed: zero unlimited, footer hidden TH/EN, media and reactions authorized, positive hours/cancellation/revocation preserved, rounded display. Synthetic only.');
