import {imageFontManifest,imageFontKey} from './stay_pass/image_assets.mjs';
import {uiAssetManifest} from './ui_asset_manifest.mjs';
import {uiAssetKey} from './ui_asset_storage.mjs';
const tableNames=['promotions','staff_notification_dismissals',"business_tracking","business_staff_events","business_timeline_daily","business_alert_reviews","care_activity_counts","staff_google_allowlist","staff_google_identities","staff_google_challenges","staff_google_sessions","staff_google_attempts","staff_google_audit","customer_advance_accounts","customer_advance_operations","customer_advance_lots","customer_advance_applications","customer_advance_ledger","customer_advance_refund_corrections","rewards_pass_stamp_policies","rewards_pass_earning_sources","rewards_birthday_events","rewards_birthday_gifts","rewards_refund_allocations","rewards_refund_effects","rewards_release_checks","rewards_booking_cash_handoffs","family_profile_access", "family_profile_auth_attempts", "family_profile_sessions", "rewards_audit_logs", "rewards_booking_cash_records", "rewards_cash_refund_sources", "rewards_exceptions", "rewards_membership_history", "rewards_membership_periods", "rewards_memberships", "rewards_migration_claims", "rewards_migration_customer_commits", "rewards_migration_runs", "rewards_notifications", "rewards_operations", "rewards_period_opening_spending", "rewards_receipt_allocations", "rewards_receipt_imports", "rewards_reconciliation_jobs", "rewards_redemption_allocations", "rewards_redemption_cancellations", "rewards_redemption_cancelled_pets", "rewards_redemption_returns", "rewards_redemptions", "rewards_schema_versions", "rewards_service_agreements", "rewards_settings_versions", "rewards_spending_transactions", "rewards_stamp_batches", "rewards_stamp_transactions", "rewards_stay_earning_commits", "rewards_timeline_permissions"].concat(['stay_pass_service_segments','stay_pass_operation_members','stay_pass_regular_baselines','stay_pass_booking_passes','stay_pass_booking_revisions','stay_pass_policy_approvals','stay_pass_sale_draft_events','stay_pass_sale_drafts','stay_pass_pet_changes','stay_pass_sale_windows','stay_pass_transfers','stay_pass_image_template_versions','stay_pass_lifecycle_events','stay_pass_stay_cash_sources','stay_pass_stay_cash_records','stay_pass_precheckin_cash','stay_pass_booking_cash_refund_sources','stay_pass_booking_cash_records','stay_pass_stay_adjustments','stay_pass_stay_extensions','stay_pass_cancellation_lines','stay_pass_booking_cancellations','stay_pass_generated_image_pages','stay_pass_generated_images','stay_pass_renewals','stay_pass_refunds','stay_pass_checkin_commits','stay_pass_checkout_commits','stay_pass_booking_links','stay_pass_booking_settlements','stay_pass_booking_credit_events','stay_pass_booking_allocations','stay_pass_sales','stay_pass_policy_acceptances','stay_pass_schema_versions', 'stay_pass_plans', 'stay_pass_plan_versions', 'stay_pass_price_versions', 'stay_pass_policy_versions', 'stay_passes', 'stay_pass_pets', 'stay_pass_payment_links', 'stay_pass_credit_lots', 'stay_pass_operations', 'stay_pass_credit_transactions', 'stay_pass_audit_logs','customers','dogs','stays','stay_dogs','transactions','appointments','appointment_dogs',
  'dog_photos','stay_consents','system_settings','shop_holidays','coupons','coupon_uses','stay_payment_deletions',
  'care_family_views','care_home_reports','staff_pet_preferences','daily_care_tasks','daily_care_task_audit','family_guest_invites','family_pickups','family_home_feedback','family_pet_care','family_preparations','family_special_requests','family_photo_favorites','family_notice_state','family_experience_audit',
  'care_video_hearts','care_videos','boarding_charges','care_comment_state','care_comment_likes','care_comment_reads','care_comments','care_photo_hearts','care_events','care_photos','app_users','app_user_photos','care_share_links','staff_access_identities',
  'booking_deposit_deletions','staff_credential_attempts','staff_security_events']);
