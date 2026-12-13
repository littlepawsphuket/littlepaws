-- Policy activation is a separate owner-approved dated record. Schema alone grants nothing.
CREATE TABLE IF NOT EXISTS rewards_pass_stamp_policies(
 id TEXT PRIMARY KEY,effective_at TEXT NOT NULL UNIQUE,reason TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES app_users(id),recorded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rewards_pass_earning_sources(
 stay_id INTEGER PRIMARY KEY REFERENCES stays(id),agreement_id TEXT NOT NULL UNIQUE REFERENCES rewards_service_agreements(id),
 policy_id TEXT NOT NULL REFERENCES rewards_pass_stamp_policies(id),checkout_operation_id TEXT NOT NULL UNIQUE,source_hash TEXT NOT NULL,recorded_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS rewards_pass_stamp_policy_no_update BEFORE UPDATE ON rewards_pass_stamp_policies BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_pass_stamp_policy_no_delete BEFORE DELETE ON rewards_pass_stamp_policies BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_pass_earning_no_update BEFORE UPDATE ON rewards_pass_earning_sources BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_pass_earning_no_delete BEFORE DELETE ON rewards_pass_earning_sources BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
INSERT OR IGNORE INTO rewards_schema_versions VALUES(11,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
