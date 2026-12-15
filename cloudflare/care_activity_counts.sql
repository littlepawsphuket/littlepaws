CREATE TABLE IF NOT EXISTS care_activity_counts (
  staff_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  activity TEXT NOT NULL,
  uses INTEGER NOT NULL,
  PRIMARY KEY(staff_id, day, activity)
) WITHOUT ROWID;
