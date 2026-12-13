CREATE TABLE IF NOT EXISTS stay_pass_booking_revisions(
 id TEXT PRIMARY KEY REFERENCES stay_pass_operations(id),pass_id TEXT NOT NULL REFERENCES stay_passes(id),booking_id INTEGER NOT NULL REFERENCES appointments(id),
 sequence INTEGER NOT NULL CHECK(typeof(sequence)='integer' AND sequence>0),next_revision TEXT NOT NULL UNIQUE,dog_count INTEGER NOT NULL CHECK(dog_count BETWEEN 1 AND 30),
 before_snapshot TEXT NOT NULL CHECK(json_valid(before_snapshot)),after_snapshot TEXT NOT NULL CHECK(json_valid(after_snapshot)),release_operation_id TEXT NOT NULL UNIQUE REFERENCES stay_pass_operations(id),hold_operation_id TEXT NOT NULL UNIQUE REFERENCES stay_pass_operations(id),form TEXT NOT NULL CHECK(json_valid(form)),snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),created_at TEXT NOT NULL,UNIQUE(booking_id,sequence));
CREATE TRIGGER IF NOT EXISTS stay_pass_booking_revision_no_update BEFORE UPDATE ON stay_pass_booking_revisions BEGIN SELECT RAISE(ABORT,'stay_pass_immutable');END;
CREATE TRIGGER IF NOT EXISTS stay_pass_booking_revision_no_delete BEFORE DELETE ON stay_pass_booking_revisions BEGIN SELECT RAISE(ABORT,'stay_pass_immutable');END;
CREATE TRIGGER IF NOT EXISTS stay_pass_booking_revision_insert BEFORE INSERT ON stay_pass_booking_revisions BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_pass_booking_links b ON b.pass_id=o.pass_id JOIN appointments a ON a.id=b.booking_id WHERE o.id=NEW.id AND o.pass_id=NEW.pass_id AND o.kind='booking_revision' AND o.result IS NULL AND a.id=NEW.booking_id AND a.status='pending' AND a.stay_id IS NULL AND NEW.dog_count=json_array_length(NEW.form,'$.dogs') AND EXISTS(SELECT 1 FROM stay_pass_operations r JOIN stay_pass_operations h ON h.id=NEW.hold_operation_id WHERE r.id=NEW.release_operation_id AND r.pass_id=o.pass_id AND h.pass_id=o.pass_id AND r.actor_id=o.actor_id AND h.actor_id=o.actor_id AND r.kind='reservation_release' AND h.kind='reservation_hold' AND r.result IS NULL AND h.result IS NULL)) OR NEW.sequence!=1+COALESCE((SELECT MAX(sequence) FROM (SELECT booking_id,sequence FROM stay_pass_booking_revisions UNION ALL SELECT booking_id,sequence FROM stay_pass_booking_cancellations) WHERE booking_id=NEW.booking_id),0) THEN RAISE(ABORT,'stay_pass_booking_revision_mismatch') END;
END;

DROP TRIGGER IF EXISTS stay_pass_booking_edit_lock;

