// Telemetry must never cause a successful stay operation to be retried.
export async function recordDesk(db,kind,id,actor){
  try{
    await db.prepare(`INSERT INTO business_staff_events(day,kind,record_id,actor_id)
      VALUES(date('now','+7 hours'),?,?,?) ON CONFLICT DO UPDATE SET n=n+1 WHERE excluded.kind='edit'`).bind(kind,id,actor.id).run();
  }catch{console.warn('Desk statistics not recorded');}
}

export async function reviewAlert(db,key,actor){
  if(!/^(due|past|quote|deposit|post|pickup|pass|vip|reply|task)-[a-zA-Z0-9_-]{1,80}$/.test(key))return false;
  await db.prepare("INSERT OR IGNORE INTO business_alert_reviews VALUES(date('now','+7 hours'),?,?)").bind(key,actor.id).run();
  return true;
}

export function timelineClicks(){
  document.addEventListener('click',event=>{
    const el=event.target.closest('a,button');
    const kind=el?.matches('.timeline-review-bar a,.timeline-review-float')?'review':
      el?.matches('[data-share-activity]')?'share':el?.matches('a[href*="/timeline.pdf"]')?'pdf':null;
    if(kind&&location.pathname.startsWith('/updates/')){
      fetch(location.pathname+'/count/'+kind,{method:'POST',keepalive:true,credentials:'omit'}).catch(()=>{});
    }
  },{capture:true});
}
