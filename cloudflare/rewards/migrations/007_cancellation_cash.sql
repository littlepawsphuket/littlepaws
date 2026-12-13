-- Real reviewed cash movements following a fully cancelled Rewards booking.
CREATE TABLE IF NOT EXISTS rewards_booking_cash_records(
 id TEXT PRIMARY KEY REFERENCES rewards_operations(id),booking_id INTEGER NOT NULL REFERENCES appointments(id),
 cancellation_id TEXT NOT NULL REFERENCES rewards_redemption_cancellations(id),transaction_id INTEGER NOT NULL UNIQUE REFERENCES transactions(id),
 direction TEXT NOT NULL CHECK(direction IN('receive','refund')),amount_cents INTEGER NOT NULL CHECK(typeof(amount_cents)='integer' AND amount_cents>0),
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),recorded_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_rewards_booking_cash ON rewards_booking_cash_records(booking_id,recorded_at);
CREATE TABLE IF NOT EXISTS rewards_cash_refund_sources(
 record_id TEXT NOT NULL REFERENCES rewards_booking_cash_records(id),transaction_id INTEGER NOT NULL REFERENCES transactions(id),
 amount_cents INTEGER NOT NULL CHECK(typeof(amount_cents)='integer' AND amount_cents>0),PRIMARY KEY(record_id,transaction_id)
);
CREATE TRIGGER IF NOT EXISTS rewards_cash_record_validate BEFORE INSERT ON rewards_booking_cash_records BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM rewards_operations o JOIN appointments a ON a.id=NEW.booking_id JOIN rewards_redemptions r ON r.booking_id=a.id JOIN rewards_redemption_cancellations c ON c.redemption_id=r.id JOIN transactions t ON t.id=NEW.transaction_id
 WHERE o.id=NEW.id AND o.kind='booking_cash' AND o.member_id=r.member_id AND c.id=NEW.cancellation_id AND a.status='cancelled' AND a.stay_id IS NULL
 AND t.customer_id=a.customer_id AND t.kind=CASE NEW.direction WHEN 'refund' THEN 'refund' ELSE 'income' END AND ROUND(t.amount*100)=NEW.amount_cents AND t.payment_key=o.request_key AND t.payment_type='' AND t.stay_id IS NULL AND t.deposit_appointment_id IS NULL)
 THEN RAISE(ABORT,'rewards_cash_mismatch') END;
END;
CREATE TRIGGER IF NOT EXISTS rewards_cash_source_validate BEFORE INSERT ON rewards_cash_refund_sources BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM rewards_booking_cash_records r JOIN transactions t ON t.id=NEW.transaction_id JOIN appointments a ON a.id=r.booking_id
 WHERE r.id=NEW.record_id AND r.direction='refund' AND t.kind='income' AND t.customer_id=a.customer_id
 AND (t.deposit_appointment_id=a.id OR EXISTS(SELECT 1 FROM rewards_booking_cash_records p WHERE p.transaction_id=t.id AND p.booking_id=a.id AND p.direction='receive'))
 AND NEW.amount_cents+COALESCE((SELECT SUM(amount_cents) FROM rewards_cash_refund_sources WHERE transaction_id=t.id),0)<=ROUND(t.amount*100))
 THEN RAISE(ABORT,'rewards_cash_source_mismatch') END;
END;
CREATE TRIGGER IF NOT EXISTS rewards_cash_record_no_update BEFORE UPDATE ON rewards_booking_cash_records BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_cash_record_no_delete BEFORE DELETE ON rewards_booking_cash_records BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_cash_source_no_update BEFORE UPDATE ON rewards_cash_refund_sources BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_cash_source_no_delete BEFORE DELETE ON rewards_cash_refund_sources BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
-- Keep original receipts intact. Existing check-in may still attach them to a stay.
CREATE TRIGGER IF NOT EXISTS rewards_cancelled_receipt_lock BEFORE UPDATE OF amount,kind,customer_id,deposit_appointment_id,payment_type,payment_key,occurred_on,received_time,payment_method,reference,category,description ON transactions
 WHEN EXISTS(SELECT 1 FROM rewards_redemption_cancellations c JOIN rewards_redemptions r ON r.id=c.redemption_id WHERE r.booking_id=OLD.deposit_appointment_id)
 OR EXISTS(SELECT 1 FROM rewards_booking_cash_records WHERE transaction_id=OLD.id)
 BEGIN SELECT RAISE(ABORT,'rewards_cash_receipt_locked');END;
CREATE TRIGGER IF NOT EXISTS rewards_cash_stay_lock BEFORE UPDATE OF stay_id ON transactions WHEN EXISTS(SELECT 1 FROM rewards_booking_cash_records WHERE transaction_id=OLD.id)
 BEGIN SELECT RAISE(ABORT,'rewards_cash_receipt_locked');END;
CREATE TRIGGER IF NOT EXISTS rewards_cancelled_receipt_no_delete BEFORE DELETE ON transactions
 WHEN EXISTS(SELECT 1 FROM rewards_redemption_cancellations c JOIN rewards_redemptions r ON r.id=c.redemption_id WHERE r.booking_id=OLD.deposit_appointment_id)
 OR EXISTS(SELECT 1 FROM rewards_booking_cash_records WHERE transaction_id=OLD.id)
 BEGIN SELECT RAISE(ABORT,'rewards_cash_receipt_locked');END;
INSERT OR IGNORE INTO rewards_schema_versions VALUES(7,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
