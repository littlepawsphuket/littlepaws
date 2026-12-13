-- Additive private family experience data. Existing customer/care/rewards rows stay intact.
CREATE TABLE IF NOT EXISTS family_pet_care(
 dog_id INTEGER PRIMARY KEY REFERENCES dogs(id),customer_id INTEGER NOT NULL REFERENCES customers(id),
 fields TEXT NOT NULL CHECK(json_valid(fields)),revision INTEGER NOT NULL DEFAULT 1,
 reviewed_revision INTEGER NOT NULL DEFAULT 0,reviewed_by INTEGER REFERENCES app_users(id),
 updated_at TEXT NOT NULL,reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS family_pet_care_owner ON family_pet_care(customer_id,dog_id);
CREATE TABLE IF NOT EXISTS family_preparations(
 customer_id INTEGER NOT NULL REFERENCES customers(id),trip_kind TEXT NOT NULL CHECK(trip_kind IN('booking','stay')),trip_id INTEGER NOT NULL,
 fields TEXT NOT NULL CHECK(json_valid(fields)),revision INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL,
 PRIMARY KEY(customer_id,trip_kind,trip_id)
);
CREATE TABLE IF NOT EXISTS family_special_requests(
 id TEXT PRIMARY KEY,customer_id INTEGER NOT NULL REFERENCES customers(id),trip_kind TEXT NOT NULL CHECK(trip_kind IN('booking','stay')),trip_id INTEGER NOT NULL,
 request_key TEXT NOT NULL,category TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN('submitted','accepted','declined','completed')),
 reply TEXT NOT NULL DEFAULT '',revision INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,reviewed_by INTEGER REFERENCES app_users(id),
 UNIQUE(customer_id,request_key)
);
CREATE INDEX IF NOT EXISTS family_requests_queue ON family_special_requests(status,created_at);
CREATE INDEX IF NOT EXISTS family_requests_owner ON family_special_requests(customer_id,updated_at);
CREATE TABLE IF NOT EXISTS family_photo_favorites(
 customer_id INTEGER NOT NULL REFERENCES customers(id),photo_id INTEGER NOT NULL REFERENCES care_photos(id) ON DELETE CASCADE,created_at TEXT NOT NULL,
 PRIMARY KEY(customer_id,photo_id)
);
CREATE TABLE IF NOT EXISTS family_notice_state(customer_id INTEGER PRIMARY KEY REFERENCES customers(id),seen_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS family_experience_audit(
 id TEXT PRIMARY KEY,customer_id INTEGER NOT NULL REFERENCES customers(id),resource TEXT NOT NULL,action TEXT NOT NULL,
 actor_kind TEXT NOT NULL CHECK(actor_kind IN('family','staff')),actor_id INTEGER,recorded_at TEXT NOT NULL,payload TEXT NOT NULL CHECK(json_valid(payload))
);
CREATE INDEX IF NOT EXISTS family_experience_audit_owner ON family_experience_audit(customer_id,recorded_at);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(18,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
