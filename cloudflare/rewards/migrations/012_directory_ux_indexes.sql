-- Additive query indexes only. No customer records, balances or receipts change.
CREATE INDEX IF NOT EXISTS ix_customer_directory_receipts ON transactions(customer_id,auto_stay,kind);
CREATE INDEX IF NOT EXISTS ix_customer_completed_stays ON stays(customer_id,status,cancelled_at);
CREATE INDEX IF NOT EXISTS ix_pending_booking_order ON appointments(status,checkin,id);
INSERT OR IGNORE INTO rewards_schema_versions VALUES(12,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
