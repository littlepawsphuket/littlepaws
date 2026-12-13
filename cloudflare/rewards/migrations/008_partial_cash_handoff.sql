-- Refund excess deposits while other pets remain booked, then attach existing
-- refund rows to the resulting stay without creating another cash movement.
CREATE TABLE IF NOT EXISTS rewards_booking_cash_handoffs(
 booking_id INTEGER PRIMARY KEY REFERENCES appointments(id),stay_id INTEGER NOT NULL UNIQUE REFERENCES stays(id),
 refunded_cents INTEGER NOT NULL CHECK(typeof(refunded_cents)='integer' AND refunded_cents>0),
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),recorded_at TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES app_users(id)
);
CREATE TRIGGER IF NOT EXISTS rewards_cash_handoff_guard BEFORE INSERT ON rewards_booking_cash_handoffs BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM appointments a JOIN stays s ON s.id=NEW.stay_id WHERE a.id=NEW.booking_id AND a.status='pending' AND a.stay_id IS NULL AND s.status='checked_in' AND s.customer_id=a.customer_id
 AND EXISTS(SELECT 1 FROM app_users u WHERE u.id=NEW.actor_id AND u.active=1)
 AND NEW.refunded_cents=(SELECT SUM(amount_cents) FROM rewards_booking_cash_records WHERE booking_id=a.id AND direction='refund')
 AND NOT EXISTS(SELECT 1 FROM rewards_booking_cash_records r JOIN transactions t ON t.id=r.transaction_id WHERE r.booking_id=a.id AND (r.direction!='refund' OR t.stay_id IS NOT NULL OR t.customer_id!=a.customer_id OR t.kind!='refund' OR ROUND(t.amount*100)!=r.amount_cents)))
 THEN RAISE(ABORT,'rewards_handoff_mismatch') END;
END;
CREATE TRIGGER IF NOT EXISTS rewards_cash_handoff_no_update BEFORE UPDATE ON rewards_booking_cash_handoffs BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_cash_handoff_no_delete BEFORE DELETE ON rewards_booking_cash_handoffs BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
DROP TRIGGER IF EXISTS rewards_cash_stay_lock;
CREATE TRIGGER rewards_cash_stay_lock BEFORE UPDATE OF stay_id ON transactions
 WHEN EXISTS(SELECT 1 FROM rewards_booking_cash_records WHERE transaction_id=OLD.id)
 AND NOT EXISTS(SELECT 1 FROM rewards_booking_cash_records r JOIN rewards_booking_cash_handoffs h ON h.booking_id=r.booking_id JOIN stays s ON s.id=h.stay_id
 WHERE r.transaction_id=OLD.id AND r.direction='refund' AND OLD.stay_id IS NULL AND NEW.stay_id=h.stay_id AND s.status='checked_in' AND NEW.customer_id=s.customer_id)
 BEGIN SELECT RAISE(ABORT,'rewards_cash_receipt_locked');END;
DROP TRIGGER IF EXISTS rewards_cash_record_validate;
CREATE TRIGGER rewards_cash_record_validate BEFORE INSERT ON rewards_booking_cash_records BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM rewards_operations o JOIN appointments a ON a.id=NEW.booking_id JOIN rewards_redemptions r ON r.booking_id=a.id JOIN rewards_redemption_cancellations c ON c.redemption_id=r.id JOIN transactions t ON t.id=NEW.transaction_id
 WHERE o.id=NEW.id AND o.kind='booking_cash' AND o.member_id=r.member_id AND c.id=NEW.cancellation_id AND a.status IN('cancelled','pending') AND a.stay_id IS NULL AND (a.status='cancelled' OR NEW.direction='refund')
 AND t.customer_id=a.customer_id AND t.kind=CASE NEW.direction WHEN 'refund' THEN 'refund' ELSE 'income' END AND ROUND(t.amount*100)=NEW.amount_cents AND t.payment_key=o.request_key AND t.payment_type='' AND t.stay_id IS NULL AND t.deposit_appointment_id IS NULL)
 THEN RAISE(ABORT,'rewards_cash_mismatch') END;
END;
CREATE TRIGGER IF NOT EXISTS rewards_handoff_price_guard BEFORE INSERT ON boarding_charges WHEN NEW.stay_id IS NOT NULL AND EXISTS(SELECT 1 FROM rewards_booking_cash_handoffs WHERE stay_id=NEW.stay_id) BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM rewards_booking_cash_handoffs h WHERE h.stay_id=NEW.stay_id
 AND json_extract(NEW.details,'$.rewards_redemption.precheckin_cash_adjustment_cents')=-h.refunded_cents
 AND h.refunded_cents=(SELECT SUM(r.amount_cents) FROM rewards_booking_cash_records r JOIN transactions t ON t.id=r.transaction_id WHERE r.booking_id=h.booking_id AND t.stay_id=h.stay_id AND t.kind='refund')) THEN RAISE(ABORT,'rewards_handoff_mismatch') END;
END;
CREATE TRIGGER IF NOT EXISTS rewards_handoff_price_lock BEFORE UPDATE ON boarding_charges
 WHEN EXISTS(SELECT 1 FROM rewards_booking_cash_handoffs WHERE stay_id=OLD.stay_id)
 AND (NEW.stay_id IS NOT OLD.stay_id OR json_extract(NEW.details,'$.rewards_redemption.precheckin_cash_adjustment_cents') IS NOT json_extract(OLD.details,'$.rewards_redemption.precheckin_cash_adjustment_cents'))
 BEGIN SELECT RAISE(ABORT,'rewards_handoff_mismatch');END;
CREATE TRIGGER IF NOT EXISTS rewards_handoff_price_no_delete BEFORE DELETE ON boarding_charges WHEN EXISTS(SELECT 1 FROM rewards_booking_cash_handoffs WHERE stay_id=OLD.stay_id) BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
INSERT OR IGNORE INTO rewards_schema_versions VALUES(8,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
