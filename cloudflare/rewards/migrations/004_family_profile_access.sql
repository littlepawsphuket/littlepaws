-- Family authentication is independent of booking-scoped Timeline tokens.
CREATE TABLE IF NOT EXISTS family_profile_access(
 id TEXT PRIMARY KEY,customer_id INTEGER NOT NULL UNIQUE REFERENCES customers(id),link_token TEXT NOT NULL UNIQUE CHECK(length(link_token)=43),
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)),access_version INTEGER NOT NULL DEFAULT 1 CHECK(access_version>0),
 pin_salt TEXT NOT NULL,pin_digest TEXT NOT NULL,phone_fingerprint TEXT NOT NULL,
 settings TEXT NOT NULL CHECK(json_valid(settings)),config_revision INTEGER NOT NULL DEFAULT 1 CHECK(config_revision>0),
 created_at TEXT NOT NULL,updated_at TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES app_users(id),write_token TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS family_profile_sessions(
 token_hash TEXT PRIMARY KEY,access_id TEXT NOT NULL REFERENCES family_profile_access(id),access_version INTEGER NOT NULL,
 created_at TEXT NOT NULL,expires_at TEXT NOT NULL,revoked_at TEXT,remembered INTEGER NOT NULL CHECK(remembered IN(0,1)),CHECK(created_at<expires_at)
);
CREATE INDEX IF NOT EXISTS ix_family_sessions ON family_profile_sessions(access_id,expires_at);
CREATE TABLE IF NOT EXISTS family_profile_auth_attempts(
 bucket_key TEXT NOT NULL,window INTEGER NOT NULL,attempts INTEGER NOT NULL CHECK(typeof(attempts)='integer' AND attempts>0),PRIMARY KEY(bucket_key,window)
);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(4,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
