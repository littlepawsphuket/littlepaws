// Only abandoned, expired anonymous drafts. Submitted requests are retained.
export async function purgeExpiredPublicDrafts(env,now=new Date()){
 const cutoff=new Date(now.getTime()-7*86400000).toISOString(),rows=(await env.DB.prepare('SELECT id FROM public_booking_drafts d WHERE expires_at<? AND created_at<? AND NOT EXISTS(SELECT 1 FROM public_booking_intakes i WHERE i.draft_id=d.id) ORDER BY created_at LIMIT 10').bind(now.toISOString(),cutoff).all()).results;
 for(const row of rows){const photos=(await env.DB.prepare('SELECT object_key FROM public_booking_draft_photos WHERE draft_id=?').bind(row.id).all()).results;let complete=true;
  for(const photo of photos){if(!photo.object_key.startsWith('booking-intakes/'+row.id+'/')||!env.MEDIA){complete=false;break;}try{await env.MEDIA.delete(photo.object_key);}catch{complete=false;break;}}
  if(!complete)continue;await env.DB.batch([env.DB.prepare('DELETE FROM public_booking_draft_photos WHERE draft_id=? AND NOT EXISTS(SELECT 1 FROM public_booking_intakes WHERE draft_id=?)').bind(row.id,row.id),env.DB.prepare('DELETE FROM public_booking_drafts WHERE id=? AND expires_at<? AND created_at<? AND NOT EXISTS(SELECT 1 FROM public_booking_intakes WHERE draft_id=?)').bind(row.id,now.toISOString(),cutoff,row.id)]);
 }
 await env.DB.prepare('DELETE FROM public_booking_limits WHERE window<?').bind(Math.floor(now.getTime()/86400000)-7).run();return {checked:rows.length};
}