CREATE TRIGGER stay_pass_booking_edit_lock BEFORE UPDATE ON appointments
 WHEN EXISTS(SELECT 1 FROM stay_pass_booking_links WHERE booking_id=OLD.id)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_links b JOIN stay_pass_operations o ON o.id=b.hold_operation_id WHERE b.booking_id=OLD.id AND o.result IS NULL AND NEW.cloud_revision=b.converted_revision AND ROUND(NEW.agreed_total*100)=b.cash_cents)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_checkin_commits c JOIN stay_pass_operations o ON o.id=c.operation_id WHERE c.booking_id=OLD.id AND c.stay_id=NEW.stay_id AND o.result IS NULL)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_cancellations c JOIN stay_pass_operations o ON o.id=c.id WHERE c.booking_id=OLD.id AND o.result IS NULL AND NEW.cloud_revision=c.next_revision AND NEW.status=CASE WHEN c.remaining_dogs=0 THEN 'cancelled' ELSE 'pending' END AND NEW.stay_id IS NULL AND NEW.customer_id=OLD.customer_id AND NEW.checkin=OLD.checkin AND NEW.checkout=OLD.checkout AND NEW.charged_nights=OLD.charged_nights AND ROUND(NEW.agreed_total*100)=c.cash_after_cents AND NEW.service_type=OLD.service_type AND NEW.discount_cents=OLD.discount_cents)
  AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_revisions x JOIN stay_pass_operations o ON o.id=x.id WHERE x.booking_id=OLD.id AND o.kind='booking_revision' AND o.result IS NULL AND NEW.status='pending' AND NEW.stay_id IS NULL AND NEW.customer_id=OLD.customer_id AND NEW.cloud_revision=x.next_revision AND NEW.checkin=json_extract(x.form,'$.checkin') AND NEW.checkout=json_extract(x.form,'$.checkout') AND NEW.charged_nights*100=json_extract(x.form,'$.quantity100') AND NEW.service_type=json_extract(x.form,'$.service') AND NEW.note=json_extract(x.form,'$.note') AND NEW.discount_cents=0 AND NEW.rounding_cents=0 AND ROUND(NEW.agreed_total*100)=json_extract(x.after_snapshot,'$.booking_cash_total_cents'))
 BEGIN SELECT RAISE(ABORT,'stay_pass_booking_locked'); END;

DROP TRIGGER IF EXISTS stay_pass_booking_dog_insert_lock;

CREATE TRIGGER stay_pass_booking_dog_insert_lock BEFORE INSERT ON appointment_dogs
 WHEN EXISTS(SELECT 1 FROM stay_pass_booking_links WHERE booking_id=NEW.appointment_id)
  AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_revisions x JOIN stay_pass_operations o ON o.id=x.id WHERE x.booking_id=NEW.appointment_id AND o.kind='booking_revision' AND o.result IS NULL)
 BEGIN SELECT RAISE(ABORT,'stay_pass_booking_locked'); END;

DROP TRIGGER IF EXISTS stay_pass_booking_dog_delete_lock;

CREATE TRIGGER stay_pass_booking_dog_delete_lock BEFORE DELETE ON appointment_dogs
 WHEN EXISTS(SELECT 1 FROM stay_pass_booking_links WHERE booking_id=OLD.appointment_id)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_cancellations c JOIN stay_pass_operations o ON o.id=c.id CROSS JOIN json_each(c.snapshot,'$.dogs') dog WHERE c.booking_id=OLD.appointment_id AND dog.value->>'dog_id'=OLD.dog_id AND c.remaining_dogs>0 AND o.result IS NULL)
  AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_revisions x JOIN stay_pass_operations o ON o.id=x.id WHERE x.booking_id=OLD.appointment_id AND o.kind='booking_revision' AND o.result IS NULL)
 BEGIN SELECT RAISE(ABORT,'stay_pass_booking_locked'); END;

DROP TRIGGER IF EXISTS stay_pass_booking_dog_update_lock;

CREATE TRIGGER stay_pass_booking_dog_update_lock BEFORE UPDATE ON appointment_dogs
 WHEN EXISTS(SELECT 1 FROM stay_pass_booking_links WHERE booking_id=OLD.appointment_id OR booking_id=NEW.appointment_id)
  AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_revisions x JOIN stay_pass_operations o ON o.id=x.id WHERE x.booking_id=OLD.appointment_id AND o.kind='booking_revision' AND o.result IS NULL AND NEW.appointment_id=OLD.appointment_id)
 BEGIN SELECT RAISE(ABORT,'stay_pass_booking_locked'); END;

DROP TRIGGER IF EXISTS stay_pass_booking_clock_update_lock;

