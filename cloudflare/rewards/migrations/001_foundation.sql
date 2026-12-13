-- Additive development migration. No enrolment, legacy repricing or financial writes.
CREATE TABLE IF NOT EXISTS rewards_schema_versions(version INTEGER PRIMARY KEY,applied_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS rewards_memberships(
 id INTEGER PRIMARY KEY AUTOINCREMENT,customer_id INTEGER NOT NULL UNIQUE REFERENCES customers(id),
 member_number TEXT UNIQUE,joined_at TEXT NOT NULL,tier TEXT NOT NULL DEFAULT 'member' CHECK(tier IN('member','vip')),
 vip_starts_at TEXT,vip_expires_at TEXT,first_pass_upgrade_source TEXT UNIQUE,
 assessment_floor TEXT,assessment_sequence INTEGER NOT NULL DEFAULT 0,revision INTEGER NOT NULL DEFAULT 0 CHECK(typeof(revision)='integer' AND revision>=0),
 CHECK((vip_starts_at IS NULL AND vip_expires_at IS NULL) OR vip_starts_at<vip_expires_at)
);
CREATE TABLE IF NOT EXISTS rewards_operations(
 id TEXT PRIMARY KEY,member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),
 request_key TEXT NOT NULL UNIQUE,request_hash TEXT NOT NULL,kind TEXT NOT NULL,
 expected_revision INTEGER NOT NULL CHECK(typeof(expected_revision)='integer' AND expected_revision>=0),
 actor_id INTEGER NOT NULL REFERENCES app_users(id),recorded_at TEXT NOT NULL,reason TEXT NOT NULL CHECK(length(trim(reason))>0),
 UNIQUE(member_id,expected_revision)
);
CREATE TRIGGER IF NOT EXISTS rewards_operation_revision BEFORE INSERT ON rewards_operations BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM rewards_memberships WHERE id=NEW.member_id AND revision=NEW.expected_revision)
 THEN RAISE(ABORT,'rewards_conflict') END;
END;
CREATE TRIGGER IF NOT EXISTS rewards_operation_advance AFTER INSERT ON rewards_operations BEGIN
 UPDATE rewards_memberships SET revision=revision+1 WHERE id=NEW.member_id;
END;
CREATE TABLE IF NOT EXISTS rewards_stamp_batches(
 id TEXT PRIMARY KEY,member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),
 issued_operation_id TEXT NOT NULL UNIQUE REFERENCES rewards_operations(id),source_reference TEXT NOT NULL UNIQUE,
 earned_at TEXT NOT NULL,expires_at TEXT NOT NULL,CHECK(earned_at<expires_at)
);
CREATE INDEX IF NOT EXISTS ix_rewards_batch_fifo ON rewards_stamp_batches(member_id,earned_at,id,expires_at);
CREATE TABLE IF NOT EXISTS rewards_stamp_transactions(
 id TEXT PRIMARY KEY,operation_id TEXT NOT NULL REFERENCES rewards_operations(id),
 batch_id TEXT NOT NULL REFERENCES rewards_stamp_batches(id),
 kind TEXT NOT NULL CHECK(kind IN('earn','redeem','restore','expire','adjustment','reversal')),
 delta_units INTEGER NOT NULL CHECK(typeof(delta_units)='integer' AND delta_units!=0 AND abs(delta_units)<=9007199254740991),
 reference TEXT NOT NULL,UNIQUE(operation_id,batch_id),
 CHECK((kind IN('earn','restore') AND delta_units>0) OR (kind IN('redeem','expire') AND delta_units<0) OR kind IN('adjustment','reversal'))
);
CREATE INDEX IF NOT EXISTS ix_rewards_stamp_batch ON rewards_stamp_transactions(batch_id);
CREATE TRIGGER IF NOT EXISTS rewards_stamp_validate BEFORE INSERT ON rewards_stamp_transactions BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM rewards_operations o JOIN rewards_stamp_batches b ON b.member_id=o.member_id
  WHERE o.id=NEW.operation_id AND b.id=NEW.batch_id)
 THEN RAISE(ABORT,'rewards_wrong_family') END;
 SELECT CASE WHEN COALESCE((SELECT SUM(delta_units) FROM rewards_stamp_transactions WHERE batch_id=NEW.batch_id),0)+NEW.delta_units<0
 THEN RAISE(ABORT,'rewards_insufficient_stamps') END;
 SELECT CASE WHEN NEW.kind='redeem' AND EXISTS(SELECT 1 FROM rewards_stamp_batches b JOIN rewards_operations o ON o.id=NEW.operation_id
  WHERE b.id=NEW.batch_id AND (b.expires_at<=o.recorded_at OR b.earned_at>o.recorded_at))
 THEN RAISE(ABORT,'rewards_expired_batch') END;
