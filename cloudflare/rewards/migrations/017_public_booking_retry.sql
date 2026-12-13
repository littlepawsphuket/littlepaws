-- One successor per declined intake; each successor can produce a new intake.
-- Removing an abandoned, unsubmitted draft also removes its prefill metadata.
CREATE TABLE IF NOT EXISTS public_booking_retries(
 source_intake_id INTEGER PRIMARY KEY REFERENCES public_booking_intakes(id),
 draft_id TEXT NOT NULL UNIQUE REFERENCES public_booking_drafts(id) ON DELETE CASCADE,
 prefill TEXT NOT NULL CHECK(json_valid(prefill))
);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(17,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