CREATE TRIGGER stay_pass_booking_clock_update_lock BEFORE UPDATE OF details,appointment_id,stay_id ON boarding_charges
 WHEN EXISTS(SELECT 1 FROM stay_pass_booking_links WHERE booking_id=OLD.appointment_id OR booking_id=NEW.appointment_id)
 AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_cash_records r JOIN stay_pass_operations o ON o.id=r.id JOIN appointments a ON a.id=r.booking_id
 WHERE r.booking_id=OLD.appointment_id AND o.kind='booking_cash_followup' AND o.result IS NULL AND a.status='pending' AND a.stay_id IS NULL AND r.direction='refund'
 AND NEW.appointment_id IS OLD.appointment_id AND NEW.stay_id IS OLD.stay_id
 AND json_remove(NEW.details,'$.booking_cash_adjustment_cents')=json_remove(OLD.details,'$.booking_cash_adjustment_cents')
 AND json_extract(NEW.details,'$.booking_cash_adjustment_cents')=-(SELECT SUM(amount_cents) FROM stay_pass_booking_cash_records WHERE booking_id=a.id AND direction='refund'))
  AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_revisions x JOIN stay_pass_operations o ON o.id=x.id WHERE x.booking_id=OLD.appointment_id AND o.kind='booking_revision' AND o.result IS NULL)
 BEGIN SELECT RAISE(ABORT,'stay_pass_booking_locked');END;



CREATE TRIGGER IF NOT EXISTS stay_pass_booking_revision_finalize BEFORE UPDATE OF result ON stay_pass_operations WHEN NEW.result IS NOT NULL AND OLD.result IS NULL AND NEW.kind='booking_revision' BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_booking_revisions x JOIN appointments a ON a.id=x.booking_id WHERE x.id=NEW.id AND x.pass_id=NEW.pass_id AND a.status='pending' AND a.stay_id IS NULL AND a.cloud_revision=x.next_revision AND EXISTS(SELECT 1 FROM stay_pass_operations WHERE id=x.release_operation_id AND kind='reservation_release' AND result IS NOT NULL) AND EXISTS(SELECT 1 FROM stay_pass_operations WHERE id=x.hold_operation_id AND kind='reservation_hold' AND result IS NOT NULL)
 AND a.checkin=json_extract(x.form,'$.checkin') AND a.checkout=json_extract(x.form,'$.checkout') AND a.charged_nights*100=json_extract(x.form,'$.quantity100') AND ROUND(a.agreed_total*100)=json_extract(x.after_snapshot,'$.booking_cash_total_cents') AND a.service_type=json_extract(x.form,'$.service') AND a.customer_id=json_extract(x.form,'$.customerId') AND a.note=json_extract(x.form,'$.note') AND a.discount_cents=0 AND a.rounding_cents=0
 AND (SELECT COUNT(*) FROM appointment_dogs WHERE appointment_id=a.id)=x.dog_count
 AND NOT EXISTS(SELECT 1 FROM json_each(x.form,'$.dogs') j WHERE NOT EXISTS(SELECT 1 FROM appointment_dogs ad WHERE ad.appointment_id=a.id AND ad.dog_id=j.value->>'id' AND ad.nightly_rate_cents=j.value->>'rate'))
 AND NOT EXISTS(SELECT 1 FROM json_each(x.after_snapshot,'$.settlement.rows') j WHERE j.value->>'covered_units'!=COALESCE((SELECT SUM(reserved_units) FROM stay_pass_booking_allocations z WHERE z.booking_id=a.id AND z.dog_id=j.value->>'dog_id'),0))
 AND NOT EXISTS(SELECT 1 FROM stay_pass_booking_allocations z WHERE z.booking_id=a.id AND (z.consumed_units!=0 OR z.reserved_units!=0 AND z.dog_id NOT IN(SELECT value->>'id' FROM json_each(x.form,'$.dogs'))))
 AND json_extract((SELECT details FROM boarding_charges WHERE appointment_id=a.id),'$.checkin_time')=json_extract(x.form,'$.checkinTime') AND json_extract((SELECT details FROM boarding_charges WHERE appointment_id=a.id),'$.checkout_time')=json_extract(x.form,'$.checkoutTime')) THEN RAISE(ABORT,'stay_pass_booking_revision_mismatch') END;
END;
INSERT OR IGNORE INTO stay_pass_schema_versions VALUES(26,CURRENT_TIMESTAMP);
