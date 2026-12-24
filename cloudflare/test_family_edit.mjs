import assert from 'node:assert/strict';
import {bulkFixture} from './test_care_batch.mjs';
import {copyCareEvent} from './care_batch.mjs';
import {writeCareEvent} from './care_staff.mjs';
import {addCarePhoto,removeCarePhoto} from './care_media.mjs';
import {groupEvents} from './family_timeline.mjs';

const {db,sqlite,actor,media}=bulkFixture;
sqlite.exec("INSERT INTO dogs VALUES(4,1,'Sibling',0); INSERT INTO stay_dogs VALUES(1,4)");
const original={action:'add-event',activity:'food',day:'2026-01-01',time:'16:10',visible:true,note:'Dinner',key:'1'.repeat(32)};
const create=dog=>writeCareEvent(db,media,1,dog,original,actor);
const first=await create(1),solo=await create(4);
const form={action:'copy-event',key:original.key,source:{stayId:1,dogId:1,eventId:first.eventId,revision:first.revision}};
const sibling=await copyCareEvent(db,media,1,4,form,actor);
const other=await copyCareEvent(db,media,2,2,form,actor);
const row=id=>sqlite.prepare('SELECT * FROM care_events WHERE id=?').get(id);
const edit=(dog,event,note)=>writeCareEvent(db,media,1,dog,{...original,action:'edit-event',
  eventId:event.eventId,revision:event.revision,note,time:'16:15',activity:'walk',visible:false},actor);
sqlite.prepare("UPDATE care_events SET note='Previous difference' WHERE id=?").run(first.eventId);
const saved=await edit(4,sibling,'Updated');
assert.equal(saved.status,'saved');
assert.equal(await edit(1,first,'Stale'),'conflict');
const changed=await edit(1,{...first,revision:saved.revision},'New');
assert.equal(changed.status,'saved');
const pair=[first,sibling].map(e=>({...row(e.eventId),photos:[],videos:[]}));
assert.equal(groupEvents(pair).length,1);
for(const event of pair){
 assert.equal(event.note,'New');
 assert.equal(event.customer_visible,0);
 assert.equal(event.cloud_revision,changed.revision);
}
for(const event of [solo,other])assert.equal(row(event.eventId).note,'Dinner');
const jpeg=Uint8Array.from([255,216,255,192,0,17,8,0,4,0,4,3,1,17,0,2,17,0,3,17,0,255,217]);
const scope={stayId:1,dogId:4,eventId:sibling.eventId};
const storage={...media,async put(){}};
const upload=()=>addCarePhoto(db,storage,scope,actor,jpeg,changed.revision,'f'.repeat(32));
assert.equal(await upload(),'saved');
assert.equal(await upload(),'saved');
const photos=()=>sqlite.prepare('SELECT * FROM care_photos WHERE event_id IN (?,?) ORDER BY event_id').all(first.eventId,sibling.eventId);
const files=photos();
assert.equal(files.length,2);
assert.equal(files[0].object_key,files[1].object_key);
assert.equal(await removeCarePhoto(db,storage,{...scope,photoId:files[1].id},actor,{key:files[1].object_key,revision:changed.revision}),'saved');
assert.equal(photos().length,0);
console.log('Family edit passed');
