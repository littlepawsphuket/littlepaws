CREATE TABLE IF NOT EXISTS staff_notification_dismissals (
  user_id INTEGER NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  notice_key TEXT NOT NULL,
  dismissed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(user_id,notice_key)
) WITHOUT ROWID;
