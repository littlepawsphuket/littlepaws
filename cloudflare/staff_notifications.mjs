import {authorizedStaff} from './stay_payments.mjs';

// The bell has its own visibility state. Never mutate the underlying work queues.
function inbox(actor){
 const bookings=actor.care_only?'':`
 UNION ALL SELECT 'booking:'||r.id,'booking',r.id FROM customer_booking_requests r
 WHERE r.status='awaiting_confirmation'
 UNION ALL SELECT 'intake:'||r.id,'intake',r.id FROM public_booking_intakes r
 WHERE r.status='awaiting_confirmation' AND r.converted_request_id IS NULL`;
 // Split the seven sources to stay within the D1 compound SELECT limit.
 return `WITH messages(k,kind,ref) AS (
 SELECT 'comment:'||c.id,'comment',c.id FROM care_comments c
 JOIN care_events e ON e.id=c.event_id JOIN stays s ON s.id=e.stay_id
 WHERE c.author_kind='guardian' AND c.parent_id IS NULL AND s.cancelled_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM care_comment_state x WHERE x.comment_id=c.id AND x.deleted_at IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM care_comment_reads r WHERE r.comment_id=c.id AND r.user_id=?)
 ${bookings}
 ), family_notices(k,kind,ref) AS (
 SELECT 'special:'||id||':'||revision,'special',customer_id FROM family_special_requests WHERE status='submitted'
 UNION ALL SELECT 'care:'||dog_id||':'||revision,'care',customer_id FROM family_pet_care WHERE revision>reviewed_revision
 UNION ALL SELECT 'pickup:'||p.stay_id||':'||p.revision,'pickup',p.customer_id FROM family_pickups p
 JOIN stays s ON s.id=p.stay_id AND s.customer_id=p.customer_id
 WHERE s.status='checked_in' AND s.checkout=date('now','+7 hours') AND s.cancelled_at IS NULL AND p.status='submitted'
 UNION ALL SELECT 'feedback:'||f.stay_id||':'||f.revision,'feedback',f.customer_id FROM family_home_feedback f
 JOIN stays s ON s.id=f.stay_id AND s.customer_id=f.customer_id
 WHERE s.status='completed' AND s.cancelled_at IS NULL AND f.status='submitted'
 ), notices AS (
 SELECT * FROM messages UNION ALL SELECT * FROM family_notices
 ), visible AS (
 SELECT * FROM notices n WHERE ${authorizedStaff} AND NOT EXISTS(
 SELECT 1 FROM staff_notification_dismissals h WHERE h.user_id=? AND h.notice_key=n.k)
 )`;
}
const args=a=>[a.id,a.id,a.email,a.id];
export async function staffInbox(db,actor,summary=false){
 const source=inbox(actor);
 const count=db.prepare(source+' SELECT COUNT(*) total FROM visible').bind(...args(actor));
 if(summary)return count.first();
 const [total,rows]=await db.batch([count,db.prepare(source+`
 , page AS (SELECT * FROM visible ORDER BY kind='comment',ref DESC,k LIMIT 50)
 SELECT p.k,p.kind,p.ref,c.body,c.created_at,e.id event_id,e.recorded_at,e.stay_id,e.dog_id,d.name dog_name,
 COALESCE(owner.name,json_extract(i.payload,'$.customer.name')) customer,
 COALESCE(json_extract(r.form,'$.checkin'),json_extract(i.payload,'$.form.checkin')) checkin
 FROM page p
 LEFT JOIN care_comments c ON p.kind='comment' AND c.id=p.ref
 LEFT JOIN care_events e ON e.id=c.event_id LEFT JOIN dogs d ON d.id=e.dog_id
 LEFT JOIN stays s ON s.id=e.stay_id
 LEFT JOIN customer_booking_requests r ON p.kind='booking' AND r.id=p.ref
 LEFT JOIN public_booking_intakes i ON p.kind='intake' AND i.id=p.ref
 LEFT JOIN customers owner ON owner.id=CASE p.kind WHEN 'comment' THEN s.customer_id WHEN 'booking' THEN r.customer_id WHEN 'intake' THEN i.customer_id ELSE p.ref END
 ORDER BY p.kind='comment',p.ref DESC,p.k`).bind(...args(actor))]);
 return {total:total.results[0].total,items:rows.results};
}
export async function dismissNotices(db,actor,input){
 const all=input?.action==='all';
 if(!all && (input?.action!=='one'||typeof input.key!=='string'||!input.key||input.key.length>256))return false;
 await db.prepare(inbox(actor)+`
 INSERT OR IGNORE INTO staff_notification_dismissals(user_id,notice_key)
 SELECT ?,k FROM visible WHERE ${all?'1':'k=?'}`).bind(...args(actor),actor.id,...(all?[]:[input.key])).run();
 return true;
}
