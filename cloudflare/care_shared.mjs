// New references can only be inserted while a live source row exists in the
// same transaction. Once the last reference disappears its UUID cannot return.
export const mobileKey=key=>'optimized/720-v1/'+key+'.mp4';
export async function releaseCareObject(db,media,key) {
  if (!media || !key) return;
  const video = key.startsWith('care/videos/');
  const query = video
    ? 'SELECT 1 FROM care_videos WHERE object_key=? OR poster_key=? LIMIT 1'
    : 'SELECT 1 FROM care_photos WHERE object_key=? LIMIT 1';
  try {
    if (!await db.prepare(query).bind(...(video ? [key,key] : [key])).first()) {
      await media.delete(key);
      if(video&&/\.(mp4|mov)$/.test(key))await media.delete(mobileKey(key));
    }
  } catch { /* Keep bytes if storage or reference status is uncertain. */ }
}

// copyCareEvent encodes bulk:<actor>:<source event>:<key>:<stay>:<dog>.
// A batch can include unrelated stays. Never follow its source across stays.
function submission(alias) {
  const key = alias+'.cloud_create_key';
  const rest = 'substr('+key+',6)';
  return `CASE WHEN ${key} GLOB 'bulk:[0-9]*:[0-9]*:*'
    THEN CAST(substr(${rest},instr(${rest},':')+1) AS INTEGER) ELSE ${alias}.id END`;
}

export function familyTargets(anchor, media=false) {
  // Materialize before changing any revision. Only a shared edit gives the
  // siblings the same revision, so old pending uploads cannot fan out.
  return `WITH origin AS MATERIALIZED (${anchor})
    SELECT target.id FROM origin o JOIN care_events target ON target.stay_id=o.stay_id
    JOIN stay_dogs sd ON sd.stay_id=target.stay_id AND sd.dog_id=target.dog_id
    WHERE target.id=o.id OR (target.dog_id<>o.dog_id
      AND ${submission('target')}=${submission('o')}
      ${media?'AND target.cloud_revision=o.cloud_revision':''})`;
}

export function mediaTargets(activeEvent) {
  return familyTargets('SELECT e.* '+activeEvent,true);
}

export function mediaInsert(activeEvent,table,limit) {
  return `WITH targets AS MATERIALIZED (${mediaTargets(activeEvent)})
    SELECT id FROM targets WHERE NOT EXISTS (
      SELECT 1 FROM ${table} WHERE event_id IN (SELECT id FROM targets)
      GROUP BY event_id HAVING COUNT(*)>=${limit})`;
}
