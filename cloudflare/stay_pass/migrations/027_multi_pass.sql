-- One atomic service operation may debit several independently owned cards.
CREATE TABLE IF NOT EXISTS stay_pass_operation_members(
 operation_id TEXT NOT NULL REFERENCES stay_pass_operations(id),pass_id TEXT NOT NULL REFERENCES stay_passes(id),
 expected_revision INTEGER NOT NULL CHECK(expected_revision>=0),PRIMARY KEY(operation_id,pass_id)
);
CREATE TRIGGER IF NOT EXISTS stay_pass_member_guard BEFORE INSERT ON stay_pass_operation_members BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_passes owner ON owner.id=o.pass_id JOIN stay_passes p ON p.id=NEW.pass_id
 WHERE o.id=NEW.operation_id AND o.result IS NULL AND owner.customer_id=p.customer_id AND owner.size=p.size AND p.revision=NEW.expected_revision)
 THEN RAISE(ABORT,'stay_pass_member_conflict') END;
END;
CREATE TRIGGER IF NOT EXISTS stay_pass_member_no_update BEFORE UPDATE ON stay_pass_operation_members BEGIN SELECT RAISE(ABORT,'stay_pass_immutable');END;
CREATE TRIGGER IF NOT EXISTS stay_pass_member_no_delete BEFORE DELETE ON stay_pass_operation_members BEGIN SELECT RAISE(ABORT,'stay_pass_immutable');END;
CREATE VIEW IF NOT EXISTS stay_pass_booking_passes AS
 SELECT booking_id,pass_id FROM stay_pass_booking_links UNION SELECT booking_id,pass_id FROM stay_pass_booking_credit_events;
DROP TRIGGER IF EXISTS stay_pass_credit_guard;
CREATE TRIGGER IF NOT EXISTS stay_pass_credit_guard BEFORE INSERT ON stay_pass_credit_transactions BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_credit_lots l JOIN stay_pass_operations o ON o.id=NEW.operation_id JOIN stay_passes p ON p.id=l.pass_id
 WHERE l.id=NEW.lot_id AND l.pass_id=NEW.pass_id AND o.result IS NULL
 AND ((o.pass_id=NEW.pass_id AND p.revision=o.expected_revision) OR EXISTS(SELECT 1 FROM stay_pass_operation_members m WHERE m.operation_id=o.id AND m.pass_id=p.id AND m.expected_revision=p.revision))
 AND l.remaining_units=NEW.before_units AND l.reserved_units=NEW.before_reserved AND l.refund_held_units=NEW.before_refund_held AND NEW.after_units<=l.issued_units)
 THEN RAISE(ABORT,'stay_pass_balance_conflict') END;
 SELECT CASE WHEN NEW.kind='reversal' AND NOT EXISTS(SELECT 1 FROM stay_pass_credit_transactions t WHERE t.id=NEW.reversal_of AND t.pass_id=NEW.pass_id AND t.lot_id=NEW.lot_id AND t.kind!='reversal' AND NEW.delta_units=-t.delta_units AND NEW.delta_reserved=-t.delta_reserved AND NEW.delta_refund_held=-t.delta_refund_held) THEN RAISE(ABORT,'stay_pass_invalid_reversal') END;
END;
DROP TRIGGER IF EXISTS stay_pass_lot_projection_guard;
CREATE TRIGGER IF NOT EXISTS stay_pass_lot_projection_guard BEFORE UPDATE OF remaining_units,reserved_units,refund_held_units ON stay_pass_credit_lots
 WHEN OLD.remaining_units!=NEW.remaining_units OR OLD.reserved_units!=NEW.reserved_units OR OLD.refund_held_units!=NEW.refund_held_units BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_credit_transactions t JOIN stay_pass_operations o ON o.id=t.operation_id JOIN stay_passes p ON p.id=t.pass_id
 WHERE t.lot_id=OLD.id AND o.result IS NULL AND ((p.id=o.pass_id AND p.revision=o.expected_revision) OR EXISTS(SELECT 1 FROM stay_pass_operation_members m WHERE m.operation_id=o.id AND m.pass_id=p.id AND m.expected_revision=p.revision))
 AND t.before_units=OLD.remaining_units AND t.after_units=NEW.remaining_units AND t.before_reserved=OLD.reserved_units AND t.after_reserved=NEW.reserved_units AND t.before_refund_held=OLD.refund_held_units AND t.after_refund_held=NEW.refund_held_units)
 THEN RAISE(ABORT,'stay_pass_ledger_required') END;
