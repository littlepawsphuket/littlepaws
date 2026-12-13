CREATE TABLE IF NOT EXISTS customer_portal_credentials(
 customer_id INTEGER PRIMARY KEY REFERENCES customers(id),
 phone TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, verifier TEXT NOT NULL,
 updated_at TEXT NOT NULL, write_key TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS customer_portal_links(
 token_hash TEXT PRIMARY KEY,customer_id INTEGER NOT NULL REFERENCES customers(id),
 access_id TEXT NOT NULL REFERENCES family_profile_access(id),access_version INTEGER NOT NULL,
 phone TEXT NOT NULL,purpose TEXT NOT NULL CHECK(purpose IN('activate','reset')),
 created_at TEXT NOT NULL,expires_at TEXT NOT NULL,consumed_at TEXT,consume_key TEXT,
 actor_id INTEGER NOT NULL REFERENCES app_users(id),CHECK(created_at<expires_at)
);
CREATE INDEX IF NOT EXISTS ix_customer_portal_links_owner ON customer_portal_links(customer_id,expires_at);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(16,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
