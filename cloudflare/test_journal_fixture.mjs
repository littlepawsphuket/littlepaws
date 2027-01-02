import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
export async function journalFixture(){
const sql=new DatabaseSync(':memory:');sql.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE app_users(id INTEGER PRIMARY KEY);
CREATE TABLE customers(id INTEGER PRIMARY KEY,name);INSERT INTO customers VALUES(1,'Demo family'),(2,'Other family');
CREATE TABLE dogs(id INTEGER PRIMARY KEY,name,customer_id);INSERT INTO dogs VALUES(1,'Mali',1),(2,'Other dog',2);
CREATE TABLE stays(id INTEGER PRIMARY KEY,status,cancelled_at,actual_checkout_at,customer_id,checkin,checkout);INSERT INTO stays VALUES(1,'checked_in',NULL,NULL,1,'2026-12-03','2026-12-05'),(2,'completed',NULL,'2020-01-01',1,'2019-12-29','2020-01-01');
CREATE TABLE stay_dogs(stay_id,dog_id);INSERT INTO stay_dogs VALUES(1,1),(1,2),(2,1);
CREATE TABLE care_share_links(stay_id,dog_id,token,view_count INTEGER DEFAULT 0);INSERT INTO care_share_links VALUES(1,1,'${'a'.repeat(43)}',0),(2,1,'${'b'.repeat(43)}',0);
CREATE TABLE system_settings(key PRIMARY KEY,value);INSERT INTO system_settings VALUES('theme','"classic"');
CREATE TABLE dog_photos(dog_id,object_key);
CREATE TABLE care_events(id INTEGER PRIMARY KEY,stay_id,dog_id,customer_visible,kind,activity_label,recorded_at,note);INSERT INTO care_events VALUES(1,1,1,1,'food','ทานอาหาร','2026-12-03T08:00:00+07:00','Breakfast update'),(2,1,1,1,'play','เล่น','2026-12-04T10:00:00+07:00','Exact care note <script>bad</script>'),(3,1,1,0,'food','Hidden','2026-12-04T11:00:00+07:00','PRIVATE NOTE'),(4,1,2,1,'play','Other','2026-12-04T12:00:00+07:00','OTHER DOG');
CREATE TABLE care_photos(id INTEGER PRIMARY KEY,event_id REFERENCES care_events(id),object_key);INSERT INTO care_photos VALUES(1,1,'care/1.jpg'),(2,2,'care/2.jpg'),(3,2,'care/3.jpg'),(4,3,'care/4.jpg'),(5,4,'care/5.jpg');
CREATE TABLE family_photo_favorites(customer_id INTEGER,photo_id INTEGER REFERENCES care_photos(id),created_at TEXT,PRIMARY KEY(customer_id,photo_id));`);
sql.exec(await readFile(new URL('./care_interactions.sql',import.meta.url),'utf8'));
const db={prepare(q){let args=[];const o={bind(...a){args=a;return o;},async first(){return sql.prepare(q).get(...args);},async all(){return {results:sql.prepare(q).all(...args)};},async run(){const r=sql.prepare(q).run(...args);return {meta:{changes:r.changes}};}};return o;},async batch(a){return Promise.all(a.map(s=>s.all()));}};
return {sql,db};
}
