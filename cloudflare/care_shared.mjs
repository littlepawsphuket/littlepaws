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
