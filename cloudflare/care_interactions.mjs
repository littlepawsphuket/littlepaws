import {missingCommentBody,missingCommentLevel} from './missing_reaction.mjs';
import {authorizedStaff} from './stay_payments.mjs';

const validId=id=>Number.isSafeInteger(id) && id>0;
const validComment=form=>typeof form.body==='string' && form.body.trim().length>0 && form.body.trim().length<=500 &&
  typeof form.key==='string' && /^[a-f0-9-]{36}$/.test(form.key);

export async function eventInteractions(db,eventIds,actor=null) {
  if(!eventIds.length)return {comments:[],hearts:[]};
  const ids=JSON.stringify(eventIds);
  const actorKey=actor ? 'staff:'+actor.id : 'guardian';
  const [comments,hearts]=await db.batch([
    db.prepare(`SELECT c.id,c.event_id,c.parent_id,c.author_kind,c.request_key AS internal_key,
      CASE WHEN state.deleted_at IS NULL THEN c.body ELSE '' END AS body,c.created_at,state.updated_at,state.deleted_at,
      CASE WHEN state.deleted_at IS NULL AND ((?='guardian' AND c.author_kind='guardian') OR
        (?<>'guardian' AND c.author_kind='staff' AND 'staff:'||c.staff_user_id=?)) THEN 1 ELSE 0 END AS can_edit,
      (SELECT COUNT(*) FROM care_comment_likes likes WHERE likes.comment_id=c.id) AS like_count,
      EXISTS(SELECT 1 FROM care_comment_likes likes WHERE likes.comment_id=c.id AND likes.actor_key=?) AS liked
      FROM care_comments c LEFT JOIN care_comment_state state ON state.comment_id=c.id
      WHERE c.event_id IN (SELECT value FROM json_each(?)) ORDER BY c.id`).bind(actorKey,actorKey,actorKey,actorKey,ids),
    db.prepare(`SELECT h.photo_id,p.event_id FROM care_photo_hearts h JOIN care_photos p ON p.id=h.photo_id
      WHERE p.event_id IN (SELECT value FROM json_each(?))`).bind(ids),
  ]);
  return {comments:comments.results.map(({internal_key,...comment})=>({...comment,reaction_level:missingCommentLevel({...comment,internal_key})})),hearts:hearts.results};
}

