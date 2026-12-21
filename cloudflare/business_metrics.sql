-- Apply once before enabling the new reports. No backfill of unobserved events.
CREATE TABLE IF NOT EXISTS business_tracking (id INTEGER PRIMARY KEY CHECK(id=1), started TEXT NOT NULL);
INSERT OR IGNORE INTO business_tracking VALUES (1,date('now','+7 hours'));
CREATE TABLE IF NOT EXISTS business_timeline_daily (
 day TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('view','pdf','share','review')),
 n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,kind)
);
CREATE TABLE IF NOT EXISTS business_staff_events (
 day TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('in','out','edit')),
 record_id INTEGER NOT NULL, actor_id INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(kind,record_id,day,actor_id)
);
CREATE INDEX IF NOT EXISTS business_staff_day ON business_staff_events(day);
CREATE TABLE IF NOT EXISTS business_alert_reviews (
 day TEXT NOT NULL, alert_key TEXT NOT NULL, actor_id INTEGER NOT NULL, PRIMARY KEY(day,alert_key)
);
CREATE INDEX IF NOT EXISTS business_care_date ON care_events(recorded_at,stay_id,dog_id);
CREATE INDEX IF NOT EXISTS business_care_pet ON care_events(stay_id,dog_id,recorded_at);
