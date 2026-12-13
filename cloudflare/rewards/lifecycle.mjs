import {requireAdmin,walletLots} from './repository.mjs';
import {membershipView} from './membership.mjs';
import {adminGuard,actorArgs,digest} from '../stay_pass/repository.mjs';
import {thaiDay} from '../stay_pass/rules.mjs';
import {integer,instant} from './rules.mjs';

// One immutable expiration per batch ledger state, including restored expired points. A member revision and
// the exact batch balance are checked again inside the atomic D1 batch.
export async function expireStampBatch(db,batchId,actor,now=new Date()){
 await requireAdmin(db,actor);const at=instant(now.toISOString());
 const batch=await db.prepare(`SELECT b.*,m.revision,(SELECT COUNT(*) FROM rewards_stamp_transactions WHERE batch_id=b.id) ledger_count,COALESCE((SELECT SUM(delta_units) FROM rewards_stamp_transactions WHERE batch_id=b.id),0) units
  FROM rewards_stamp_batches b JOIN rewards_memberships m ON m.id=b.member_id WHERE b.id=?`).bind(batchId).first();
 if(!batch||batch.expires_at>at||batch.units<=0)return {status:'unchanged'};
 const op=crypto.randomUUID(),key='stamp-expire:'+batch.id+':'+batch.ledger_count,hash=await digest({batch_id:batch.id,expires_at:batch.expires_at,ledger_count:batch.ledger_count}),before=batch.units;
 const result=await db.batch([
  db.prepare(`INSERT INTO rewards_operations(id,member_id,request_key,request_hash,kind,expected_revision,actor_id,recorded_at,reason)
   SELECT ?,m.id,?,?,'stamp_expiration',m.revision,?,?,? FROM rewards_memberships m JOIN rewards_stamp_batches b ON b.member_id=m.id
   WHERE b.id=? AND m.revision=? AND b.expires_at<=? AND (SELECT SUM(delta_units) FROM rewards_stamp_transactions WHERE batch_id=b.id)=?
   AND NOT EXISTS(SELECT 1 FROM rewards_operations WHERE request_key=?) AND ${adminGuard}`)
   .bind(op,key,hash,actor.id,at,'Original stamp batch reached its recorded expiry',batch.id,batch.revision,at,before,key,...actorArgs(actor)),
  db.prepare(`INSERT INTO rewards_stamp_transactions(id,operation_id,batch_id,kind,delta_units,reference)
   SELECT ?,id,?,'expire',?,? FROM rewards_operations WHERE id=?`).bind(crypto.randomUUID(),batch.id,-before,key,op),
  db.prepare(`INSERT INTO rewards_audit_logs(id,operation_id,member_id,action,reason,actor_id,recorded_at,before_data,after_data)
   SELECT ?,id,member_id,kind,reason,actor_id,recorded_at,?,? FROM rewards_operations WHERE id=?`)
   .bind(crypto.randomUUID(),JSON.stringify({batch_id:batch.id,batch_units:before}),JSON.stringify({batch_id:batch.id,batch_units:0,expired_units:before}),op),
  db.prepare(`INSERT INTO rewards_notifications(id,member_id,event_key,kind,payload,recorded_at)
   SELECT ?,member_id,?,'stamp_expired',?,recorded_at FROM rewards_operations WHERE id=?`)
   .bind(crypto.randomUUID(),key,JSON.stringify({units:before,expires_at:batch.expires_at}),op)
 ]);
 return {status:result[0].meta.changes?'saved':'unchanged',expired_units:result[0].meta.changes?before:0};
}
const daysBetween=(a,b)=>(Date.parse(thaiDay(b)+'T00:00:00Z')-Date.parse(thaiDay(a)+'T00:00:00Z'))/86400000;
async function reminder(db,memberId,key,kind,payload,actor,at){
 const result=await db.prepare(`INSERT OR IGNORE INTO rewards_notifications(id,member_id,event_key,kind,payload,recorded_at)
  SELECT ?,?,?,?, ?,? WHERE ${adminGuard}`).bind(crypto.randomUUID(),memberId,key,kind,JSON.stringify(payload),at,...actorArgs(actor)).run();return result.meta.changes;
}
export async function processStampLifecycle(db,actor,{now=new Date(),limit=100}={}){
 await requireAdmin(db,actor);integer(limit,1,200);const at=instant(now.toISOString());let expired=0,notified=0,conflicts=0;
 const due=(await db.prepare(`SELECT b.id FROM rewards_stamp_batches b JOIN rewards_stamp_transactions t ON t.batch_id=b.id
  WHERE b.expires_at<=? GROUP BY b.id HAVING SUM(t.delta_units)>0 ORDER BY b.expires_at,b.id LIMIT ?`).bind(at,limit).all()).results;
 for(const row of due){try{const r=await expireStampBatch(db,row.id,actor,now);if(r.status==='saved')expired++;}catch(e){if(/rewards_conflict|UNIQUE/.test(e.message)){conflicts++;continue;}throw e;}}
 // Only still-live batches are considered. A repeat of the same reminder window
 // is deduplicated by original batch ID, original expiry and the threshold.
 const horizon=new Date(now.getTime()+31*86400000).toISOString();
 const lots=(await db.prepare(`SELECT b.id,b.member_id,b.expires_at FROM rewards_stamp_batches b
  WHERE b.earned_at<=? AND b.expires_at>? AND b.expires_at<=? AND (SELECT COALESCE(SUM(delta_units),0) FROM rewards_stamp_transactions WHERE batch_id=b.id)>0 AND NOT EXISTS(SELECT 1 FROM rewards_notifications n WHERE n.event_key='stamp-reminder:'||b.id||':'||b.expires_at||CASE WHEN julianday(date(b.expires_at,'+7 hours'))-julianday(date(?,'+7 hours'))<=7 THEN ':7' ELSE ':30' END)
  ORDER BY b.expires_at,b.id LIMIT ?`).bind(at,at,horizon,at,limit).all()).results;
 for(const lot of lots){const live=(await walletLots(db,lot.member_id,at)).find(b=>b.id===lot.id);if(!live)continue;const days=daysBetween(at,lot.expires_at);if(days>30)continue;const threshold=days<=7?7:30;
  notified+=await reminder(db,lot.member_id,`stamp-reminder:${lot.id}:${lot.expires_at}:${threshold}`,'stamp_expiring',{units:live.balance_units,expires_at:lot.expires_at,threshold_days:threshold},actor,at);
 }
 const members=(await db.prepare(`SELECT * FROM rewards_memberships WHERE tier='vip' AND vip_starts_at<=? AND vip_expires_at>? AND vip_expires_at<=?
  AND NOT EXISTS(SELECT 1 FROM rewards_notifications n WHERE n.event_key='vip-reminder:'||rewards_memberships.id||':'||vip_expires_at||CASE WHEN julianday(date(vip_expires_at,'+7 hours'))-julianday(date(?,'+7 hours'))<=7 THEN ':7' ELSE ':30' END)
  ORDER BY vip_expires_at,id LIMIT ?`).bind(at,at,horizon,at,limit).all()).results;
 for(const raw of members){const m=await membershipView(db,raw,at),days=daysBetween(at,m.vip_expires_at);if(m.tier!=='vip'||days>30)continue;const threshold=days<=7?7:30;
  notified+=await reminder(db,m.id,`vip-reminder:${m.id}:${m.vip_expires_at}:${threshold}`,'vip_expiring',{expires_at:m.vip_expires_at,threshold_days:threshold},actor,at);
 }
 return {status:'saved',expired_batches:expired,notifications_created:notified,conflicts};
}
export async function notificationList(db,actor){
 await requireAdmin(db,actor);const rows=(await db.prepare(`SELECT n.id,n.kind,n.payload,n.recorded_at,m.member_number,c.name FROM rewards_notifications n
  JOIN rewards_memberships m ON m.id=n.member_id JOIN customers c ON c.id=m.customer_id ORDER BY n.recorded_at DESC,n.rowid DESC LIMIT 100`).all()).results;
 return {status:'ready',notifications:rows.map(({payload,...row})=>({...row,payload:JSON.parse(payload)}))};
}
export function notificationMessage(row,lang='th'){
 const en=lang==='en',p=row.payload||{},expiry=p.expires_at||p.vip_expires_at,date=expiry?new Intl.DateTimeFormat(en?'en-GB':'th-TH',{timeZone:'Asia/Bangkok',dateStyle:'medium'}).format(new Date(Date.parse(expiry)-1)):null;
 const units=Number.isSafeInteger(p.units)?String(p.units/10000):'';
 const title={birthday_gift:en?`Little Paws Birthday Surprise for ${p.pet}. Please contact us to arrange your gift.`:`Little Paws Birthday Surprise สำหรับน้อง ${p.pet} ติดต่อร้านเพื่อนัดรับของขวัญได้เลยครับ`,refund_rewards:en?`Your Rewards balance has been updated following a confirmed refund. ${p.reversed_stamp_units/10000} points reversed.`:`อัปเดต Rewards หลังคืนเงินเรียบร้อย ย้อนคะแนน ${p.reversed_stamp_units/10000} คะแนน`,migration_vip:en?`Welcome to Paws VIP. Membership valid through ${date}.`:`ยินดีต้อนรับสู่ Paws VIP ใช้สิทธิ์ได้ถึง ${date}`,first_pass_vip:en?`Your first Stay Pass includes Paws VIP through ${date}.`:`Stay Pass ครั้งแรกของคุณได้รับ Paws VIP ถึง ${date}`,qualification:en?`You have qualified for Paws VIP through ${date}.`:`คุณได้รับสถานะ Paws VIP ถึง ${date}`,renewal:en?`Your Paws VIP membership has renewed through ${date}.`:`ต่ออายุ Paws VIP ให้แล้ว ใช้ได้ถึง ${date}`,downgrade:en?'Your membership is now Paws Member. Existing points keep their original expiry.':'สมาชิกปัจจุบันเป็น Paws Member คะแนนเดิมยังใช้ได้ตามวันหมดอายุเดิม',stamp_redeemed:en?`${units} points were redeemed for your booking.`:`ใช้คะแนน ${units} คะแนนแลกสิทธิ์พักฟรีแล้ว`,stamp_restored:en?`${units} points were returned. Original expiry or approved shop compensation applies.`:`คืนคะแนน ${units} คะแนนแล้ว ตามวันหมดอายุเดิมหรือสิทธิ์ชดเชยที่ร้านอนุมัติ`,stamp_earned:en?`${units} points were added to your Paws Points Wallet.`:`ได้รับคะแนน ${units} คะแนนใน Paws Points Wallet`,stamp_expired:en?`${units} points have expired.`:`คะแนน ${units} คะแนนหมดอายุแล้ว`,stamp_expiring:en?`${units} points are valid through ${date}.`:`คะแนน ${units} คะแนน ใช้ได้ถึง ${date}`,vip_expiring:en?`Your Paws VIP membership is valid through ${date}.`:`สมาชิก Paws VIP ใช้ได้ถึง ${date}`}[row.kind];
 if(!title)return null;return `${en?'Dear':'เรียน'} ${row.name}\n${row.member_number}\n${title}\n${en?'Please contact Little Paws to check your latest benefits.':'ติดต่อ Little Paws เพื่อตรวจสอบสิทธิ์ล่าสุดได้เลยครับ'}\nLittle Paws, Big Love.`;
}