export async function eventVideoHearts(db,eventIds){
 if(!eventIds.length)return [];
 try{return (await db.prepare(`SELECT h.video_id,v.event_id FROM care_video_hearts h JOIN care_videos v ON v.id=h.video_id WHERE v.event_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(eventIds)).all()).results;}
 catch(error){if(/no such table.*care_(?:video_hearts|videos)/i.test(String(error)))return [];throw error;}
}

// The household's link represents one guardian: one heart per photo, shared across their devices.
// Every write checks the same visible-event/link expiry scope inside the SQL statement.
export async function guardianInteraction(db,token,form,activeSql) {
  if(!validId(form.eventId))return {status:'invalid'};
  const guard=`EXISTS(SELECT 1 FROM care_share_links l JOIN stays s ON s.id=l.stay_id
    LEFT JOIN system_settings cfg ON cfg.key='care_link_hours'
    JOIN stay_dogs sd ON sd.stay_id=l.stay_id AND sd.dog_id=l.dog_id
    WHERE l.token=? AND l.stay_id=e.stay_id AND l.dog_id=e.dog_id AND ${activeSql})`;
  const visible=`e.id=? AND e.customer_visible=1 AND ${guard}`;
  const args=[form.eventId,token];
  const now=new Date().toISOString();
  if(form.action==='missing-reaction'){
    const body=missingCommentBody(form.level);if(!body||!(form.expectedLevel===null||(Number.isInteger(form.expectedLevel)&&form.expectedLevel>=1&&form.expectedLevel<=10)))return {status:'invalid'};
    const key='guardian-missing:'+form.eventId;
    const current=await db.prepare(`SELECT c.id,c.event_id,c.body,c.request_key AS internal_key,state.deleted_at FROM care_events e LEFT JOIN care_comments c ON c.event_id=e.id AND c.request_key=? LEFT JOIN care_comment_state state ON state.comment_id=c.id WHERE ${visible}`).bind(key,...args).first();
    if(!current)return {status:'not_found'};
    const reactionResult=async status=>{const allowed=await db.prepare(`SELECT e.id FROM care_events e WHERE ${visible}`).bind(...args).first();return allowed?{status,comments:(await eventInteractions(db,[form.eventId])).comments}:{status:'not_found'};};
    const existing=missingCommentLevel(current);
    if(existing===form.level)return reactionResult('saved');
    if(existing!==form.expectedLevel)return reactionResult('conflict');
    if(!current.id){
      await db.prepare(`INSERT INTO care_comments(event_id,author_kind,body,created_at,request_key) SELECT e.id,'guardian',?,?,? FROM care_events e WHERE ${visible} AND (SELECT COUNT(*) FROM care_comments c WHERE c.event_id=e.id AND c.author_kind='guardian')<100 ON CONFLICT(request_key) DO NOTHING`).bind(body,now,key,...args).run();
    }else{
      const changed=await db.prepare(`UPDATE care_comments SET body=? WHERE id=? AND body=? AND request_key=? AND EXISTS(SELECT 1 FROM care_events e WHERE e.id=care_comments.event_id AND ${visible}) AND (SELECT deleted_at FROM care_comment_state WHERE comment_id=care_comments.id) IS ?`).bind(body,current.id,current.body,key,...args,current.deleted_at||null).run();
      if(changed.meta?.changes)await db.prepare(`INSERT INTO care_comment_state(comment_id,updated_at,deleted_at) SELECT c.id,?,NULL FROM care_comments c JOIN care_events e ON e.id=c.event_id WHERE c.id=? AND c.body=? AND ${visible} AND (SELECT deleted_at FROM care_comment_state WHERE comment_id=c.id) IS ? ON CONFLICT(comment_id) DO UPDATE SET updated_at=excluded.updated_at,deleted_at=NULL WHERE care_comment_state.deleted_at IS ?`).bind(now,current.id,body,...args,current.deleted_at||null,current.deleted_at||null).run();
    }
    const guarded=await reactionResult('saved');if(guarded.status==='not_found')return guarded;const result=guarded.comments;
    return result.some(c=>c.reaction_level===form.level)?{status:'saved',comments:result}:{status:'conflict',comments:result};
  }
  if(form.action==='favorite') {
    if(!validId(form.photoId)||typeof form.favorite!=='boolean')return {status:'invalid'};
    const owned=`FROM care_photos p JOIN care_events e ON e.id=p.event_id JOIN stays owner_stay ON owner_stay.id=e.stay_id JOIN dogs owner_dog ON owner_dog.id=e.dog_id WHERE p.id=? AND owner_dog.customer_id=owner_stay.customer_id AND ${visible}`;
    if(form.favorite)await db.prepare(`INSERT INTO family_photo_favorites(customer_id,photo_id,created_at) SELECT owner_stay.customer_id,p.id,? ${owned} ON CONFLICT(customer_id,photo_id) DO NOTHING`).bind(now,form.photoId,...args).run();
    else await db.prepare(`DELETE FROM family_photo_favorites WHERE (customer_id,photo_id) IN (SELECT owner_stay.customer_id,p.id ${owned})`).bind(form.photoId,...args).run();
    const allowed=await db.prepare(`SELECT EXISTS(SELECT 1 FROM family_photo_favorites f WHERE f.customer_id=owner_stay.customer_id AND f.photo_id=p.id) favorite ${owned}`).bind(form.photoId,...args).first();
    return allowed?{status:'saved',favorite:!!allowed.favorite}:{status:'not_found'};
  }
  if(form.action==='video-heart') {
    if(!validId(form.videoId)||typeof form.liked!=='boolean')return {status:'invalid'};
    const scope=`FROM care_videos v JOIN care_events e ON e.id=v.event_id WHERE v.id=? AND ${visible}`;
    if(form.liked)await db.prepare(`INSERT INTO care_video_hearts(video_id,created_at) SELECT v.id,? ${scope} ON CONFLICT(video_id) DO NOTHING`).bind(now,form.videoId,...args).run();
    else await db.prepare(`DELETE FROM care_video_hearts WHERE video_id IN (SELECT v.id ${scope})`).bind(form.videoId,...args).run();
    const allowed=await db.prepare(`SELECT v.id,EXISTS(SELECT 1 FROM care_video_hearts h WHERE h.video_id=v.id) liked ${scope}`).bind(form.videoId,...args).first();
    return allowed?{status:'saved',liked:!!allowed.liked}:{status:'not_found'};
  }
  if(form.action==='heart') {
    if(!validId(form.photoId) || typeof form.liked!=='boolean')return {status:'invalid'};
    if(form.liked)await db.prepare(`INSERT INTO care_photo_hearts(photo_id,created_at)
      SELECT p.id,? FROM care_photos p JOIN care_events e ON e.id=p.event_id
      WHERE p.id=? AND ${visible} ON CONFLICT(photo_id) DO NOTHING`).bind(now,form.photoId,...args).run();
    else await db.prepare(`DELETE FROM care_photo_hearts WHERE photo_id IN
      (SELECT p.id FROM care_photos p JOIN care_events e ON e.id=p.event_id WHERE p.id=? AND ${visible})`)
      .bind(form.photoId,...args).run();
    const allowed=await db.prepare(`SELECT p.id,EXISTS(SELECT 1 FROM care_photo_hearts h WHERE h.photo_id=p.id) AS liked
      FROM care_photos p JOIN care_events e ON e.id=p.event_id WHERE p.id=? AND ${visible}`).bind(form.photoId,...args).first();
    return allowed ? {status:'saved',liked:Boolean(allowed.liked)} : {status:'not_found'};
  }
  if(['edit-comment','delete-comment','like-comment'].includes(form.action)) {
    // commentMutation joins its target event as e; keep both IDs bound, never trust a client author.
    return commentMutation(db,form,`e.id=? AND e.customer_visible=1 AND ${guard}`,[form.eventId,token],null);
  }
  if(form.action!=='comment' || !validComment(form))return {status:'invalid'};
  await db.prepare(`INSERT INTO care_comments(event_id,author_kind,body,created_at,request_key)
    SELECT e.id,'guardian',?,?,? FROM care_events e WHERE ${visible}
      AND (SELECT COUNT(*) FROM care_comments c WHERE c.event_id=e.id AND c.author_kind='guardian')<100
      AND NOT EXISTS(SELECT 1 FROM care_comments c JOIN care_events ce ON ce.id=c.event_id
        WHERE ce.stay_id=e.stay_id AND ce.dog_id=e.dog_id AND c.author_kind='guardian'
          AND c.request_key NOT LIKE 'guardian-missing:%' AND julianday(c.created_at)>julianday(?)-10.0/86400)
    ON CONFLICT(request_key) DO NOTHING`).bind(form.body.trim(),now,form.key,...args,now).run();
  const allowed=await db.prepare(`SELECT e.id,EXISTS(SELECT 1 FROM care_comments c WHERE c.event_id=e.id
    AND c.author_kind='guardian' AND c.request_key=?) AS saved FROM care_events e WHERE ${visible}`)
    .bind(form.key,...args).first();
  if(!allowed)return {status:'not_found'};
  if(!allowed.saved)return {status:'rate_limited'};
  return {status:'saved',comments:(await eventInteractions(db,[form.eventId])).comments};
}

export async function staffReply(db,stayId,dogId,form,actor) {
  if(!validId(form.eventId) || !validId(form.parentId) || !validComment(form))return {status:'invalid'};
  const scope=`e.id=? AND e.stay_id=? AND e.dog_id=? AND s.cancelled_at IS NULL
    AND c.id=? AND c.event_id=e.id AND c.parent_id IS NULL AND c.author_kind='guardian' AND NOT EXISTS(SELECT 1 FROM care_comment_state state WHERE state.comment_id=c.id AND state.deleted_at IS NOT NULL) AND ${authorizedStaff}`;
  const args=[form.eventId,stayId,dogId,form.parentId,actor.id,actor.email];
  await db.prepare(`INSERT INTO care_comments(event_id,parent_id,author_kind,staff_user_id,body,created_at,request_key)
    SELECT e.id,c.id,'staff',?,?,?,? FROM care_events e JOIN stays s ON s.id=e.stay_id
    JOIN care_comments c ON c.event_id=e.id WHERE ${scope}
    AND (SELECT COUNT(*) FROM care_comments r WHERE r.event_id=e.id AND r.author_kind='staff')<300
    ON CONFLICT(request_key) DO NOTHING`).bind(actor.id,form.body.trim(),new Date().toISOString(),form.key,...args).run();
  const saved=await db.prepare(`SELECT r.id FROM care_comments r JOIN care_events e ON e.id=r.event_id
    JOIN stays s ON s.id=e.stay_id JOIN care_comments c ON c.id=r.parent_id
    WHERE r.request_key=? AND r.author_kind='staff' AND r.staff_user_id=? AND ${scope}`)
    .bind(form.key,actor.id,...args).first();
  return saved ? {status:'saved',comments:(await eventInteractions(db,[form.eventId],actor)).comments} : {status:'conflict'};
}

// Shared mutation engine. Guardian identity is the household link; staff owns only their own replies.
async function commentMutation(db,form,scope,args,actor) {
  if(!validId(form.commentId) || !validId(form.eventId))return {status:'invalid'};
  const actorKey=actor ? 'staff:'+actor.id : 'guardian';
  const active=`c.id=? AND c.event_id=e.id AND ${scope}
    AND NOT EXISTS(SELECT 1 FROM care_comment_state state WHERE state.comment_id=c.id AND state.deleted_at IS NOT NULL)`;
  const identity=actor ? `c.author_kind='staff' AND c.staff_user_id=?` : `c.author_kind='guardian'`;
  const ownership=actor ? [actor.id] : [];
  const now=new Date().toISOString();
  if(form.action==='like-comment') {
    if(typeof form.liked!=='boolean')return {status:'invalid'};
    if(form.liked)await db.prepare(`INSERT INTO care_comment_likes(comment_id,actor_key,created_at)
      SELECT c.id,?,? FROM care_comments c JOIN care_events e ON e.id=c.event_id WHERE ${active}
      ON CONFLICT(comment_id,actor_key) DO NOTHING`).bind(actorKey,now,form.commentId,...args).run();
    else await db.prepare(`DELETE FROM care_comment_likes WHERE actor_key=? AND comment_id IN
      (SELECT c.id FROM care_comments c JOIN care_events e ON e.id=c.event_id WHERE ${active})`)
      .bind(actorKey,form.commentId,...args).run();
  } else {
    if(typeof form.expectedBody!=='string' || form.expectedBody.length>500 ||
      (form.action==='edit-comment' && (typeof form.body!=='string' || !form.body.trim() || form.body.trim().length>500)))return {status:'invalid'};
    const permitted=`${active} AND ${identity} AND c.body=?`;
    const bindings=[form.commentId,...args,...ownership,form.expectedBody];
    if(form.action==='edit-comment'&&await db.prepare(`SELECT 1 FROM care_comments c JOIN care_events e ON e.id=c.event_id WHERE ${active} AND c.request_key='guardian-missing:'||e.id`).bind(form.commentId,...args).first())return {status:'invalid'};
    if(form.action==='delete-comment') {
      await db.prepare(`INSERT INTO care_comment_state(comment_id,deleted_at)
        SELECT c.id,? FROM care_comments c JOIN care_events e ON e.id=c.event_id WHERE ${permitted}
        ON CONFLICT(comment_id) DO UPDATE SET deleted_at=excluded.deleted_at`).bind(now,...bindings).run();
      const removed=await db.prepare(`SELECT c.id FROM care_comments c JOIN care_events e ON e.id=c.event_id
        JOIN care_comment_state state ON state.comment_id=c.id WHERE c.id=? AND ${scope} AND ${identity}
        AND c.body=? AND state.deleted_at IS NOT NULL`).bind(form.commentId,...args,...ownership,form.expectedBody).first();
      return removed ? {status:'saved',comments:(await eventInteractions(db,[form.eventId],actor)).comments} : {status:'conflict'};
    }
    if(form.action!=='edit-comment')return {status:'invalid'};
    // One atomic statement does the ownership/scope/revision check and records the edit marker.
    const result=await db.prepare(`UPDATE care_comments SET body=? WHERE id IN
      (SELECT c.id FROM care_comments c JOIN care_events e ON e.id=c.event_id WHERE ${permitted})`)
      .bind(form.body.trim(),...bindings).run();
    if(!result.meta.changes)return {status:'conflict'};
    await db.prepare(`INSERT INTO care_comment_state(comment_id,updated_at) VALUES(?,?)
      ON CONFLICT(comment_id) DO UPDATE SET updated_at=excluded.updated_at`).bind(form.commentId,now).run();
  }
  const allowed=await db.prepare(`SELECT c.id FROM care_comments c JOIN care_events e ON e.id=c.event_id WHERE ${active}`)
    .bind(form.commentId,...args).first();
  return allowed ? {status:'saved',comments:(await eventInteractions(db,[form.eventId],actor)).comments} : {status:'not_found'};
}

export async function staffCommentMutation(db,stayId,dogId,form,actor) {
  return commentMutation(db,form,`e.id=? AND e.stay_id=? AND e.dog_id=?
    AND EXISTS(SELECT 1 FROM stays s WHERE s.id=e.stay_id AND s.cancelled_at IS NULL) AND ${authorizedStaff}`,
    [form.eventId,stayId,dogId,actor.id,actor.email],actor);
}

export const interactionCss=`
.care-comment.is-missing-reaction{border-color:var(--customer-rose,#c58b48);background:var(--customer-ivory,#fff8ef)}.care-comment.is-missing-reaction .care-comment-body{font-weight:600}
.care-photo-tile{min-width:0;margin:0}.care-photo-tile>a{display:block}.care-media-gallery>.care-photo-tile:only-child{grid-column:1/-1}
.care-heart{display:inline-flex;align-items:center;gap:7px;min-height:42px;margin:8px 0 0;padding:7px 14px;border:1px solid #e2b8c6;border-radius:999px;background:#fff5f8;color:#a3375b;font:inherit;cursor:pointer}
.care-heart svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8}.care-heart[aria-pressed=true]{background:#ffe1eb}.care-heart[aria-pressed=true] svg{fill:currentColor}
body .care-heart:is([data-photo],[data-video]){position:relative}
body .care-heart:is([data-photo],[data-video])[aria-pressed=true] svg{fill:#dc3045;stroke:#dc3045}
.care-heart.care-love-pop svg{animation:care-love-pop 520ms ease-out;transform-origin:center}
.care-heart.care-love-pop::after{content:"";pointer-events:none;position:absolute;left:24px;top:50%;width:4px;height:4px;border-radius:50%;background:transparent;box-shadow:0 -17px #dc3045,15px -9px #ec7690,15px 9px #dc3045,0 17px #ec7690,-15px 9px #dc3045,-15px -9px #ec7690;animation:care-love-spark 550ms ease-out both}
@keyframes care-love-pop{0%,100%{transform:scale(1)}30%{transform:scale(1.35)}55%{transform:scale(.9)}75%{transform:scale(1.12)}}
@keyframes care-love-spark{0%{opacity:0;transform:translate(-50%,-50%) scale(.45)}20%{opacity:.9}100%{opacity:0;transform:translate(-50%,-50%) scale(1.7)}}
@media(prefers-reduced-motion:reduce){.care-heart.care-love-pop svg{animation:none}.care-heart.care-love-pop::after{display:none;animation:none}}
.care-discussion{margin:16px 0 0;padding:14px;border:1px solid var(--season-border,#d2e3d9);border-radius:16px;background:var(--season-card,#f6faf7)}
.care-discussion h4{margin:0 0 10px;font-size:16px}.care-comment{padding:10px 12px;margin:8px 0;background:#fff;border-radius:12px;border:1px solid #dce9e1}
.care-comment[data-author=staff]{margin-inline-start:20px;border-inline-start:3px solid #327965;background:#f1f8f5}
.care-comment-header{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.care-comment-header time{font-size:11px;color:#647a6c;background:transparent;padding:0}
.care-comment-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.care-comment-actions button{font:inherit;font-size:13px;border:1px solid var(--season-border,#cadfd4);border-radius:999px;padding:7px 12px;min-height:40px;background:#f5faf7;color:#245e4a;cursor:pointer}.care-comment-actions button[aria-pressed=true]{background:#ffe1eb;color:#a3375b}.care-comment.is-deleted{opacity:.7}.care-comment-editor{display:grid;gap:8px;margin-top:8px}.care-comment-editor textarea{box-sizing:border-box;width:100%;padding:10px;border:1px solid #bdd6c9;border-radius:10px;font:inherit}.care-comment p{margin:5px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px;line-height:1.6}
.care-comment-form{display:grid!important;gap:8px!important;width:100%;margin:12px 0 0!important}.care-comment-form label{display:grid;gap:6px;width:100%}
.care-comment-form textarea{box-sizing:border-box;width:100%;min-width:0;min-height:76px;border:1px solid #bdd6c9;border-radius:12px;padding:10px;background:#fff;color:#203c30;font:inherit}
.care-comment-form button{justify-self:end;min-height:42px;padding:8px 16px;border:0;border-radius:12px;background:var(--brand-teal,#155747);color:#fff;font:inherit;cursor:pointer}
.care-interaction-status{font-size:13px;min-height:0;color:#537062;margin:6px 0}.care-heart-count{display:block;margin:6px 0;color:#a3375b;font-size:13px}
`;

export async function careNotifications(db,actor,countOnly=false) {
  const from=`FROM care_comments c JOIN care_events e ON e.id=c.event_id JOIN stays s ON s.id=e.stay_id
    JOIN dogs d ON d.id=e.dog_id JOIN customers owner ON owner.id=s.customer_id
    WHERE c.author_kind='guardian' AND c.parent_id IS NULL AND s.cancelled_at IS NULL
    AND NOT EXISTS(SELECT 1 FROM care_comment_state state WHERE state.comment_id=c.id AND state.deleted_at IS NOT NULL)
    AND NOT EXISTS(SELECT 1 FROM care_comment_reads r WHERE r.comment_id=c.id AND r.user_id=?) AND ${authorizedStaff}`;
  const identity=[actor.id,actor.id,actor.email];
  const total=db.prepare(`SELECT COUNT(*) AS unread_count ${from}`).bind(...identity);
  if(countOnly)return total.first();
  const [count,items]=await db.batch([
    total,
    db.prepare(`SELECT c.id,c.body,c.created_at,e.id AS event_id,e.recorded_at,e.activity_label,e.kind,
      e.stay_id,e.dog_id,d.name AS dog_name,owner.name AS customer ${from} ORDER BY c.id DESC LIMIT 30`).bind(...identity),
  ]);
  return {unread_count:count.results[0].unread_count,items:items.results};
}

export async function markCareCommentsRead(db,stayId,dogId,form,actor) {
  if(!Array.isArray(form.eventIds) || !form.eventIds.length || form.eventIds.length>25 || !form.eventIds.every(validId))return {status:'invalid'};
  await db.prepare(`INSERT INTO care_comment_reads(user_id,comment_id,read_at)
    SELECT ?,c.id,? FROM care_comments c JOIN care_events e ON e.id=c.event_id
    WHERE e.stay_id=? AND e.dog_id=? AND e.id IN (SELECT value FROM json_each(?))
      AND c.author_kind='guardian' AND c.parent_id IS NULL AND ${authorizedStaff}
    ON CONFLICT(user_id,comment_id) DO NOTHING`)
    .bind(actor.id,new Date().toISOString(),stayId,dogId,JSON.stringify(form.eventIds),actor.id,actor.email).run();
  return {status:'saved'};
}

export const notificationCss=`
.staff-app .care-notifications .heading{flex-wrap:wrap}
.staff-app .care-notifications .heading h3{margin-inline-end:auto}
.staff-app .care-notifications .bell-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:start}
.staff-app .bell-row .care-notification-item{min-width:0;overflow-wrap:anywhere}
body.staff-app .care-notifications :is(.bell-delete,.bell-clear){width:auto;min-width:44px;min-height:44px;padding:8px;color:#913f33;font-size:14px}
.staff-app .care-notifications .bell-clear[hidden]{display:none}

.staff-app .header-controls .care-notification-bell{position:relative;display:grid;place-items:center;flex:none;width:44px;height:44px;min-width:44px;padding:8px;border:1px solid var(--season-border,#c8ded4);border-radius:50%;background:var(--season-card,#f2f8f4);color:var(--brand-teal,#155747);margin:0}
#care-notification-count{position:absolute;top:-5px;right:-5px;min-width:19px;height:19px;line-height:19px;padding:0 3px;box-sizing:border-box;border-radius:999px;background:#ba3657;color:white;font-size:11px;font-weight:700}
.staff-app .care-notifications{box-sizing:border-box;width:min(520px,calc(100vw - 24px));max-height:85vh;padding:20px;border-radius:22px;overflow:auto}
.staff-app .care-notifications .heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.staff-app .care-notifications h3{margin:0;font-size:18px}
.staff-app .care-notification-list{display:grid;gap:10px}.staff-app .care-notification-item{display:block;text-align:start;white-space:normal;width:100%;padding:14px;margin:0;border:1px solid var(--season-border,#c8ded4);background:var(--brand-vanilla,#fff8ef);color:var(--brand-espresso,#4a2915);border-radius:14px}
.staff-app .care-notification-item strong{color:inherit}.staff-app .care-notification-item p{margin:6px 0;color:inherit;overflow-wrap:anywhere;line-height:1.6}.staff-app .care-notification-item small{color:var(--brand-muted,#71523d);opacity:1}.staff-app .care-notification-item:hover{border-color:var(--brand-walnut,#80502d)}
@media(max-width:480px){.staff-app .header-controls .care-notification-bell{width:38px;height:38px;min-width:38px}.staff-app .app-header{column-gap:8px}.staff-app .brand-title strong{font-size:13px!important}}
`;
