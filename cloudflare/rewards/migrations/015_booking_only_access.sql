-- A booking-only session never authorizes Family Profile, rewards or health APIs.
CREATE TABLE IF NOT EXISTS booking_customer_sessions (
 token_hash TEXT PRIMARY KEY,customer_id INTEGER NOT NULL REFERENCES customers(id),
 access_id TEXT NOT NULL REFERENCES family_profile_access(id),access_version INTEGER NOT NULL,
 phone_hash TEXT NOT NULL,created_at TEXT NOT NULL,expires_at TEXT NOT NULL,revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS ix_booking_customer_sessions_owner ON booking_customer_sessions(customer_id,expires_at);
CREATE TABLE IF NOT EXISTS booking_customer_attempts (
 bucket TEXT NOT NULL,window INTEGER NOT NULL,attempts INTEGER NOT NULL,PRIMARY KEY(bucket,window)
);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(15,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