export const backupBrandKeys=[...['little-paws-logo.png','balen-gucci-relax.webp','sukhumvit-set.woff2',
  ...['christmas','valentine','halloween','songkran','buddhist','japan'].map(theme=>'mascot-'+theme+'.webp')].map(name=>'brand/'+name),
  ...['dashboard','customers','bookings','checkin','reports','backup','verified'].map(name=>'manual/'+name+'.webp')];
const quote=name=>'"'+name.replaceAll('"','""')+'"';

export async function cloudSnapshot(db) {
  const schema=(await db.prepare(`SELECT type,name,tbl_name,sql FROM sqlite_schema WHERE sql IS NOT NULL
    AND name NOT LIKE 'sqlite_%' ORDER BY type,name`).bind().all()).results
    .filter(row=>tableNames.includes(row.tbl_name));
  const tables=schema.filter(row=>row.type==='table').map(row=>row.name);
  const result=await db.batch(tables.map(table=>db.prepare(`SELECT * FROM ${quote(table)} LIMIT 10001`).bind()));
  if(result.some(part=>part.results.length>10000))return {error:'backup_too_large'};
  const rows=Object.fromEntries(tables.map((table,index)=>[table,result[index].results]));
  const media=new Set();
  for(const row of rows.promotions||[])for(const slot of ['cover','photo','video'])if(row[slot])media.add(row[slot]);
  for(const table of ['dog_photos','care_photos','app_user_photos'])for(const row of rows[table] || [])if(row.object_key)media.add(row.object_key);
  for(const row of rows.care_videos || []){media.add(row.object_key);if(row.poster_key)media.add(row.poster_key);}
  for(const row of rows.stay_pass_generated_image_pages || []){media.add(row.html_key);media.add(row.file_key);}
  for(const row of rows.transactions || [])if(row.receipt)media.add('receipts/'+row.receipt);
  const payload={format:'little-paws-cloud-backup',version:1,created_at:new Date().toISOString(),schema,rows,
    required_media:[...media].sort(),optional_media:['payment/payment-qr.jpg',...backupBrandKeys,...Object.keys(uiAssetManifest).map(uiAssetKey),...imageFontManifest.map(imageFontKey)]};
  if(new TextEncoder().encode(JSON.stringify(payload)).length>5*1024*1024)return {error:'backup_too_large'};
  return payload;
}

export async function backupMedia(env,key) {
  if(typeof key!=='string' || key.length>240 || /[\\\u0000-\u001f]/.test(key) || key.split('/').some(part=>!part || part==='.' || part==='..'))return null;
  if(key.startsWith('promotions/')){
    const found=await env.DB.prepare('SELECT 1 FROM promotions WHERE cover=? OR photo=? OR video=? LIMIT 1').bind(key,key,key).first();
    return found?env.MEDIA.get(key):null;
  }
  if(key.startsWith('stay-pass-images/')){try{const found=await env.DB.prepare('SELECT 1 FROM stay_pass_generated_image_pages WHERE html_key=? OR file_key=? LIMIT 1').bind(key,key).first();return found?env.MEDIA.get(key):null;}catch(error){if(/no such table.*stay_pass/i.test(String(error)))return null;throw error;}}
  if(!['payment/payment-qr.jpg',...backupBrandKeys,...Object.keys(uiAssetManifest).map(uiAssetKey),...imageFontManifest.map(imageFontKey)].includes(key)){
    const record=await env.DB.prepare(`SELECT 1 FROM dog_photos WHERE object_key=?
      UNION ALL SELECT 1 FROM care_photos WHERE object_key=?
      UNION ALL SELECT 1 FROM app_user_photos WHERE object_key=?
      UNION ALL SELECT 1 FROM care_videos WHERE object_key=? OR poster_key=?
      UNION ALL SELECT 1 FROM transactions WHERE receipt!='' AND 'receipts/'||receipt=? LIMIT 1`)
      .bind(key,key,key,key,key,key).first();
    if(!record)return null;
  }
  return env.MEDIA.get(key);
}
