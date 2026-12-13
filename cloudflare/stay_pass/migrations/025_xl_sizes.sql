-- Preserve every existing row, index and dependent protective trigger. Run atomically.

PRAGMA defer_foreign_keys=ON;

DROP TRIGGER IF EXISTS "stay_pass_lot_projection_guard";

DROP TRIGGER IF EXISTS "stay_pass_snapshot_no_update";

DROP TRIGGER IF EXISTS "stay_pass_payment_validate";

DROP TRIGGER IF EXISTS "stay_pass_renewal_validate";

DROP TRIGGER IF EXISTS "stay_pass_lifecycle_guard";

DROP TRIGGER IF EXISTS "stay_pass_expiry_guard";

DROP TRIGGER IF EXISTS "stay_pass_lot_expiry_guard";

DROP TRIGGER IF EXISTS "stay_pass_lifecycle_finalize";

DROP TRIGGER IF EXISTS "stay_pass_transfer_insert_guard";

DROP TRIGGER IF EXISTS "stay_pass_owner_guard";

DROP TRIGGER IF EXISTS "stay_pass_transfer_finalize";

DROP TRIGGER IF EXISTS "stay_pass_pet_change_insert";

DROP TRIGGER IF EXISTS "stay_pass_pet_change_finalize";

CREATE TABLE stay_passes_xl_copy AS SELECT * FROM stay_passes;

CREATE TABLE stay_passes_xl_new(
 id TEXT PRIMARY KEY, pass_number TEXT NOT NULL UNIQUE, customer_id INTEGER NOT NULL REFERENCES customers(id),
 plan_version_id TEXT NOT NULL REFERENCES stay_pass_plan_versions(id), price_version_id TEXT NOT NULL REFERENCES stay_pass_price_versions(id),
 policy_version_id TEXT NOT NULL REFERENCES stay_pass_policy_versions(id),
 size TEXT NOT NULL CHECK(size IN('small','medium','large','xl')),
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)), purchase_at TEXT NOT NULL, expires_at TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN('pending_payment','active','fully_used','expired','cancelled','refund_pending','refunded')),
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0), CHECK(expires_at>purchase_at)
);

DROP TABLE stay_passes;

ALTER TABLE stay_passes_xl_new RENAME TO stay_passes;

INSERT INTO stay_passes SELECT * FROM stay_passes_xl_copy;

DROP TABLE stay_passes_xl_copy;

CREATE INDEX ix_stay_pass_owner ON stay_passes(customer_id,status,expires_at);

CREATE TABLE dog_breeds_xl_copy AS SELECT * FROM dog_breeds;

CREATE TABLE dog_breeds_xl_new (
 id TEXT PRIMARY KEY,name_th TEXT NOT NULL,name_en TEXT NOT NULL,
 size TEXT NOT NULL CHECK(size IN ('small','medium','large','xl')),
 aliases TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(aliases)),
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),
 revision INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL
);

DROP TABLE dog_breeds;

ALTER TABLE dog_breeds_xl_new RENAME TO dog_breeds;

INSERT INTO dog_breeds SELECT * FROM dog_breeds_xl_copy;

DROP TABLE dog_breeds_xl_copy;

CREATE TRIGGER stay_pass_lot_projection_guard BEFORE UPDATE OF remaining_units,reserved_units,refund_held_units ON stay_pass_credit_lots
 WHEN OLD.remaining_units!=NEW.remaining_units OR OLD.reserved_units!=NEW.reserved_units OR OLD.refund_held_units!=NEW.refund_held_units
 BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_credit_transactions t JOIN stay_pass_operations o ON o.id=t.operation_id
 JOIN stay_passes p ON p.id=o.pass_id WHERE t.lot_id=OLD.id AND o.result IS NULL AND p.revision=o.expected_revision
 AND t.before_units=OLD.remaining_units AND t.after_units=NEW.remaining_units
 AND t.before_reserved=OLD.reserved_units AND t.after_reserved=NEW.reserved_units
 AND t.before_refund_held=OLD.refund_held_units AND t.after_refund_held=NEW.refund_held_units)
 THEN RAISE(ABORT,'stay_pass_ledger_required') END;
END;

CREATE TRIGGER stay_pass_snapshot_no_update BEFORE UPDATE OF snapshot,plan_version_id,price_version_id,policy_version_id,size,purchase_at ON stay_passes
 BEGIN SELECT RAISE(ABORT,'stay_pass_immutable'); END;

CREATE TRIGGER stay_pass_payment_validate BEFORE INSERT ON stay_pass_payment_links BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM transactions t JOIN stay_passes p ON p.id=NEW.pass_id WHERE t.id=NEW.transaction_id
 AND t.customer_id=p.customer_id AND CAST(ROUND(t.amount*100) AS INTEGER)=NEW.amount_cents
 AND ((NEW.purpose='sale' AND t.kind='income') OR (NEW.purpose='refund' AND t.kind='refund') OR NEW.purpose='reversal'))
 THEN RAISE(ABORT,'stay_pass_invalid_payment') END;
