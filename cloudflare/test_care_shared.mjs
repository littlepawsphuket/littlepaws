import assert from 'node:assert/strict';
import {bulkFixture} from './test_care_batch.mjs';
import {writeCareEvent} from './care_staff.mjs';
const {db,sqlite,media,objects,actor}=bulkFixture;
const rows=sqlite.prepare('SELECT * FROM care_events ORDER BY id').all();
assert.equal(objects.size,3);
for(const row of rows){
 const result=await writeCareEvent(db,media,row.stay_id,row.dog_id,{action:'remove-event',eventId:row.id,revision:row.cloud_revision},actor);
 assert.equal(result,'saved');
 for(const key of objects.keys()){
  assert.ok(sqlite.prepare('SELECT 1 FROM care_photos WHERE object_key=? UNION ALL SELECT 1 FROM care_videos WHERE object_key=? OR poster_key=?').get(key,key,key));
 }
 for(const {key} of sqlite.prepare('SELECT object_key AS key FROM care_photos UNION SELECT object_key FROM care_videos UNION SELECT poster_key FROM care_videos').all())assert.ok(objects.has(key));
}
assert.equal(objects.size,0);
console.log('Shared media retained until final reference, then removed.');
