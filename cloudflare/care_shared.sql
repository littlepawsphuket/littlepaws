-- Run as one D1 file import. Preserve IDs, storage keys and guardian hearts.
-- Video bytes and thumbnails remain in private R2; D1 stores metadata only.
CREATE TABLE care_videos_shared (
 id INTEGER PRIMARY KEY,
 event_id INTEGER NOT NULL REFERENCES care_events(id) ON DELETE CASCADE,
 object_key TEXT NOT NULL,
 poster_key TEXT,
 byte_size INTEGER NOT NULL CHECK(byte_size BETWEEN 1 AND 50000000),
 duration_ms INTEGER NOT NULL CHECK(duration_ms BETWEEN 1 AND 60000),
 mime TEXT NOT NULL CHECK(mime IN ('video/mp4','video/quicktime')),
 codec TEXT NOT NULL,
 cloud_upload_key TEXT NOT NULL UNIQUE
);
-- Preserve One guardian-family heart per clip, as with photo hearts.
CREATE TABLE care_video_hearts_shared (
 video_id INTEGER PRIMARY KEY REFERENCES care_videos_shared(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL
);
INSERT INTO care_videos_shared SELECT * FROM care_videos;
INSERT INTO care_video_hearts_shared SELECT * FROM care_video_hearts;
DROP TABLE care_video_hearts;
DROP TABLE care_videos;
ALTER TABLE care_videos_shared RENAME TO care_videos;
ALTER TABLE care_video_hearts_shared RENAME TO care_video_hearts;
CREATE INDEX care_videos_event ON care_videos(event_id);
CREATE INDEX IF NOT EXISTS care_video_object ON care_videos(object_key);
CREATE INDEX IF NOT EXISTS care_video_poster ON care_videos(poster_key);
CREATE INDEX IF NOT EXISTS care_photo_object ON care_photos(object_key);