END;

CREATE TRIGGER stay_pass_renewal_validate BEFORE INSERT ON stay_pass_renewals BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_passes old JOIN stay_passes fresh ON fresh.id=NEW.new_pass_id
  JOIN stay_pass_operations outgoing ON outgoing.id=NEW.source_operation_id AND outgoing.pass_id=old.id AND outgoing.kind='renewal_transfer_out'
  JOIN stay_pass_operations incoming ON incoming.id=NEW.target_operation_id AND incoming.pass_id=fresh.id AND incoming.kind='renewal_carry_forward'
  WHERE old.id=NEW.old_pass_id AND old.customer_id=fresh.customer_id AND old.size=fresh.size
   AND fresh.purchase_at<old.expires_at AND outgoing.result IS NULL AND incoming.result IS NULL
   AND NEW.carried_units=-(SELECT COALESCE(SUM(delta_units),0) FROM stay_pass_credit_transactions WHERE operation_id=outgoing.id)
   AND NEW.carried_units=(SELECT COALESCE(SUM(delta_units),0) FROM stay_pass_credit_transactions WHERE operation_id=incoming.id)
   AND NEW.origin_value_cents=(SELECT COALESCE(SUM(origin_value_cents),0) FROM stay_pass_credit_lots WHERE pass_id=fresh.id AND source_kind='carry_forward')
   AND NOT EXISTS(SELECT 1 FROM stay_pass_credit_lots target LEFT JOIN stay_pass_credit_lots source ON source.id=target.source_lot_id
    WHERE target.pass_id=fresh.id AND target.source_kind='carry_forward' AND (source.id IS NULL OR source.pass_id!=old.id OR target.expires_at!=fresh.expires_at
     OR target.origin_value_cents*source.issued_units!=source.origin_value_cents*target.issued_units
     OR NOT EXISTS(SELECT 1 FROM stay_pass_credit_transactions t WHERE t.operation_id=outgoing.id AND t.lot_id=source.id AND t.kind='renewal_transfer_out' AND -t.delta_units=target.issued_units)))
   AND NEW.old_excess_units=(SELECT COALESCE(SUM(remaining_units),0) FROM stay_pass_credit_lots WHERE pass_id=old.id))
  THEN RAISE(ABORT,'stay_pass_renewal_mismatch') END;
END;

CREATE TRIGGER stay_pass_lifecycle_guard BEFORE INSERT ON stay_pass_lifecycle_events BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_passes p ON p.id=o.pass_id WHERE o.id=NEW.id AND o.pass_id=NEW.pass_id AND o.result IS NULL AND o.expected_revision=p.revision AND p.expires_at=NEW.old_expiry AND o.kind=CASE NEW.kind WHEN 'extension' THEN 'validity_extension' ELSE 'expiration' END) THEN RAISE(ABORT,'stay_pass_lifecycle_mismatch') END;
END;

CREATE TRIGGER stay_pass_expiry_guard BEFORE UPDATE OF expires_at ON stay_passes WHEN NEW.expires_at!=OLD.expires_at BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_lifecycle_events e JOIN stay_pass_operations o ON o.id=e.id WHERE e.pass_id=OLD.id AND e.kind='extension' AND e.old_expiry=OLD.expires_at AND e.new_expiry=NEW.expires_at AND o.result IS NULL AND o.expected_revision=OLD.revision) THEN RAISE(ABORT,'stay_pass_extension_required') END;
END;

CREATE TRIGGER stay_pass_lot_expiry_guard BEFORE UPDATE OF expires_at ON stay_pass_credit_lots WHEN NEW.expires_at!=OLD.expires_at BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_lifecycle_events e JOIN stay_pass_operations o ON o.id=e.id JOIN stay_passes p ON p.id=e.pass_id WHERE e.pass_id=OLD.pass_id AND e.kind='extension' AND e.old_expiry=OLD.expires_at AND e.new_expiry=NEW.expires_at AND o.result IS NULL AND o.expected_revision=p.revision) THEN RAISE(ABORT,'stay_pass_extension_required') END;
END;

CREATE TRIGGER stay_pass_lifecycle_finalize BEFORE UPDATE OF result ON stay_pass_operations WHEN NEW.result IS NOT NULL AND OLD.result IS NULL AND NEW.kind IN('validity_extension','expiration') BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_lifecycle_events e JOIN stay_passes p ON p.id=e.pass_id WHERE e.id=NEW.id AND p.expires_at=e.new_expiry
 AND ((e.kind='expiration' AND p.status='expired' AND NOT EXISTS(SELECT 1 FROM stay_pass_credit_lots WHERE pass_id=p.id AND remaining_units>0) AND e.units=COALESCE((SELECT -SUM(delta_units) FROM stay_pass_credit_transactions WHERE operation_id=NEW.id AND kind='expiration'),0))
 OR (e.kind='extension' AND e.units=COALESCE((SELECT SUM(delta_units) FROM stay_pass_credit_transactions WHERE operation_id=NEW.id),0) AND NOT EXISTS(SELECT 1 FROM stay_pass_credit_transactions t LEFT JOIN stay_pass_credit_transactions original ON original.id=t.reversal_of WHERE t.operation_id=NEW.id AND (t.kind!='reversal' OR original.kind!='expiration' OR original.id IS NULL)) AND NOT EXISTS(SELECT 1 FROM stay_pass_credit_lots WHERE pass_id=p.id AND expires_at!=e.new_expiry)))) THEN RAISE(ABORT,'stay_pass_lifecycle_mismatch') END;
