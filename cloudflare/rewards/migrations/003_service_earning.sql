-- Rewards evidence only. Never inserts or reprices legacy cash transactions.
CREATE TABLE IF NOT EXISTS rewards_service_agreements(
 id TEXT PRIMARY KEY,member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),
 booking_id INTEGER REFERENCES appointments(id),direct_stay_id INTEGER REFERENCES stays(id),
 source_revision TEXT NOT NULL,snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),
 snapshot_hash TEXT NOT NULL,recorded_at TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES app_users(id),
 CHECK((booking_id IS NOT NULL AND direct_stay_id IS NULL) OR (booking_id IS NULL AND direct_stay_id IS NOT NULL)),
 UNIQUE(booking_id,source_revision),UNIQUE(direct_stay_id,source_revision)
);
CREATE INDEX IF NOT EXISTS ix_rewards_agreement_member ON rewards_service_agreements(member_id,recorded_at);
CREATE TABLE IF NOT EXISTS rewards_receipt_imports(
 transaction_id INTEGER PRIMARY KEY REFERENCES transactions(id),agreement_id TEXT NOT NULL REFERENCES rewards_service_agreements(id),
 operation_id TEXT NOT NULL UNIQUE REFERENCES rewards_operations(id),source_hash TEXT NOT NULL,
 allocated_cents INTEGER NOT NULL CHECK(typeof(allocated_cents)='integer' AND allocated_cents>=0),
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot))
);
CREATE TABLE IF NOT EXISTS rewards_receipt_allocations(
 id TEXT PRIMARY KEY,transaction_id INTEGER NOT NULL REFERENCES rewards_receipt_imports(transaction_id),
 line_key TEXT NOT NULL,amount_cents INTEGER NOT NULL CHECK(typeof(amount_cents)='integer' AND amount_cents>0),
 qualifying INTEGER NOT NULL CHECK(qualifying IN(0,1)),UNIQUE(transaction_id,line_key)
);
CREATE TABLE IF NOT EXISTS rewards_stay_earning_commits(
 stay_id INTEGER PRIMARY KEY REFERENCES stays(id),agreement_id TEXT NOT NULL REFERENCES rewards_service_agreements(id),
 operation_id TEXT NOT NULL UNIQUE REFERENCES rewards_operations(id),
 awarded_units INTEGER NOT NULL CHECK(typeof(awarded_units)='integer' AND awarded_units>=0),
 source_hash TEXT NOT NULL,earned_at TEXT NOT NULL,snapshot TEXT NOT NULL CHECK(json_valid(snapshot))
);
CREATE TABLE IF NOT EXISTS rewards_reconciliation_jobs(
 target_key TEXT PRIMARY KEY,booking_id INTEGER REFERENCES appointments(id),stay_id INTEGER REFERENCES stays(id),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(typeof(revision)='integer' AND revision>0),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','review')),updated_at TEXT NOT NULL,
 CHECK((booking_id IS NOT NULL AND stay_id IS NULL) OR (booking_id IS NULL AND stay_id IS NOT NULL))
);
CREATE TRIGGER IF NOT EXISTS rewards_agreement_no_update BEFORE UPDATE ON rewards_service_agreements BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_agreement_no_delete BEFORE DELETE ON rewards_service_agreements BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_receipt_no_update BEFORE UPDATE ON rewards_receipt_imports BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_receipt_no_delete BEFORE DELETE ON rewards_receipt_imports BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_receipt_lines_no_update BEFORE UPDATE ON rewards_receipt_allocations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_receipt_lines_no_delete BEFORE DELETE ON rewards_receipt_allocations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_earned_no_update BEFORE UPDATE ON rewards_stay_earning_commits BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_earned_no_delete BEFORE DELETE ON rewards_stay_earning_commits BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
INSERT OR IGNORE INTO rewards_schema_versions VALUES(3,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