END;
CREATE TABLE IF NOT EXISTS rewards_spending_transactions(
 sequence INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT NOT NULL UNIQUE,member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),
 source_transaction_id INTEGER NOT NULL REFERENCES transactions(id),source_line TEXT NOT NULL,source_hash TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN('boarding','daycare','stay_pass','reversal')),
 amount_cents INTEGER NOT NULL CHECK(typeof(amount_cents)='integer' AND amount_cents!=0),
 occurred_at TEXT NOT NULL,recorded_at TEXT NOT NULL,UNIQUE(source_transaction_id,source_line),
 CHECK((kind='reversal' AND amount_cents<0) OR (kind!='reversal' AND amount_cents>0))
);
CREATE INDEX IF NOT EXISTS ix_rewards_spending_member ON rewards_spending_transactions(member_id,occurred_at);
CREATE TABLE IF NOT EXISTS rewards_membership_history(
 id TEXT PRIMARY KEY,member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),kind TEXT NOT NULL,
 source_reference TEXT NOT NULL UNIQUE,before_data TEXT NOT NULL CHECK(json_valid(before_data)),
 after_data TEXT NOT NULL CHECK(json_valid(after_data)),recorded_at TEXT NOT NULL,actor_id INTEGER REFERENCES app_users(id)
);
CREATE TABLE IF NOT EXISTS rewards_audit_logs(
 id TEXT PRIMARY KEY,operation_id TEXT UNIQUE REFERENCES rewards_operations(id),member_id INTEGER REFERENCES rewards_memberships(id),
 action TEXT NOT NULL,reason TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES app_users(id),recorded_at TEXT NOT NULL,
 before_data TEXT NOT NULL CHECK(json_valid(before_data)),after_data TEXT NOT NULL CHECK(json_valid(after_data))
);
CREATE TABLE IF NOT EXISTS rewards_timeline_permissions(
 member_id INTEGER PRIMARY KEY REFERENCES rewards_memberships(id),badge_enabled INTEGER NOT NULL DEFAULT 1 CHECK(badge_enabled IN(0,1)),
 theme_enabled INTEGER NOT NULL DEFAULT 1 CHECK(theme_enabled IN(0,1)),summary_enabled INTEGER NOT NULL DEFAULT 0 CHECK(summary_enabled IN(0,1)),
 stamp_balance_enabled INTEGER NOT NULL DEFAULT 0 CHECK(stamp_balance_enabled IN(0,1)),
 stamp_expiry_enabled INTEGER NOT NULL DEFAULT 0 CHECK(stamp_expiry_enabled IN(0,1)),vip_expiry_enabled INTEGER NOT NULL DEFAULT 0 CHECK(vip_expiry_enabled IN(0,1)),
 progress_enabled INTEGER NOT NULL DEFAULT 0 CHECK(progress_enabled IN(0,1)),welcome_enabled INTEGER NOT NULL DEFAULT 1 CHECK(welcome_enabled IN(0,1)),
 revision INTEGER NOT NULL DEFAULT 0 CHECK(typeof(revision)='integer' AND revision>=0),updated_at TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES app_users(id)
);
CREATE TABLE IF NOT EXISTS rewards_exceptions(
 id TEXT PRIMARY KEY,member_id INTEGER REFERENCES rewards_memberships(id),source_reference TEXT NOT NULL UNIQUE,
 code TEXT NOT NULL,details TEXT NOT NULL CHECK(json_valid(details)),status TEXT NOT NULL CHECK(status IN('open','reviewed')),
 recorded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rewards_settings_versions(
 id TEXT PRIMARY KEY,version INTEGER NOT NULL UNIQUE,effective_at TEXT NOT NULL UNIQUE,
 config TEXT NOT NULL CHECK(json_valid(config)),reason TEXT NOT NULL,recorded_at TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES app_users(id)
);
CREATE TABLE IF NOT EXISTS rewards_notifications(
 id TEXT PRIMARY KEY,member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),event_key TEXT NOT NULL UNIQUE,
 kind TEXT NOT NULL,payload TEXT NOT NULL CHECK(json_valid(payload)),recorded_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS rewards_ledger_no_update BEFORE UPDATE ON rewards_stamp_transactions BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_ledger_no_delete BEFORE DELETE ON rewards_stamp_transactions BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_lots_no_update BEFORE UPDATE ON rewards_stamp_batches BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_lots_no_delete BEFORE DELETE ON rewards_stamp_batches BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_operations_no_update BEFORE UPDATE ON rewards_operations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_operations_no_delete BEFORE DELETE ON rewards_operations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_audit_no_update BEFORE UPDATE ON rewards_audit_logs BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_audit_no_delete BEFORE DELETE ON rewards_audit_logs BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_spending_no_update BEFORE UPDATE ON rewards_spending_transactions BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_spending_no_delete BEFORE DELETE ON rewards_spending_transactions BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_history_no_update BEFORE UPDATE ON rewards_membership_history BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_history_no_delete BEFORE DELETE ON rewards_membership_history BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_settings_no_update BEFORE UPDATE ON rewards_settings_versions BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_settings_no_delete BEFORE DELETE ON rewards_settings_versions BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
INSERT OR IGNORE INTO rewards_schema_versions VALUES(1,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
