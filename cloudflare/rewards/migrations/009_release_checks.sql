-- Private deployment evidence only; failed source checks stop import before rights writes.
CREATE TABLE IF NOT EXISTS rewards_release_checks(
 run_hash TEXT NOT NULL,phase TEXT NOT NULL,ok INTEGER NOT NULL CHECK(ok=1),recorded_at TEXT NOT NULL,
 PRIMARY KEY(run_hash,phase)
);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(9,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
