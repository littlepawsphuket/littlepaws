import assert from 'node:assert/strict';
import staff from './staff.mjs';
import {db,sqlite} from './test_customer_directory.mjs';

sqlite.exec(`
  ALTER TABLE customers ADD COLUMN line_id;
  ALTER TABLE customers ADD COLUMN emergency_address;
  ALTER TABLE dogs ADD COLUMN note;
  ALTER TABLE dogs ADD COLUMN profile;
  INSERT INTO dogs(id,customer_id,name,size,archived) VALUES (99,1,'Hidden','small',1);
  INSERT INTO dog_photos(dog_id) VALUES(1);
  UPDATE customers SET line_id='family', emergency_address='Example' WHERE id=1;
  UPDATE customers SET archived=1 WHERE id=2;
  CREATE TABLE app_users(id PRIMARY KEY,display_name,is_admin,session_version,needs_password,active);
  INSERT INTO app_users VALUES(1,'Staff',0,1,0,1);
  CREATE TABLE staff_access_identities(user_id,email);
  INSERT INTO staff_access_identities VALUES(1,'staff@example.test');
`);
const ctx={access:{aud:'picker',getIdentity:async()=>({email:'staff@example.test'})}};
const env={DB:db,ACCESS_AUDIENCE:'picker',REWARDS_ENVIRONMENT:'production',REWARDS_ENABLED:'1'};
const get=(suffix,context=ctx)=>staff.fetch(new Request('https://staff.example.test/api/customers'+suffix),env,context);
const prepared=[];
const prepare=db.prepare.bind(db);
db.prepare=sql=>{prepared.push(sql);return prepare(sql);};
assert.equal((await get('/1?view=booking',{})).status,403);
for(const q of ['มะลิ','0800000001']){
  const {customers}=await (await get('?view=booking&q='+encodeURIComponent(q))).json();
  assert.deepEqual(customers,[{id:1,name:'ครอบครัวตัวอย่าง 01'}]);
}
assert.deepEqual((await (await get('?view=booking&q=Hidden')).json()).customers,[]);
const data=await (await get('/1?view=booking')).json();
assert.deepEqual(data.customer,{id:1,owner_phone:'0800000001',line_id:'family',emergency_address:'Example'});
assert.deepEqual(data.dogs,[{id:1,name:'น้องมะลิ',size:'xl',has_photo:1,note:null,profile:null}]);
assert.deepEqual(Object.keys(data).sort(),['customer','dogs']);
assert.equal((await get('/2?view=booking')).status,404);
assert.deepEqual((await (await get('/3?view=booking')).json()).dogs,[]);
assert(!prepared.some(sql=>/\b(stays|transactions|appointments|rewards_memberships|stay_passes)\b/i.test(sql)));
console.log('Booking picker passed: staff authorization, search, active dogs, photos and no history or rewards queries.');
