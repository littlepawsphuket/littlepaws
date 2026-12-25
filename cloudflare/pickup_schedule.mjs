// The booked checkout stays on the price agreement. Operations may use a shorter appointment.
export const scheduledDaySql="CASE WHEN json_valid(s.intake) THEN json_extract(s.intake,'$.scheduled_pickup.day') END";
export const pickupDaySql='COALESCE('+scheduledDaySql+',s.checkout)';
export const pickupTimeSql="CASE WHEN json_valid(s.intake) THEN COALESCE(json_extract(s.intake,'$.scheduled_pickup.time'),json_extract(s.intake,'$.pickup_time')) END";

export const pickupTrackedSql="CASE WHEN json_valid(s.intake) THEN json_extract(s.intake,'$.pickup_accounting') END=1";
export const effectiveBoardingSql="COALESCE(CASE WHEN json_valid(s.intake) THEN json_extract(s.intake,'$.scheduled_pickup.boarding_cents') END,ROUND(s.agreed_total*100))";
export const pickupRefundedSql=`CASE WHEN ${pickupTrackedSql} THEN COALESCE((SELECT SUM(ROUND(r.amount*100)) FROM transactions r
 WHERE r.stay_id=s.id AND r.customer_id=s.customer_id AND r.kind='refund' AND COALESCE(r.payment_type,'')='' AND COALESCE(r.auto_stay,0)=0),0) ELSE 0 END`;

export const arrivalDaySql=`COALESCE(date(s.actual_checkin_at,'+7 hours'),s.checkin)`;
export const arrivalTimeSql=`COALESCE(CASE WHEN length(s.actual_checkin_at)>=16 THEN strftime('%H:%M',s.actual_checkin_at,'+7 hours') END,
  CASE WHEN json_valid(s.intake) THEN json_extract(s.intake,'$.arrival_time') END)`;
