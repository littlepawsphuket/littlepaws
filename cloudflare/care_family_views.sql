-- One counter per stay, independent of the individual share links.
-- No historical family views were recorded, so no backfill is possible.
CREATE TABLE IF NOT EXISTS care_family_views (
  stay_id INTEGER PRIMARY KEY REFERENCES stays(id) ON DELETE CASCADE,
  view_count INTEGER NOT NULL CHECK(view_count >= 0)
);