END;

CREATE TRIGGER stay_pass_transfer_insert_guard BEFORE INSERT ON stay_pass_transfers BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_passes p ON p.id=o.pass_id JOIN customers c ON c.id=NEW.new_customer_id WHERE o.id=NEW.id AND o.result IS NULL AND o.kind='ownership_transfer' AND o.pass_id=NEW.pass_id AND o.expected_revision=p.revision AND p.customer_id=NEW.old_customer_id AND c.archived=0) THEN RAISE(ABORT,'stay_pass_transfer_mismatch') END;
END;

CREATE TRIGGER stay_pass_owner_guard BEFORE UPDATE OF customer_id ON stay_passes WHEN NEW.customer_id!=OLD.customer_id BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_transfers t JOIN stay_pass_operations o ON o.id=t.id WHERE t.pass_id=OLD.id AND t.old_customer_id=OLD.customer_id AND t.new_customer_id=NEW.customer_id AND o.result IS NULL AND o.expected_revision=OLD.revision) THEN RAISE(ABORT,'stay_pass_transfer_required') END;
END;

CREATE TRIGGER stay_pass_transfer_finalize BEFORE UPDATE OF result ON stay_pass_operations WHEN OLD.result IS NULL AND NEW.result IS NOT NULL AND NEW.kind='ownership_transfer' BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_transfers t JOIN stay_passes p ON p.id=t.pass_id WHERE t.id=NEW.id AND p.customer_id=t.new_customer_id
 AND (SELECT COUNT(*) FROM stay_pass_pets WHERE pass_id=p.id)=json_array_length(t.snapshot,'$.new_pets')
 AND NOT EXISTS(SELECT 1 FROM stay_pass_pets pp JOIN dogs d ON d.id=pp.dog_id WHERE pp.pass_id=p.id AND (d.customer_id!=p.customer_id OR d.size!=p.size OR d.archived!=0 OR pp.photo_consent!=0))
 AND NOT EXISTS(SELECT 1 FROM json_each(t.snapshot,'$.new_pets') j WHERE NOT EXISTS(SELECT 1 FROM stay_pass_pets WHERE pass_id=p.id AND dog_id=j.value->>'id')))
 OR EXISTS(SELECT 1 FROM stay_pass_credit_transactions WHERE operation_id=NEW.id) THEN RAISE(ABORT,'stay_pass_transfer_mismatch') END;
END;

CREATE TRIGGER stay_pass_pet_change_insert BEFORE INSERT ON stay_pass_pet_changes BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_operations o JOIN stay_passes p ON p.id=o.pass_id WHERE o.id=NEW.id AND o.result IS NULL AND o.kind='pet_registration' AND o.pass_id=NEW.pass_id AND o.expected_revision=p.revision AND p.customer_id=NEW.customer_id) THEN RAISE(ABORT,'stay_pass_pet_change_mismatch') END;
END;

CREATE TRIGGER stay_pass_pet_change_finalize BEFORE UPDATE OF result ON stay_pass_operations WHEN OLD.result IS NULL AND NEW.result IS NOT NULL AND NEW.kind='pet_registration' BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_pass_pet_changes t JOIN stay_passes p ON p.id=t.pass_id WHERE t.id=NEW.id AND p.customer_id=t.customer_id
 AND (SELECT COUNT(*) FROM stay_pass_pets WHERE pass_id=p.id)=json_array_length(t.snapshot,'$.new_pets')
 AND NOT EXISTS(SELECT 1 FROM stay_pass_pets pp JOIN dogs d ON d.id=pp.dog_id WHERE pp.pass_id=p.id AND (d.customer_id!=p.customer_id OR d.size!=p.size OR d.archived!=0))
 AND NOT EXISTS(SELECT 1 FROM json_each(t.snapshot,'$.new_pets') j WHERE NOT EXISTS(SELECT 1 FROM stay_pass_pets WHERE pass_id=p.id AND dog_id=j.value->>'id' AND photo_consent=j.value->>'photo_consent')))
 OR EXISTS(SELECT 1 FROM stay_pass_credit_transactions WHERE operation_id=NEW.id) THEN RAISE(ABORT,'stay_pass_pet_change_mismatch') END;
END;

INSERT OR IGNORE INTO stay_pass_schema_versions(version,applied_at) VALUES(25,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
