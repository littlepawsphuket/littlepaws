CREATE TABLE IF NOT EXISTS rewards_redemptions(
 id TEXT PRIMARY KEY,operation_id TEXT NOT NULL UNIQUE REFERENCES rewards_operations(id),member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),
 booking_id INTEGER NOT NULL UNIQUE REFERENCES appointments(id),snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),recorded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rewards_redemption_allocations(
 redemption_id TEXT NOT NULL REFERENCES rewards_redemptions(id),dog_id INTEGER NOT NULL REFERENCES dogs(id),
 batch_id TEXT NOT NULL REFERENCES rewards_stamp_batches(id),stamp_units INTEGER NOT NULL CHECK(typeof(stamp_units)='integer' AND stamp_units>0),
 PRIMARY KEY(redemption_id,dog_id,batch_id)
);
CREATE TABLE IF NOT EXISTS rewards_redemption_cancellations(
 id TEXT PRIMARY KEY REFERENCES rewards_operations(id),redemption_id TEXT NOT NULL REFERENCES rewards_redemptions(id),
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),recorded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rewards_redemption_cancelled_pets(
 redemption_id TEXT NOT NULL REFERENCES rewards_redemptions(id),dog_id INTEGER NOT NULL REFERENCES dogs(id),
 cancellation_id TEXT NOT NULL REFERENCES rewards_redemption_cancellations(id),PRIMARY KEY(redemption_id,dog_id)
);
CREATE TABLE IF NOT EXISTS rewards_redemption_returns(
 cancellation_id TEXT NOT NULL REFERENCES rewards_redemption_cancellations(id),original_batch_id TEXT NOT NULL REFERENCES rewards_stamp_batches(id),
 returned_batch_id TEXT NOT NULL REFERENCES rewards_stamp_batches(id),stamp_units INTEGER NOT NULL CHECK(typeof(stamp_units)='integer' AND stamp_units>0),
 PRIMARY KEY(cancellation_id,original_batch_id)
);
CREATE TRIGGER IF NOT EXISTS rewards_redemption_no_update BEFORE UPDATE ON rewards_redemptions BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_redemption_no_delete BEFORE DELETE ON rewards_redemptions BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_redemption_alloc_no_update BEFORE UPDATE ON rewards_redemption_allocations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_redemption_alloc_no_delete BEFORE DELETE ON rewards_redemption_allocations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_redemption_cancel_no_update BEFORE UPDATE ON rewards_redemption_cancellations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_redemption_cancel_no_delete BEFORE DELETE ON rewards_redemption_cancellations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_redemption_pet_no_update BEFORE UPDATE ON rewards_redemption_cancelled_pets BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_redemption_pet_no_delete BEFORE DELETE ON rewards_redemption_cancelled_pets BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_redemption_return_no_update BEFORE UPDATE ON rewards_redemption_returns BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_redemption_return_no_delete BEFORE DELETE ON rewards_redemption_returns BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
INSERT OR IGNORE INTO rewards_schema_versions VALUES(6,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
