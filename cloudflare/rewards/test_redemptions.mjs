import {legacyInitialRewards} from './rules.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {serviceFixtureSql} from './test_service_earning.mjs';
import {sqliteAdapter} from './test_rewards.mjs';
import {enrollMember,adjustStamps,walletBalance} from './repository.mjs';
import {saveBooking,archiveBooking} from '../booking_writes.mjs';
import {checkInBooking,previewBookedPrice,checkInTerms,previewCheckInCoupon} from '../check_in.mjs';
import {quoteRedemption,redeemBooking,quoteRedemptionCancellation,cancelRedemption,redemptionBookings} from './redemptions.mjs';
import {reconcileServiceRewards} from './service_earning.mjs';
import {expireStampBatch,processStampLifecycle} from './lifecycle.mjs';
import {rewardsRoute} from './routes.mjs';
export const redemptionFixtureSql=serviceFixtureSql;
const actor={id:1,email:'admin@example.test',is_admin:1},key=()=>crypto.randomUUID().replaceAll('-',''),now=new Date('2026-11-28T12:00:00.000Z');
export async function redemptionTests(db){
 // Existing redemptions keep their pre-Paws-Points version and original cancellation amounts.
 await db.prepare('INSERT INTO rewards_settings_versions(id,version,effective_at,config,reason,recorded_at,actor_id) VALUES(?,1,?,?,?,?,1)').bind('legacy-redemption-test','2026-01-01T00:00:00.000Z',JSON.stringify(legacyInitialRewards),'Legacy policy fixture','2026-01-01T00:00:00.000Z').run();
 const member=(await enrollMember(db,1,actor,new Date('2026-11-01T03:00:00Z'))).member.id;
 const rev=async()=>(await db.prepare('SELECT revision FROM rewards_memberships WHERE id=?').bind(member).first()).revision;
 const balance=async(at=now)=>(await walletBalance(db,member,at.toISOString())).balance_units;
 async function grant(units,date=now){return adjustStamps(db,{member_id:member,expected_revision:await rev(),delta_units:units,key:key(),reason:'Synthetic opening stamps'},actor,date);}
 async function booking(dogs,nights=1,checkin='2026-12-20'){
  const checkout=new Date(Date.parse(checkin+'T00:00:00Z')+nights*86400000).toISOString().slice(0,10);
  const form={customerId:1,service:'overnight',checkin,checkout,checkinTime:'10:00',checkoutTime:'10:00',quantity100:nights*100,discountCents:0,dogs,note:'Synthetic redemption',pricingVersion:1,wholeBaht:false,key:key()};
  let saved=await saveBooking(db,null,form,actor,true);if(saved.status==='warning')saved=await saveBooking(db,null,{...form,warningToken:saved.token},actor,true);assert.equal(saved.status,'created');return {id:saved.id,form};
 }
 async function redeem(b,lines,date=now){const input={member_id:member,booking_id:b.id,lines};const quote=await quoteRedemption(db,input,actor,date),request={...input,key:key(),quote_hash:quote.quote_hash,reason:'Reviewed free stay',reviewed:true};return {quote,request,result:await redeemBooking(db,request,actor,date)};}
 async function cancel(b,dogIds,cause,at,notified=at){const input={member_id:member,booking_id:b.id,dog_ids:dogIds,cause,notified_at:notified.toISOString()},q=await quoteRedemptionCancellation(db,input,actor,at),request={...input,key:key(),quote_hash:q.quote_hash,reason:'Reviewed cancellation',reviewed:true};return {quote:q,request,result:await cancelRedemption(db,request,actor,new Date(at.getTime()+1000))};}
 await grant(9375,new Date('2026-11-02T03:00:00Z'));await grant(183125,new Date('2026-11-03T03:00:00Z'));
 let b=await booking([{id:1,rate:50000}]),r=await redeem(b,[{dog_id:1,nights:1}]);assert.equal(r.result.status,'saved');assert.equal(r.quote.stamp_units,187500);assert.equal(await balance(),5000);assert.equal(r.quote.allocations[0].units,9375);assert.equal(r.result.cash_cents,0);
 const tooLarge=await booking([{id:3,rate:40000}]);await assert.rejects(()=>quoteRedemption(db,{member_id:member,booking_id:tooLarge.id,lines:[{dog_id:3,nights:1}]},actor,now),/insufficient_stamps/);
 const other=(await enrollMember(db,2,actor,now)).member.id;await assert.rejects(()=>quoteRedemption(db,{member_id:other,booking_id:tooLarge.id,lines:[{dog_id:3,nights:1}]},actor,now),/wrong_family/);
 assert.equal((await redeemBooking(db,r.request,actor,now)).replayed,true);await assert.rejects(()=>redeemBooking(db,{...r.request,reason:'Changed'},actor,now),/idempotency_conflict/);
 assert.equal((await saveBooking(db,b.id,{...b.form,revision:r.quote.booking_revision},actor,true)).status,'reward_review_required');assert.equal((await archiveBooking(db,b.id,actor)).status,'reward_review_required');
 assert.equal((await previewCheckInCoupon(db,{bookingId:b.id,code:'anything'},actor)).status,'reward_review_required');
 const late=new Date('2026-12-14T03:00:00.000Z'),c=await cancel(b,[1],'customer',late);assert.equal(c.quote.returned_units,93750);assert.equal(c.result.status,'saved');assert.equal(await balance(late),98750);assert.equal((await cancelRedemption(db,c.request,actor,late)).replayed,true);
 await assert.rejects(()=>quoteRedemptionCancellation(db,{member_id:member,booking_id:b.id,dog_ids:[1],cause:'customer',notified_at:late.toISOString()},actor,late),/booking_not_pending/);
 // A stale wallet quote cannot consume a more recent balance; concurrent replay is once-only.
 await grant(600000);b=await booking([{id:3,rate:40000},{id:4,rate:60000}]);let input={member_id:member,booking_id:b.id,lines:[{dog_id:3,nights:1},{dog_id:4,nights:1}]},q=await quoteRedemption(db,input,actor,now);assert.equal(q.stamp_units,375000);
 await grant(10000);await assert.rejects(()=>redeemBooking(db,{...input,key:key(),quote_hash:q.quote_hash,reason:'Stale',reviewed:true},actor,now),/redemption_quote_changed/);
 q=await quoteRedemption(db,input,actor,now);const req={...input,key:key(),quote_hash:q.quote_hash,reason:'Concurrent reviewed redemption',reviewed:true};const race=await Promise.all([redeemBooking(db,req,actor,now),redeemBooking(db,req,actor,now)]);assert(race.some(v=>v.status==='saved'));assert.equal((await db.prepare('SELECT COUNT(*) n FROM rewards_redemptions WHERE booking_id=?').bind(b.id).first()).n,1);
 const early=new Date('2026-12-13T16:59:59.000Z');const full=await cancel(b,[3],'customer',early);assert.equal(full.quote.returned_units,150000);assert.equal(full.result.remaining_dogs,1);assert.equal((await db.prepare('SELECT COUNT(*) n FROM appointment_dogs WHERE appointment_id=?').bind(b.id).first()).n,1);
 const noShow=new Date('2026-12-20T03:00:00.000Z'),none=await cancel(b,[4],'no_show',noShow);assert.equal(none.quote.returned_units,0);
 // Audit failure rolls all billing, ledger and booking mutations back.
 b=await booking([{id:3,rate:40000}]);input={member_id:member,booking_id:b.id,lines:[{dog_id:3,nights:1}]};q=await quoteRedemption(db,input,actor,now);const before=await balance();
 await db.prepare("CREATE TRIGGER fail_redemption_audit BEFORE INSERT ON rewards_audit_logs WHEN NEW.action='redemption' BEGIN SELECT RAISE(ABORT,'simulated_redemption_failure');END;").run();
 await assert.rejects(()=>redeemBooking(db,{...input,key:key(),quote_hash:q.quote_hash,reason:'Rollback fixture',reviewed:true},actor,now),/simulated_redemption_failure/);assert.equal(await balance(),before);assert.equal((await db.prepare('SELECT agreed_total FROM appointments WHERE id=?').bind(b.id).first()).agreed_total,400);await db.prepare('DROP TRIGGER fail_redemption_audit').run();
 // Cash night + free night: existing check-in charges only cash; completed cash earns once.
 r=await redeem(await booking([{id:3,rate:40000}],2,'2026-11-27'),[{dog_id:3,nights:1}]);assert.equal(r.result.cash_cents,40000);const bookingId=r.result.booking_id,source=await db.prepare('SELECT * FROM appointments WHERE id=?').bind(bookingId).first();
 const form={bookingId,pricingVersion:1,arrivalDay:source.checkin,arrivalTime:'10:00',pickupDay:source.checkout,pickupTime:'10:00',quantity100:200,language:'th',version:checkInTerms('th').version,signature:[[[0,0],[40,40]]],accepted:true,revision:source.cloud_revision,amountCents:40000,expectedBalance:40000,paymentDate:source.checkin,receivedTime:'10:00',key:key(),intake:{}};
 assert.equal((await previewBookedPrice(db,form,actor)).total_cents,40000);const check=await checkInBooking(db,bookingId,form,actor);assert.equal(check.status,'created');assert.equal((await checkInBooking(db,bookingId,form,actor)).stayId,check.stayId);
 await db.prepare("UPDATE stays SET status='completed',actual_checkout_at=? WHERE id=?").bind(source.checkout+'T03:00:00.000Z',check.stayId).run();const at=new Date(source.checkout+'T05:00:00.000Z'),earned=await reconcileServiceRewards(db,{stayId:check.stayId},actor,at);assert.equal(earned.earning.awarded_units,10000);assert.equal((await reconcileServiceRewards(db,{stayId:check.stayId},actor,at)).earning.replayed,true);
 // Fully-free family pet cancellation leaves paid sibling allocation unchanged.
 b=await booking([{id:3,rate:40000},{id:4,rate:60000}]);r=await redeem(b,[{dog_id:3,nights:1}]);
 await db.prepare("INSERT INTO transactions(amount,customer_id,kind,payment_type,occurred_on,received_time,deposit_appointment_id) VALUES(600,1,'income','deposit','2026-11-28','12:00',?)").bind(b.id).run();await reconcileServiceRewards(db,{bookingId:b.id},actor,now);
 await cancel(b,[3],'customer',early);assert.equal((await reconcileServiceRewards(db,{bookingId:b.id},actor,early)).status,'ready');
 // Shop compensation after source expiry keeps a fresh one-year right, and restoring
 // an expired customer source may expire again after its previous expiration operation.
 await grant(600000);b=await booking([{id:3,rate:40000}],1,'2027-12-20');r=await redeem(b,[{dog_id:3,nights:1}]);const expiredAt=new Date('2027-12-01T03:00:00Z');
 const lotIds=r.quote.allocations.map(a=>a.batch_id);for(const id of new Set(lotIds))await expireStampBatch(db,id,actor,expiredAt);
 const shop=await cancel(b,[3],'shop',expiredAt);assert.equal(shop.quote.compensation_units,150000);assert.equal(shop.result.returned_units,150000);const comp=await db.prepare("SELECT * FROM rewards_stamp_batches WHERE source_reference LIKE 'shop-compensation:%'").first();assert.equal(comp.expires_at,'2028-11-30T17:00:00.000Z');
 await processStampLifecycle(db,actor,{now:expiredAt});
 await grant(200000);b=await booking([{id:3,rate:40000}],1,'2027-12-22');r=await redeem(b,[{dog_id:3,nights:1}]);assert.equal(r.quote.allocations.length,1);const restoredOrigin=r.quote.allocations[0].batch_id;
 assert.equal((await expireStampBatch(db,restoredOrigin,actor,expiredAt)).status,'saved');
 await cancel(b,[3],'customer',expiredAt);assert.equal((await expireStampBatch(db,restoredOrigin,actor,expiredAt)).expired_units,150000);assert.equal((await expireStampBatch(db,restoredOrigin,actor,expiredAt)).status,'unchanged');
 assert.equal((await db.prepare("SELECT COUNT(*) n FROM rewards_stamp_transactions WHERE batch_id=? AND kind='expire'").bind(restoredOrigin).first()).n,2);
 const opts=await redemptionBookings(db,member,actor);assert(opts.bookings.length>0);
 const env={DB:db,REWARDS_PREVIEW:'1',REWARDS_ENVIRONMENT:'development',REWARDS_WRITES:'1'};
 const response=await rewardsRoute(new Request('https://example.test/api/rewards/members/'+member+'/reward-bookings'),env,actor);assert.equal(response.status,200);
 const forbidden=await rewardsRoute(new Request('https://example.test/api/rewards/members/'+member+'/reward-bookings'),env,{id:2,email:'staff@example.test'});assert.equal(forbidden.status,403);
 assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
}
if(!process.env.REDEMPTION_D1_ONLY){const sql=new DatabaseSync(':memory:');sql.exec(redemptionFixtureSql);for(const file of ['001_foundation.sql','002_membership_periods.sql','003_service_earning.sql','006_redemptions.sql'])sql.exec(await readFile(new URL('./migrations/'+file,import.meta.url),'utf8'));await redemptionTests(sqliteAdapter(sql));console.log('Redemptions passed: FIFO family wallet, exact prices, atomic/replay/race/stale guards, original cash-only earning, cancellation source provenance and shop compensation.');}
