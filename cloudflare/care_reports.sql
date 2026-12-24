-- Apply before deploying staff and timeline. No backfill, no new share links.
CREATE TABLE IF NOT EXISTS staff_pet_preferences (
 customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
 dog_id INTEGER NOT NULL REFERENCES dogs(id) ON DELETE CASCADE,
 fields TEXT NOT NULL CHECK(json_valid(fields)),
 revision INTEGER NOT NULL DEFAULT 1,
 actor_id INTEGER NOT NULL REFERENCES app_users(id), updated_at TEXT NOT NULL,
 PRIMARY KEY(customer_id,dog_id)
);
CREATE TABLE IF NOT EXISTS care_home_reports (
 stay_id INTEGER NOT NULL REFERENCES stays(id) ON DELETE CASCADE,
 dog_id INTEGER NOT NULL REFERENCES dogs(id) ON DELETE CASCADE,
 customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
 content TEXT NOT NULL CHECK(json_valid(content)),
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN(0,1)),
 revision INTEGER NOT NULL DEFAULT 1,
 actor_id INTEGER NOT NULL REFERENCES app_users(id), updated_at TEXT NOT NULL,
 PRIMARY KEY(stay_id,dog_id)
);
