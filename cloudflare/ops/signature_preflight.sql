-- Before the first cutover expect one target and zeros in every other column.
-- Count only. Do not export customer data into release logs.
WITH target AS (
  SELECT id FROM stay_pass_plans WHERE code='LP-SP-2EDCF164'
), linked AS (
  SELECT id FROM stay_passes
  WHERE plan_version_id IN (SELECT id FROM stay_pass_plan_versions WHERE plan_id IN target)
     OR price_version_id IN (SELECT id FROM stay_pass_price_versions WHERE plan_id IN target)
     OR json_extract(snapshot,'$.plan_id') IN target
     OR json_extract(snapshot,'$.credit_units')=240
     OR snapshot LIKE '%Stay Pass 60%'
)
SELECT
  (SELECT count(*) FROM target) plans,
  (SELECT count(*) FROM linked) passes,
  (SELECT count(*) FROM stay_pass_sale_drafts WHERE plan_id IN target OR paid_pass_id IN linked
    OR json_extract(quoted_snapshot,'$.plan_id') IN target OR quoted_snapshot LIKE '%Stay Pass 60%') drafts,
  (SELECT count(*) FROM stay_pass_booking_credit_events WHERE pass_id IN linked) booking_events,
  (SELECT count(*) FROM stay_pass_payment_links WHERE pass_id IN linked) payments,
  (SELECT count(*) FROM stay_pass_credit_transactions WHERE pass_id IN linked) credits,
  (SELECT count(*) FROM stay_pass_credit_lots WHERE pass_id IN linked) lots,
  (SELECT count(*) FROM stay_pass_operations WHERE pass_id IN linked) operations,
  (SELECT count(*) FROM stay_pass_renewals WHERE old_pass_id IN linked OR new_pass_id IN linked) renewals,
  (SELECT count(*) FROM stay_pass_transfers WHERE pass_id IN linked) transfers,
  (SELECT count(*) FROM transactions t WHERE description LIKE '%Stay Pass 60%' OR description LIKE '%LP-SP-2EDCF164%'
    OR (payment_type='stay_pass' AND NOT EXISTS(SELECT 1 FROM stay_pass_payment_links l WHERE l.transaction_id=t.id))) cash_review,
  (SELECT count(*) FROM boarding_charges WHERE details LIKE '%Stay Pass 60%' OR details LIKE '%LP-SP-2EDCF164%') charge_review;
