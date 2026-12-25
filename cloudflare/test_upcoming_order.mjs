import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {dashboardOverview} from './dashboard.mjs';

const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(process.argv[2],'utf8'));
sql.exec(`
 INSERT INTO customers(id,name) VALUES(1,'Alpha'),(2,'Zulu');
 INSERT INTO dogs(id,customer_id,name) VALUES(1,1,'A'),(2,2,'B'),(3,2,'C');
 INSERT INTO appointments(id,customer_id,checkin,checkout,charged_nights,status) VALUES
 (1,1,'2026-12-25','2026-12-26',1,'pending'),
 (2,1,'2026-12-26','2026-12-27',1,'pending'),
 (3,1,'2026-12-25','2026-12-26',1,'pending');
 INSERT INTO appointment_dogs(appointment_id,dog_id) VALUES(1,1),(2,1),(3,1);
 INSERT INTO boarding_charges(appointment_id,details) VALUES
 (1,'{"checkin_time":"09:00"}'),(2,'{"checkin_time":"07:00"}');
 INSERT INTO stays(id,customer_id,checkin,checkout,status,intake) VALUES
 (4,2,'2026-12-25','2026-12-26','booked','{"arrival_time":"08:00"}');
 INSERT INTO stays(id,customer_id,checkin,checkout,status,actual_checkin_at,intake) VALUES
 (5,1,'2020-01-01','2020-01-05','checked_in','2020-01-01T22:15:00Z','{"scheduled_pickup":{"day":"2020-01-04","time":"17:30"}}');
 INSERT INTO stay_dogs(stay_id,dog_id) VALUES(4,2),(4,3),(5,1);
`);
const db={
 prepare(query){
  const stmt=sql.prepare(query);
  return {bind:()=>stmt,first:()=>stmt.get(),all:()=>({results:stmt.all()})};
 },
 batch:stmts=>stmts.map(stmt=>({results:stmt.all()}))
};
const {current,upcoming}=await dashboardOverview(db,null,null,false);
assert.deepEqual(current.map(r=>[r.arrival_day,r.arrival_time,r.checkout,r.pickup_time]),[['2020-01-02','05:15','2020-01-04','17:30']]);
assert.deepEqual(upcoming.map(row=>[row.id,row.dog_id]),[[4,2],[4,3],[1,1],[3,1],[2,1]]);
console.log('Upcoming stays sorted by day and arrival time, missing times last within day');
