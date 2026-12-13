-- Additive family concierge. Never modifies booking, rewards or care records.
CREATE TABLE IF NOT EXISTS family_pickups (
 stay_id INTEGER PRIMARY KEY REFERENCES stays(id),
 customer_id INTEGER NOT NULL REFERENCES customers(id),
 eta_minutes INTEGER NOT NULL CHECK(eta_minutes IN(15,30,60)),
 status TEXT NOT NULL CHECK(status IN('submitted','ready','cancelled')),
 request_key TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,updated_at TEXT NOT NULL,
 reviewed_by INTEGER REFERENCES app_users(id)
);
CREATE INDEX IF NOT EXISTS family_pickups_queue ON family_pickups(status,updated_at);
CREATE TABLE IF NOT EXISTS family_home_feedback (
 stay_id INTEGER PRIMARY KEY REFERENCES stays(id),
 customer_id INTEGER NOT NULL REFERENCES customers(id),
 feeling TEXT NOT NULL CHECK(feeling IN('happy','needs_help')),
 body TEXT NOT NULL DEFAULT '',contact_requested INTEGER NOT NULL CHECK(contact_requested IN(0,1)),
 status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN('submitted','acknowledged')),
 reply TEXT NOT NULL DEFAULT '',revision INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,updated_at TEXT NOT NULL,reviewed_by INTEGER REFERENCES app_users(id)
);
CREATE INDEX IF NOT EXISTS family_feedback_queue ON family_home_feedback(status,updated_at);
CREATE TABLE IF NOT EXISTS family_guest_invites (
 id TEXT PRIMARY KEY,customer_id INTEGER NOT NULL REFERENCES customers(id),
 stay_id INTEGER NOT NULL REFERENCES stays(id),
 access_id TEXT NOT NULL REFERENCES family_profile_access(id),access_version INTEGER NOT NULL,
 token_hash TEXT NOT NULL UNIQUE,label TEXT NOT NULL,
 created_at TEXT NOT NULL,expires_at TEXT NOT NULL,revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS family_guest_owner ON family_guest_invites(customer_id,stay_id,created_at);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(19,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
