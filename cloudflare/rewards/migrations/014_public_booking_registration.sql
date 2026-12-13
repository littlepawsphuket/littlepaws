-- Unverified submissions stay outside the customer/member tables until staff review.
CREATE TABLE IF NOT EXISTS public_booking_drafts (
 id TEXT PRIMARY KEY,secret_hash TEXT NOT NULL,created_at TEXT NOT NULL,expires_at TEXT NOT NULL,
 pets TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(pets)),revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS public_booking_limits (
 bucket TEXT NOT NULL,window INTEGER NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(bucket,window)
);
CREATE TABLE IF NOT EXISTS public_booking_draft_photos (
 draft_id TEXT NOT NULL REFERENCES public_booking_drafts(id),pet_key TEXT NOT NULL,
 object_key TEXT NOT NULL,sha256 TEXT NOT NULL,PRIMARY KEY(draft_id,pet_key)
);
CREATE TABLE IF NOT EXISTS public_booking_intakes (
 id INTEGER PRIMARY KEY,reference TEXT NOT NULL UNIQUE,draft_id TEXT NOT NULL UNIQUE REFERENCES public_booking_drafts(id),
 kind TEXT NOT NULL CHECK(kind IN('registration','access')),
 payload TEXT NOT NULL CHECK(json_valid(payload)),quote TEXT NOT NULL CHECK(json_valid(quote)),
 phone_key TEXT NOT NULL,request_hash TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'awaiting_confirmation' CHECK(status IN('awaiting_confirmation','confirmed','declined','access_ready')),
 customer_id INTEGER REFERENCES customers(id),converted_request_id INTEGER UNIQUE REFERENCES customer_booking_requests(id),
 created_at TEXT NOT NULL,reviewed_at TEXT,reviewed_by INTEGER REFERENCES app_users(id),review_note TEXT
);
CREATE TABLE IF NOT EXISTS public_booking_phone_claims (
 phone_key TEXT PRIMARY KEY,intake_id INTEGER NOT NULL UNIQUE REFERENCES public_booking_intakes(id)
);
CREATE INDEX IF NOT EXISTS ix_public_intake_queue ON public_booking_intakes(status,created_at,id);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(14,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
