-- Additive evidence and gift workflows. No historical grants or financial changes.
CREATE TABLE IF NOT EXISTS rewards_refund_effects(
 refund_transaction_id INTEGER PRIMARY KEY REFERENCES transactions(id),operation_id TEXT NOT NULL UNIQUE REFERENCES rewards_operations(id),
 member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),recorded_at TEXT NOT NULL,
 preserved_stamp_units INTEGER NOT NULL DEFAULT 0 CHECK(preserved_stamp_units>=0),vip_decision TEXT NOT NULL CHECK(vip_decision IN('not_affected','keep'))
);
CREATE TABLE IF NOT EXISTS rewards_refund_allocations(
 refund_transaction_id INTEGER NOT NULL REFERENCES rewards_refund_effects(refund_transaction_id),original_spending_id TEXT NOT NULL REFERENCES rewards_spending_transactions(id),
 amount_cents INTEGER NOT NULL CHECK(typeof(amount_cents)='integer' AND amount_cents>0),PRIMARY KEY(refund_transaction_id,original_spending_id)
);
CREATE TRIGGER IF NOT EXISTS rewards_refund_allocation_validate BEFORE INSERT ON rewards_refund_allocations BEGIN
 SELECT CASE WHEN NEW.amount_cents+COALESCE((SELECT SUM(amount_cents) FROM rewards_refund_allocations WHERE original_spending_id=NEW.original_spending_id),0)>(SELECT amount_cents FROM rewards_spending_transactions WHERE id=NEW.original_spending_id)
 OR NEW.amount_cents+COALESCE((SELECT SUM(amount_cents) FROM rewards_refund_allocations WHERE refund_transaction_id=NEW.refund_transaction_id),0)>(SELECT CAST(ROUND(t.amount*100) AS INTEGER) FROM transactions t WHERE t.id=NEW.refund_transaction_id AND t.kind='refund')
 OR NOT EXISTS(SELECT 1 FROM rewards_refund_effects e JOIN rewards_spending_transactions s ON s.member_id=e.member_id WHERE e.refund_transaction_id=NEW.refund_transaction_id AND s.id=NEW.original_spending_id AND s.amount_cents>0)
 THEN RAISE(ABORT,'rewards_refund_source_exceeded') END;
