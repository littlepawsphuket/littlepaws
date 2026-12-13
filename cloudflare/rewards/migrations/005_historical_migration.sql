-- Additive evidence only. Applying this schema grants no membership or credit.
CREATE TABLE IF NOT EXISTS rewards_migration_runs(
 plan_hash TEXT PRIMARY KEY,report_hash TEXT NOT NULL,source_hash TEXT NOT NULL,
 launch_at TEXT NOT NULL,approved_at TEXT NOT NULL,recorded_at TEXT NOT NULL,
 actor_id INTEGER NOT NULL REFERENCES app_users(id),approval TEXT NOT NULL CHECK(json_valid(approval))
);
CREATE TABLE IF NOT EXISTS rewards_migration_claims(
 customer_id INTEGER PRIMARY KEY REFERENCES customers(id),plan_hash TEXT NOT NULL REFERENCES rewards_migration_runs(plan_hash),
 recorded_at TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES app_users(id)
);
CREATE TABLE IF NOT EXISTS rewards_migration_customer_commits(
 customer_id INTEGER PRIMARY KEY REFERENCES rewards_migration_claims(customer_id),member_id INTEGER NOT NULL UNIQUE REFERENCES rewards_memberships(id),
 plan_hash TEXT NOT NULL REFERENCES rewards_migration_runs(plan_hash),recorded_at TEXT NOT NULL,
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),actor_id INTEGER NOT NULL REFERENCES app_users(id)
);
CREATE TABLE IF NOT EXISTS rewards_period_opening_spending(
 period_id TEXT PRIMARY KEY REFERENCES rewards_membership_periods(id),
 amount_cents INTEGER NOT NULL CHECK(typeof(amount_cents)='integer' AND amount_cents>=0),
 sources TEXT NOT NULL CHECK(json_valid(sources)),plan_hash TEXT NOT NULL REFERENCES rewards_migration_runs(plan_hash)
);
CREATE TRIGGER IF NOT EXISTS rewards_migration_run_no_update BEFORE UPDATE ON rewards_migration_runs BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_migration_run_no_delete BEFORE DELETE ON rewards_migration_runs BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_migration_claim_no_update BEFORE UPDATE ON rewards_migration_claims BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_migration_claim_no_delete BEFORE DELETE ON rewards_migration_claims BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_migration_commit_no_update BEFORE UPDATE ON rewards_migration_customer_commits BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_migration_commit_no_delete BEFORE DELETE ON rewards_migration_customer_commits BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_period_opening_no_update BEFORE UPDATE ON rewards_period_opening_spending BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_period_opening_no_delete BEFORE DELETE ON rewards_period_opening_spending BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_period_opening_validate BEFORE INSERT ON rewards_period_opening_spending BEGIN
 SELECT CASE WHEN NEW.amount_cents!=COALESCE((SELECT SUM(json_extract(value,'$.amount_cents')) FROM json_each(NEW.sources)),0)
  OR (SELECT COUNT(*) FROM json_each(NEW.sources))!=(SELECT COUNT(DISTINCT json_extract(value,'$.id')) FROM json_each(NEW.sources))
  OR EXISTS(SELECT 1 FROM json_each(NEW.sources) j LEFT JOIN rewards_spending_transactions s ON s.id=json_extract(j.value,'$.id')
   JOIN rewards_membership_periods p ON p.id=NEW.period_id LEFT JOIN rewards_migration_claims c ON c.customer_id=(SELECT customer_id FROM rewards_memberships WHERE id=p.member_id)
   WHERE s.id IS NULL OR s.member_id!=p.member_id OR s.kind!='stay_pass' OR s.amount_cents!=json_extract(j.value,'$.amount_cents') OR c.plan_hash IS NOT NEW.plan_hash)
  OR EXISTS(SELECT 1 FROM json_each(NEW.sources) j JOIN rewards_period_opening_spending old JOIN json_each(old.sources) old_source ON json_extract(old_source.value,'$.id')=json_extract(j.value,'$.id'))
 THEN RAISE(ABORT,'rewards_opening_source_invalid') END;
END;

INSERT OR IGNORE INTO rewards_schema_versions VALUES(5,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
