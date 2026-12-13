CREATE TABLE IF NOT EXISTS rewards_membership_periods(
 id TEXT PRIMARY KEY,member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),
 starts_at TEXT NOT NULL,expires_at TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN('first_pass','qualification','renewal','migration')),
 source_operation_id TEXT NOT NULL UNIQUE REFERENCES rewards_operations(id),
 qualification_floor TEXT NOT NULL,start_sequence INTEGER NOT NULL DEFAULT 0 CHECK(start_sequence>=0),threshold_cents INTEGER NOT NULL CHECK(typeof(threshold_cents)='integer' AND threshold_cents>0),
 CHECK(starts_at<expires_at),UNIQUE(member_id,starts_at,expires_at)
);
CREATE INDEX IF NOT EXISTS ix_rewards_periods_member ON rewards_membership_periods(member_id,starts_at,expires_at);
CREATE TRIGGER IF NOT EXISTS rewards_period_no_update BEFORE UPDATE ON rewards_membership_periods BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_period_no_delete BEFORE DELETE ON rewards_membership_periods BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
INSERT OR IGNORE INTO rewards_schema_versions VALUES(2,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