END;
INSERT OR IGNORE INTO stay_pass_schema_versions VALUES(27,CURRENT_TIMESTAMP);
-- An existing cash stay adopts Pass coverage only for newly added service.
CREATE TABLE IF NOT EXISTS stay_pass_regular_baselines(
 stay_id INTEGER PRIMARY KEY REFERENCES stays(id),booking_id INTEGER NOT NULL UNIQUE REFERENCES appointments(id),
 operation_id TEXT NOT NULL UNIQUE REFERENCES stay_pass_operations(id),snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),created_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS stay_pass_regular_baseline_guard BEFORE INSERT ON stay_pass_regular_baselines BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stays s JOIN appointments a ON a.id=NEW.booking_id JOIN stay_pass_operations o ON o.id=NEW.operation_id JOIN stay_passes p ON p.id=o.pass_id
 WHERE s.id=NEW.stay_id AND a.stay_id=s.id AND s.customer_id=p.customer_id AND a.customer_id=s.customer_id AND o.kind='stay_extension' AND o.result IS NULL AND s.status='checked_in' AND s.cancelled_at IS NULL AND s.actual_checkout_at IS NULL
 AND ROUND(s.agreed_total*100)=json_extract(NEW.snapshot,'$.total_cents') AND s.charged_nights*100=json_extract(NEW.snapshot,'$.quantity100') AND NOT EXISTS(SELECT 1 FROM stay_pass_checkin_commits WHERE stay_id=s.id)) THEN RAISE(ABORT,'stay_pass_regular_baseline_conflict') END;
END;
CREATE TRIGGER IF NOT EXISTS stay_pass_regular_baseline_no_update BEFORE UPDATE ON stay_pass_regular_baselines BEGIN SELECT RAISE(ABORT,'stay_pass_immutable');END;
CREATE TRIGGER IF NOT EXISTS stay_pass_regular_baseline_no_delete BEFORE DELETE ON stay_pass_regular_baselines BEGIN SELECT RAISE(ABORT,'stay_pass_immutable');END;
DROP TRIGGER IF EXISTS stay_pass_checkin_commit_guard;
CREATE TRIGGER IF NOT EXISTS stay_pass_checkin_commit_guard BEFORE INSERT ON stay_pass_checkin_commits BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_pass_booking_links l ON l.pass_id=o.pass_id WHERE o.id=NEW.operation_id AND l.booking_id=NEW.booking_id AND o.result IS NULL AND (o.kind IN('stay_consumption','daycare_consumption') OR (o.kind='stay_extension' AND EXISTS(SELECT 1 FROM stay_pass_regular_baselines b WHERE b.stay_id=NEW.stay_id AND b.booking_id=NEW.booking_id AND b.operation_id=o.id)))) THEN RAISE(ABORT,'stay_pass_checkin_mismatch') END;
END;

