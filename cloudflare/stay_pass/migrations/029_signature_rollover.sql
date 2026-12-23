-- Run in a single atomic D1 batch with the catalogue guards in ops/signature_pricing.mjs.
-- A table copy is necessary because the old column CHECK caps every contract at 12 quarters.
-- Reproduce the v25 trigger, adding a contract-specific ceiling before the existing ledger checks.
CREATE TABLE stay_pass_renewals_v29(
 id TEXT PRIMARY KEY,old_pass_id TEXT NOT NULL UNIQUE REFERENCES stay_passes(id),
 new_pass_id TEXT NOT NULL UNIQUE REFERENCES stay_passes(id),
 source_operation_id TEXT NOT NULL UNIQUE REFERENCES stay_pass_operations(id),
 target_operation_id TEXT NOT NULL UNIQUE REFERENCES stay_pass_operations(id),
 carried_units INTEGER NOT NULL CHECK(typeof(carried_units)='integer' AND carried_units BETWEEN 0 AND 20),
 origin_value_cents INTEGER NOT NULL CHECK(typeof(origin_value_cents)='integer' AND origin_value_cents>=0),
 old_excess_units INTEGER NOT NULL CHECK(typeof(old_excess_units)='integer' AND old_excess_units>=0),
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),recorded_at TEXT NOT NULL,
 actor_id INTEGER NOT NULL REFERENCES app_users(id),reason TEXT NOT NULL CHECK(length(trim(reason))>0),
 CHECK(old_pass_id!=new_pass_id)
);
-- statement
INSERT INTO stay_pass_renewals_v29 SELECT * FROM stay_pass_renewals;
-- statement
CREATE TABLE lp_renewal_copy_check(ok INTEGER NOT NULL CHECK(ok=1));
-- statement
INSERT INTO lp_renewal_copy_check SELECT
 NOT EXISTS(SELECT * FROM stay_pass_renewals EXCEPT SELECT * FROM stay_pass_renewals_v29)
 AND NOT EXISTS(SELECT * FROM stay_pass_renewals_v29 EXCEPT SELECT * FROM stay_pass_renewals);
-- statement
DROP TABLE lp_renewal_copy_check;
-- statement
DROP TABLE stay_pass_renewals;
-- statement
ALTER TABLE stay_pass_renewals_v29 RENAME TO stay_pass_renewals;
-- statement
CREATE INDEX IF NOT EXISTS ix_stay_pass_renewal_time ON stay_pass_renewals(recorded_at,id);
-- statement
CREATE TRIGGER IF NOT EXISTS stay_pass_renewal_validate BEFORE INSERT ON stay_pass_renewals BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM stay_passes old JOIN stay_passes fresh ON fresh.id=NEW.new_pass_id
  JOIN stay_pass_operations outgoing ON outgoing.id=NEW.source_operation_id AND outgoing.pass_id=old.id AND outgoing.kind='renewal_transfer_out'
  JOIN stay_pass_operations incoming ON incoming.id=NEW.target_operation_id AND incoming.pass_id=fresh.id AND incoming.kind='renewal_carry_forward'
  WHERE old.id=NEW.old_pass_id AND old.customer_id=fresh.customer_id AND old.size=fresh.size
   AND NEW.carried_units<=CASE WHEN json_extract(old.snapshot,'$.collection')='signature'
     AND json_extract(old.snapshot,'$.rollover_limit_units')=20 AND json_extract(old.snapshot,'$.credit_units')=180 THEN 20 ELSE 12 END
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
-- statement
CREATE TRIGGER IF NOT EXISTS stay_pass_renewal_no_update BEFORE UPDATE ON stay_pass_renewals BEGIN SELECT RAISE(ABORT,'stay_pass_immutable'); END;
-- statement
CREATE TRIGGER IF NOT EXISTS stay_pass_renewal_no_delete BEFORE DELETE ON stay_pass_renewals BEGIN SELECT RAISE(ABORT,'stay_pass_immutable'); END;
-- statement
INSERT OR IGNORE INTO stay_pass_schema_versions(version,applied_at) VALUES(29,CURRENT_TIMESTAMP);
