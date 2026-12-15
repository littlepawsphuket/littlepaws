# Stay Pass: multiple cards for one service

The booking and active-stay extension flows accept ordered `passSelections` entries (`passId`, optional integer quarter-day `units`). Existing single-card callers remain supported. A limit is optional: blank in the UI means automatic allocation. Each selected card must belong to the same family and cover the registered pets and size. Existing validity and service rules still apply.

## Staff flow

- Booking: choose **Combine multiple cards**, save the booking, then review the selected cards, days per card, deposits and cash balance before reserving credits.
- Existing Pass stay: **Extend stay** → new pickup → select available cards → review → confirm. **Buy another card** opens Sales for the same family in another tab; refresh cards after the sale without losing the extension dates.
- Regular stay: **Extend with Stay Pass** follows the same review. The previous cash agreement stays recorded; only additional service uses Pass credits. Existing cash-only extension remains available.
- Pending edits/cancellations and earlier pickup restore credits to the actual cards. Nothing in this feature automatically refunds cash.

## Ledger and compatibility

Migration `027_multi_pass.sql` adds operation membership, immutable cash-service baselines, and explicit service-segment ordering. Ledger rows retain the true card and lot. One D1 batch owns every reservation/consumption, attribution, revised agreement, optional cash receipt and audit entry. Revisions on participating cards prevent stale balance writes. Repeated request keys do not duplicate credits or cash.

Cash-service adoption reuses the original appointment when available. Direct check-ins receive an internal appointment linked to the existing stay, without creating another stay, cash receipt, consent or credit purchase. The original cash amount and reward agreement remain recorded. No historical completed service is retroactively awarded points.

Restoration unwinds service segments, including interleaved use such as A → B → A. UUID order never determines restoration. Per-card balances, usage history and documents identify the individual cards. Backup includes the new schema and rows.

Apply the migration before deploying the new staff code. Existing data is retained and the migration is repeatable. After multi-card service has been written, rollback must retain the new reader/ledger support; an older single-card-only worker cannot process those services.

## Validation

- `node cloudflare/stay_pass/test_multi_pass.mjs`
- `REWARDS_MINIFLARE_MODULE=<miniflare module> node cloudflare/stay_pass/test_multi_pass_d1.mjs`
- Existing checkout, shortening, pending-edit, inline booking, staff UI, document and rewards suites.

The added scenarios cover 19 = 15 + 4 days, a newly selected card during extension, regular 5 days + Pass 5 days, preserving an agreed discount, atomic rollback, replay, pending edit/delete, early return, A → B → A ordering, foreign keys and native D1 execution. All test records are synthetic.