DROP TRIGGER IF EXISTS stay_pass_credit_operation_kind;
CREATE TRIGGER IF NOT EXISTS stay_pass_credit_operation_kind BEFORE INSERT ON stay_pass_credit_transactions
 WHEN EXISTS(SELECT 1 FROM stay_pass_operations WHERE id=NEW.operation_id AND kind!=NEW.kind)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_pass_checkin_commits c ON c.stay_id=NEW.stay_id JOIN stay_pass_booking_links b ON b.booking_id=c.booking_id WHERE o.id=NEW.operation_id AND o.kind='checkout_reconciliation' AND o.pass_id=b.pass_id AND o.result IS NULL AND NEW.booking_id=c.booking_id AND NEW.delta_reserved=0 AND NEW.delta_refund_held=0 AND ((NEW.kind='credit_restoration' AND NEW.delta_units>0) OR (NEW.kind='stay_consumption' AND NEW.delta_units<0)))
 AND NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_pass_booking_links b ON b.pass_id=o.pass_id WHERE o.id=NEW.operation_id AND o.kind='booking_cancellation' AND o.result IS NULL AND NEW.booking_id=b.booking_id AND NEW.stay_id IS NULL AND NEW.kind IN('cancellation_deduction','no_show_deduction') AND NEW.delta_units<=0 AND NEW.delta_reserved<0 AND NEW.delta_refund_held=0)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_pass_checkin_commits c ON c.stay_id=NEW.stay_id JOIN stay_pass_booking_links b ON b.booking_id=c.booking_id WHERE o.id=NEW.operation_id AND o.kind='stay_extension' AND o.pass_id=b.pass_id AND o.result IS NULL AND NEW.booking_id=c.booking_id AND NEW.kind='stay_consumption' AND NEW.delta_units<0 AND NEW.delta_reserved=0 AND NEW.delta_refund_held=0)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_pass_lifecycle_events e ON e.id=o.id JOIN stay_pass_credit_transactions original ON original.id=NEW.reversal_of WHERE o.id=NEW.operation_id AND o.kind='validity_extension' AND o.result IS NULL AND e.kind='extension' AND e.units>0 AND original.kind='expiration' AND original.pass_id=o.pass_id AND NEW.kind='reversal' AND NEW.pass_id=o.pass_id AND NEW.booking_id IS NULL AND NEW.stay_id IS NULL AND EXISTS(SELECT 1 FROM json_each(e.snapshot,'$.expired_entries') j WHERE j.value->>'id'=original.id))
 AND NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_pass_checkin_commits c ON c.stay_id=NEW.stay_id JOIN stay_pass_booking_links b ON b.booking_id=c.booking_id WHERE o.id=NEW.operation_id AND o.kind='stay_shortening' AND o.pass_id=b.pass_id AND o.result IS NULL AND NEW.booking_id=c.booking_id AND NEW.kind='credit_restoration' AND NEW.delta_units>0 AND NEW.delta_reserved=0 AND NEW.delta_refund_held=0)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_pass_regular_baselines b ON b.operation_id=o.id WHERE o.id=NEW.operation_id AND o.result IS NULL AND o.kind='stay_extension' AND NEW.booking_id=b.booking_id AND NEW.stay_id=b.stay_id AND NEW.kind='stay_consumption' AND NEW.delta_units=NEW.delta_reserved AND NEW.delta_units<0 AND NEW.delta_refund_held=0)
 BEGIN SELECT RAISE(ABORT,'stay_pass_operation_kind_mismatch'); END;
-- Ordering is explicit: UUIDs and timestamps must never decide which card is restored.
CREATE TABLE IF NOT EXISTS stay_pass_service_segments(
 ledger_id TEXT NOT NULL REFERENCES stay_pass_credit_transactions(id),dog_id INTEGER NOT NULL REFERENCES dogs(id),
 position INTEGER NOT NULL CHECK(position>=0),units INTEGER NOT NULL CHECK(units>0),PRIMARY KEY(ledger_id,dog_id)
);
CREATE TRIGGER IF NOT EXISTS stay_pass_segment_guard BEFORE INSERT ON stay_pass_service_segments BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_booking_credit_events e JOIN stay_pass_operations o ON o.id=e.operation_id WHERE e.ledger_id=NEW.ledger_id AND e.dog_id=NEW.dog_id AND e.consumed_delta=NEW.units AND o.result IS NULL) THEN RAISE(ABORT,'stay_pass_segment_conflict') END;
END;
CREATE TRIGGER IF NOT EXISTS stay_pass_segment_no_update BEFORE UPDATE ON stay_pass_service_segments BEGIN SELECT RAISE(ABORT,'stay_pass_immutable');END;
CREATE TRIGGER IF NOT EXISTS stay_pass_segment_no_delete BEFORE DELETE ON stay_pass_service_segments BEGIN SELECT RAISE(ABORT,'stay_pass_immutable');END;
DROP TRIGGER IF EXISTS stay_pass_cancellation_line_guard;
CREATE TRIGGER IF NOT EXISTS stay_pass_cancellation_line_guard BEFORE INSERT ON stay_pass_cancellation_lines BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_credit_transactions t JOIN stay_pass_booking_cancellations c ON c.id=t.operation_id JOIN stay_pass_operations o ON o.id=c.id WHERE c.id=NEW.operation_id AND t.id=NEW.ledger_id AND t.lot_id=NEW.lot_id AND t.booking_id=c.booking_id AND o.result IS NULL AND (t.pass_id=c.pass_id OR EXISTS(SELECT 1 FROM stay_pass_operation_members m WHERE m.operation_id=o.id AND m.pass_id=t.pass_id))) THEN RAISE(ABORT,'stay_pass_cancellation_mismatch') END;
END;
