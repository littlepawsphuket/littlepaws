-- Additive staff checklist state; existing stays, care notes and timeline posts are unchanged.
CREATE TABLE IF NOT EXISTS daily_care_tasks(
 stay_id INTEGER NOT NULL REFERENCES stays(id) ON DELETE CASCADE,dog_id INTEGER NOT NULL REFERENCES dogs(id) ON DELETE CASCADE,
 day TEXT NOT NULL,task_id TEXT NOT NULL,task_hash TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN('done','skipped','pending')),note TEXT NOT NULL DEFAULT '',
 revision INTEGER NOT NULL DEFAULT 1,actor_id INTEGER NOT NULL REFERENCES app_users(id),updated_at TEXT NOT NULL,
 PRIMARY KEY(stay_id,dog_id,day,task_id)
);
CREATE TABLE IF NOT EXISTS daily_care_task_audit(
 id TEXT PRIMARY KEY,stay_id INTEGER NOT NULL,dog_id INTEGER NOT NULL,day TEXT NOT NULL,task_id TEXT NOT NULL,
 task_hash TEXT NOT NULL,state TEXT NOT NULL,note TEXT NOT NULL,actor_id INTEGER NOT NULL,recorded_at TEXT NOT NULL,revision INTEGER NOT NULL,
 UNIQUE(stay_id,dog_id,day,task_id,revision)
);
CREATE INDEX IF NOT EXISTS daily_care_tasks_day ON daily_care_tasks(day,stay_id,dog_id);
