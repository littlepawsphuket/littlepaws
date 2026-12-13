-- Additive. Requests do not reserve capacity, receive payment or issue rewards.
CREATE TABLE IF NOT EXISTS dog_breeds (
 id TEXT PRIMARY KEY,name_th TEXT NOT NULL,name_en TEXT NOT NULL,
 size TEXT NOT NULL CHECK(size IN ('small','medium','large')),
 aliases TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(aliases)),
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),
 revision INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS dog_breed_audit (
 id TEXT PRIMARY KEY,breed_id TEXT NOT NULL,actor_id INTEGER REFERENCES app_users(id),
 before_data TEXT,after_data TEXT NOT NULL,reason TEXT NOT NULL,recorded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS dog_breed_backfill (
 dog_id INTEGER PRIMARY KEY REFERENCES dogs(id),original_profile TEXT NOT NULL,
 breed_id TEXT NOT NULL REFERENCES dog_breeds(id),recorded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS customer_booking_requests (
 id INTEGER PRIMARY KEY,reference TEXT NOT NULL UNIQUE,customer_id INTEGER NOT NULL REFERENCES customers(id),
 access_id TEXT NOT NULL REFERENCES family_profile_access(id),request_key TEXT NOT NULL,
 request_hash TEXT NOT NULL,form TEXT NOT NULL CHECK(json_valid(form)),quote TEXT NOT NULL CHECK(json_valid(quote)),
 status TEXT NOT NULL DEFAULT 'awaiting_confirmation' CHECK(status IN('awaiting_confirmation','confirmed','declined')),
 booking_id INTEGER UNIQUE REFERENCES appointments(id),created_at TEXT NOT NULL,
 reviewed_at TEXT,reviewed_by INTEGER REFERENCES app_users(id),review_note TEXT,
 UNIQUE(customer_id,request_key)
);
CREATE INDEX IF NOT EXISTS ix_customer_request_queue ON customer_booking_requests(status,created_at,id);
CREATE INDEX IF NOT EXISTS ix_customer_request_owner ON customer_booking_requests(customer_id,created_at);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(13,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
