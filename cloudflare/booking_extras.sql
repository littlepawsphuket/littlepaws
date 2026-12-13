-- Invoice additions remain independent of boarding prices, discounts and pass credits.
ALTER TABLE boarding_charges ADD COLUMN extra_charges TEXT NOT NULL DEFAULT '[]'
 CHECK(json_valid(extra_charges) AND json_type(extra_charges)='array');

-- Keep the full existing Stay Pass contract guard; independent invoice rows are editable.
DROP TRIGGER IF EXISTS stay_pass_booking_clock_update_lock;
CREATE TRIGGER stay_pass_booking_clock_update_lock BEFORE UPDATE OF details,appointment_id,stay_id ON boarding_charges
 WHEN EXISTS(SELECT 1 FROM stay_pass_booking_links WHERE booking_id=OLD.appointment_id OR booking_id=NEW.appointment_id)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_cash_records r JOIN stay_pass_operations o ON o.id=r.id JOIN appointments a ON a.id=r.booking_id
 WHERE r.booking_id=OLD.appointment_id AND o.kind='booking_cash_followup' AND o.result IS NULL AND a.status='pending' AND a.stay_id IS NULL AND r.direction='refund'
 AND NEW.appointment_id IS OLD.appointment_id AND NEW.stay_id IS OLD.stay_id
 AND json_remove(NEW.details,'$.booking_cash_adjustment_cents')=json_remove(OLD.details,'$.booking_cash_adjustment_cents')
 AND json_extract(NEW.details,'$.booking_cash_adjustment_cents')=-(SELECT SUM(amount_cents) FROM stay_pass_booking_cash_records WHERE booking_id=a.id AND direction='refund'))
 BEGIN SELECT RAISE(ABORT,'stay_pass_booking_locked');END;
