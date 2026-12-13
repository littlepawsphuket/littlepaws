-- Google identities link to existing staff IDs; never provision owners from an unverified email.
CREATE TABLE IF NOT EXISTS staff_google_allowlist(user_id INTEGER PRIMARY KEY REFERENCES app_users(id),email TEXT NOT NULL UNIQUE CHECK(email=lower(trim(email))),enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN(0,1)),care_only INTEGER NOT NULL DEFAULT 1 CHECK(care_only IN(0,1)),created_by INTEGER NOT NULL REFERENCES app_users(id),created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS staff_google_identities(user_id INTEGER PRIMARY KEY REFERENCES app_users(id),subject TEXT NOT NULL UNIQUE,email TEXT NOT NULL,linked_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS staff_google_challenges(token_hash TEXT PRIMARY KEY,nonce TEXT NOT NULL UNIQUE,expires_at TEXT NOT NULL,consumed_at TEXT,claim_key TEXT);
CREATE TABLE IF NOT EXISTS staff_google_sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES app_users(id),subject TEXT NOT NULL,session_version INTEGER NOT NULL,created_at TEXT NOT NULL,expires_at TEXT NOT NULL,revoked_at TEXT);
CREATE INDEX IF NOT EXISTS staff_google_session_owner ON staff_google_sessions(user_id,expires_at);
CREATE TABLE IF NOT EXISTS staff_google_attempts(bucket_key TEXT NOT NULL,window INTEGER NOT NULL,attempts INTEGER NOT NULL,PRIMARY KEY(bucket_key,window));
CREATE TABLE IF NOT EXISTS staff_google_audit(id TEXT PRIMARY KEY,actor_id INTEGER REFERENCES app_users(id),subject_id INTEGER REFERENCES app_users(id),action TEXT NOT NULL,recorded_at TEXT NOT NULL);