END;
CREATE TABLE IF NOT EXISTS rewards_birthday_gifts(
 id TEXT PRIMARY KEY,member_id INTEGER NOT NULL REFERENCES rewards_memberships(id),dog_id INTEGER NOT NULL REFERENCES dogs(id),birthday_year INTEGER NOT NULL,
 birthday_on TEXT NOT NULL,claim_exclusive TEXT NOT NULL,eligible_at TEXT NOT NULL,eligibility_snapshot TEXT NOT NULL CHECK(json_valid(eligibility_snapshot)),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','prepared','delivered','expired')),revision INTEGER NOT NULL DEFAULT 0,
 description TEXT NOT NULL DEFAULT '',budget_min_cents INTEGER NOT NULL,budget_max_cents INTEGER NOT NULL,actual_cost_cents INTEGER NOT NULL DEFAULT 0 CHECK(actual_cost_cents>=0),
 expense_transaction_id INTEGER UNIQUE REFERENCES transactions(id),prepared_at TEXT,delivered_at TEXT,admin_notes TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL,updated_at TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES app_users(id),UNIQUE(dog_id,birthday_year)
);
CREATE INDEX IF NOT EXISTS ix_rewards_gifts_due ON rewards_birthday_gifts(status,claim_exclusive,birthday_on);
CREATE TABLE IF NOT EXISTS rewards_birthday_events(
 id TEXT PRIMARY KEY,gift_id TEXT NOT NULL REFERENCES rewards_birthday_gifts(id),request_key TEXT NOT NULL UNIQUE,request_hash TEXT NOT NULL,
 before_data TEXT NOT NULL CHECK(json_valid(before_data)),after_data TEXT NOT NULL CHECK(json_valid(after_data)),actor_id INTEGER NOT NULL REFERENCES app_users(id),recorded_at TEXT NOT NULL,reason TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS rewards_gift_identity BEFORE UPDATE ON rewards_birthday_gifts WHEN OLD.id!=NEW.id OR OLD.member_id!=NEW.member_id OR OLD.dog_id!=NEW.dog_id OR OLD.birthday_year!=NEW.birthday_year OR OLD.birthday_on!=NEW.birthday_on OR OLD.claim_exclusive!=NEW.claim_exclusive OR OLD.eligibility_snapshot!=NEW.eligibility_snapshot BEGIN SELECT RAISE(ABORT,'rewards_gift_identity_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_protect_refunded_source_update BEFORE UPDATE ON transactions WHEN
 (OLD.kind IS NOT NEW.kind OR OLD.amount IS NOT NEW.amount OR OLD.customer_id IS NOT NEW.customer_id OR OLD.occurred_on IS NOT NEW.occurred_on OR OLD.received_time IS NOT NEW.received_time)
 AND (EXISTS(SELECT 1 FROM rewards_refund_effects WHERE refund_transaction_id=OLD.id) OR EXISTS(SELECT 1 FROM rewards_refund_allocations a JOIN rewards_spending_transactions s ON s.id=a.original_spending_id WHERE s.source_transaction_id=OLD.id)) BEGIN SELECT RAISE(ABORT,'rewards_refund_source_locked');END;
CREATE TRIGGER IF NOT EXISTS rewards_protect_refunded_source_delete BEFORE DELETE ON transactions WHEN
 EXISTS(SELECT 1 FROM rewards_refund_effects WHERE refund_transaction_id=OLD.id) OR EXISTS(SELECT 1 FROM rewards_refund_allocations a JOIN rewards_spending_transactions s ON s.id=a.original_spending_id WHERE s.source_transaction_id=OLD.id) BEGIN SELECT RAISE(ABORT,'rewards_refund_source_locked');END;
CREATE TRIGGER IF NOT EXISTS rewards_refund_effect_no_update BEFORE UPDATE ON rewards_refund_effects BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_refund_effect_no_delete BEFORE DELETE ON rewards_refund_effects BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_refund_alloc_no_update BEFORE UPDATE ON rewards_refund_allocations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_refund_alloc_no_delete BEFORE DELETE ON rewards_refund_allocations BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_birthday_event_no_update BEFORE UPDATE ON rewards_birthday_events BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
CREATE TRIGGER IF NOT EXISTS rewards_birthday_event_no_delete BEFORE DELETE ON rewards_birthday_events BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
INSERT OR IGNORE INTO rewards_schema_versions VALUES(10,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
CREATE UNIQUE INDEX IF NOT EXISTS ix_rewards_gift_event_revision ON rewards_birthday_events(gift_id,json_extract(before_data,'$.revision'));
CREATE UNIQUE INDEX IF NOT EXISTS ix_rewards_birthday_payment_key ON transactions(payment_key) WHERE payment_type='rewards_birthday';

CREATE TRIGGER IF NOT EXISTS rewards_gift_expense_update BEFORE UPDATE ON transactions WHEN (OLD.kind IS NOT NEW.kind OR OLD.amount IS NOT NEW.amount OR OLD.customer_id IS NOT NEW.customer_id) AND EXISTS(SELECT 1 FROM rewards_birthday_gifts WHERE expense_transaction_id=OLD.id) BEGIN SELECT RAISE(ABORT,'rewards_gift_expense_locked');END;
CREATE TRIGGER IF NOT EXISTS rewards_gift_expense_delete BEFORE DELETE ON transactions WHEN EXISTS(SELECT 1 FROM rewards_birthday_gifts WHERE expense_transaction_id=OLD.id) BEGIN SELECT RAISE(ABORT,'rewards_gift_expense_locked');END;
CREATE TRIGGER IF NOT EXISTS rewards_gift_no_delete BEFORE DELETE ON rewards_birthday_gifts BEGIN SELECT RAISE(ABORT,'rewards_immutable');END;
