-- Additive only. One guardian-family heart per clip, as with photo hearts.
CREATE TABLE IF NOT EXISTS care_video_hearts (
 video_id INTEGER PRIMARY KEY REFERENCES care_videos(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL
);
