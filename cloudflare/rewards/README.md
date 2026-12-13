# Little Paws Rewards V1.1 — development checkpoint

## Current policy — Paws Points, 29 November 2026

The customer-facing loyalty currency is **Paws Points (คะแนนสะสม)** and the shared wallet is **Paws Points Wallet**. New redemptions use S=15, M=20, L=25 points per night. Member overnight earning remains S=1/M=1.25/L=1.5, VIP remains S=1.5/M=1.875/L=2.25, and Day Care earns half. Qualification and renewal remain THB10,000.

Original integer balances, batches, expiry dates, operation IDs, receipt proofs, redemption snapshots and returns are retained. Existing redemptions/cancellations use their original committed units. Internal `stamp_*` schema/API/card discriminators remain compatible; changing a display name never rewrites a ledger or old generated image.

The prior fallback policy is archived as settings version1 and the owner-approved new policy activates as version2. Current dashboards, cards, profiles, Timeline summaries, choices and reports read the effective version; historical service agreements keep their original snapshots. Default configuration matches the new policy for fresh environments. No schema rebuild or balance conversion is required.

Cash late-pickup fees count toward VIP qualifying spending from the new policy's effective date, while earning no additional points or stay nights. Only proven late-pickup line keys/metadata qualify; transport, cancellation and unspecified extras remain excluded. Owner-approved correction for Alpha/FARJJ6 records an additional THB300 qualifying source against original THB900 receipt24, making qualifying spending THB900. Cash and the existing1.5 points remain unchanged.

Rollback must preserve settings versions, operations, original snapshots and the correction audit. Prefer a forward fix or a later approved settings version; never restore an older database over newer customer transactions. Do not rename internal schema keys as a cosmetic migration.


## Current release — 29 November 2026

This section supersedes older checkpoint/deferred lists below. Schema 010 adds source-linked refund consequences and birthday gifts/events; schema 011 adds immutable dated Stay Pass stamp activation and checkout source proofs.

Owner-approved policy: Stay Pass-funded actual stays earn the normal booking-frozen Member/VIP stamps after checkout and full cash top-up payment, effective at the dated activation, including then-open stays. Previously completed stays are excluded. Pass purchase itself still earns no stamps; purchase qualifying spend is counted only once. Late pickup fees and cancellation deductions do not create extra boarding nights. Free-night funding still earns no stamps. Existing original cash attribution conflicts require review.

Refund consequences use actual existing refund transactions and original spending/batches. Unambiguous safe cases reverse automatically; used stamps or VIP consequences require explicit admin review. No negative stamp balance, automatic VIP loss, or duplicate cash refund is permitted.

Birthday gifts check VIP on the birthday, one gift per pet/year, with claims through 30 days after the birthday. Preparation links or creates an existing-finance expense once; delivery and expiry retain audit events. Customer Profile omits gift costs and internal notes. Leap-day birthdays require policy review.

Stay Pass navigation is shared across staff/Rewards/Pass pages. System settings is inside the account submenu. Classic staff/Member uses cream/brown; VIP uses forest/champagne. Responsive browser checks cover phone and tablet widths; they are not physical iPhone/Android/iPad or LINE tests.

Rollback: retain additive schema, policy activation and all issued rights/ledgers. Prefer a forward fix. Rolling back the staff Worker alone disables the new checkout hook temporarily; retain the activation date so a corrected release can recover eligible checkouts. Do not restore an old database over newer customer transactions. Existing Access protections remain enabled.


This is an extension of the existing staff and token-scoped Timeline Workers, not a separate deployed application. Production has not been changed for Rewards, and no real customer was enrolled or backfilled.

VIP qualification and renewal use ฿10,000 (policy revision `vip-10000-20261128`), updated by the owner before first production launch. Booking snapshots and stamp rates remain unchanged.

Implemented and tested foundation:

- One existing customer / one membership and wallet, fresh active-admin checks, unique member numbers, explicit enrolment, search and detail UI.
- Fixed-point stamps (10,000 units per stamp), integer cents, the specified size/service/VIP rates and nearest-four-place rounding once per pet service line. Cumulative partial rounding conserves the original total.
- Append-only lots/ledger/audit, FIFO negative adjustments, revision checks, idempotency, concurrent requests, expired-lot exclusion and atomic rollback on audit failure.
- Verified committed Stay Pass sales connect to sale/draft/renewal completion and scheduled retry: spending once, first-purchase VIP once, no stamps, no automatic VIP extension on later purchases and no shortened existing expiry. Historical sources still require reviewed migration.
- Rolling/member-year assessment connects to service payment reconciliation and the scheduler. Read-only period projection preserves earned renewal/downgrade in the Timeline and quotes even before scheduled persistence, without creating transactions on reads.
- New booking/direct-check-in writes atomically capture family tier, size, reference rates and earning terms with the existing price agreement. New canonical overnight bookings offer a server-bound VIP 5% quote, with staff confirmation. Existing agreement prices are not automatically changed. Day Care and special rates do not receive an extra VIP discount.
- Existing committed receipts are allocated into integer cents across evidenced bill lines; qualifying spending is recorded once. Stamps issue only after completed checkout and full payment, using the agreed tier and the later of checkout/final-payment time. Per-line cash/Pass/free funding and extras are supported by the earning engine; the existing mixed-booking and free-redemption UI still needs completion.
- Queued reconciliation is retryable and isolated from successful cash actions and existing Stay Pass scheduling. Refunds, removed receipts or changed agreements enter admin review; this checkpoint does not silently reverse customer rights. New customer creation can enrol the family through the active admin automation identity.
- Admin-only per-family Timeline visibility settings. Hidden summary data is omitted server-side, not merely hidden by CSS. Activities retain the existing token authorization; failures hide Rewards instead of breaking activities. Default badge/theme/welcome are permitted only for an enrolled account; summary remains off.
- Browser Canvas membership/stamp PNG generation, original verified logo/fonts, 1080×1350 pages, TH/EN, automatic continuation for long names, shared-wallet alternatives, download/share controls. Browser rendering was exercised with synthetic families. Actual download completion, physical devices and LINE delivery are not claimed verified.

Development activation requires `REWARDS_PREVIEW=1`, `REWARDS_ENVIRONMENT=development|staging`. Mutations additionally require `REWARDS_WRITES=1`; service hooks require `REWARDS_SERVICE_WRITES=1`. Scheduled processing also requires `REWARDS_AUTO_PROCESS=1` and an active mapped admin in `REWARDS_AUTOMATION_ACTOR_ID`. These flags cannot activate production. Apply all development migrations before setting write flags; production configuration is unchanged.

## Schema and API

Migrations 001–003 create additive Rewards tables. Migration 003 adds immutable service agreements, receipt imports/allocations, once-per-stay earning commits and a retry queue. Migrations create no customer rights or payments and may still change before their first remote application.

Authenticated admin routes: `GET /rewards`, `GET /api/rewards/dashboard`, `/members?q=`, `/members/:id`, `/card-assets`; same-origin JSON writes `POST /api/rewards/enrol`, `/adjustments`, `/timeline-permissions`. The read-only `POST /api/rewards/booking-quote` also permits freshly authorized ordinary staff, consistent with their existing booking permission. There is no public Customer ID Rewards API or Timeline redemption API.

`test_rewards.mjs` covers calculations, database/permission/route invariants and committed-Pass import. `test_membership.mjs` covers member-year transitions. `test_d1.mjs` repeats repository invariants on actual local D1/workerd. The existing `python -m cloudflare.test_staging` synthetic regression passed after staff/Timeline integration. Tests use no production data.

## Remaining delivery

Full mixed-funding cancellation and paid-booking redemption conversion; existing mixed Pass/cash booking conversion UI; approved amendments and automatic unspent-source reversals; full stamp-expiry ledger processing; effective-dated editable settings; birthday gifts/expenses; manual festival reminders; notification/report screens and CSV; reviewed historical dry run/apply; responsive/security/image acceptance; final staging/release/rollback review. Multi-pet special-discount attribution currently requires review; only normal VIP discount allocation is automatic.

Do not call the full product complete or deploy this checkpoint. Preserve existing Stay Pass/manual festival policy, cash receipts, saved prices and Timeline tokens. Before remote migration take a fresh private backup and validate restoration. Disable Rewards flags for rollback; after real rights exist, retain tables and use audited reversal rather than restoring an old database over newer activity.

The loopback-only `dev/preview_server.mjs` requires `REWARDS_SYNTHETIC_PREVIEW=1` and is excluded from release builds. It is for synthetic visual acceptance only.

## My Family Profile development extension

Migration 004 adds an independent random family link, protected registered-phone-last-four verifier, rate-limit buckets and hashed 24-hour/30-day sessions. It requires `REWARDS_PORTAL_PREVIEW=1` plus a private `FAMILY_PROFILE_SECRET` (minimum 32 characters), alongside the existing development/staging gate. No live secret is included. Admin member detail provides link generation/copy, enable/disable, reset, session revocation and section visibility under `/api/rewards/members/:id/profile`.

The existing Timeline Worker serves `/family/:opaqueLink`, `/session`, `/logout`, `/data`, `/pets/:opaqueResource.jpg`, `/card-assets` and `/card-data`. Data/images/cards require the separate family session; a Timeline token is never a credential. Hidden sections and spending are omitted server-side. Reads do not create business transactions. Original Stay Pass balances and accepted policies are reused; historical Timeline access preserves the old expiry checks. Member and stamp cards reuse the existing browser renderer with monetary progress omitted when not permitted.

`test_profile_auth.mjs`, `test_profile_routes.mjs`, `test_profile_d1.mjs`, `test_profile_passes.mjs` and `test_profile_sections.mjs` cover authentication, D1/native crypto, visibility/ownership, original Pass ledgers/policies and booking/history/memory reads. The loopback preview supports synthetic Member/VIP Profile pages. Physical-device/LINE delivery, birthday history and customer Stay Pass image generation remain pending. This is not a complete production release.

## Stamp lifecycle and historical preview checkpoint

`lifecycle.mjs` records one expiration operation per original stamp batch, preserving the ledger and using fresh-admin checks plus member/batch CAS in a single D1 batch. Public reads already exclude expired batches; scheduled processing never controls eligibility. The gated scheduler and explicit administrator action also prepare deduplicated 30/7-day stamp and VIP reminders. Notifications can be copied in Thai/English; no LINE message is sent automatically.

`historical.mjs` computes a read-only previous-12-month preview using saved service rates, actual non-accrual receipts, original fee breakdowns, completed stays and verified Pass payment links. Historical earning uses Member rates. It excludes noneligible services, cancelled/no-show rows and Pass/free service usage; refunded and ambiguous mixed/discount rows require review. It retains original earned/expiry dates. Partially paid or not-yet-completed stays do not earn stamps. Paid eligible services and Pass sales contribute qualifying spending once. Proposed migrated VIP starts on launch day after report approval.

`GET /api/rewards/history-preview` is fresh-admin only and performs no migration. `dev/historical_preview.mjs <readonly-sqlite> <private-output-prefix>` creates local HTML, UTF-8 BOM CSV and JSON reports with a source fingerprint. The CLI is excluded from Worker builds. Actual source snapshots/reports are stored under the existing private `.release-backups` folder and must not be published. No apply/migrate endpoint was added.

Tests: `test_lifecycle.mjs`, `test_lifecycle_d1.mjs`, `test_historical.mjs`. The previous full legacy regression and Profile D1/security tests were rerun successfully after the disk issue. Complete release acceptance, historical apply, redemption/cancellation, gifts, full reports/settings and the remaining customer Pass-card integration are still pending.

## Approved history migration — local rehearsal

The owner approved report hash `0fea039d4637680699bb2b6c8d7deb41ae616b116a9df8baf3d3f80d5d2924e5` for migration when ready, explicitly excluding production launch. Frozen HTML/CSV/JSON and the approval manifest remain in the private backup folder; the mutable preview is not the approval record.

Migration 005 adds immutable run/claim/customer completion records and audited membership-period opening spending. `historical_migration.mjs` compares the approved report with current source data before any import. It reuses the existing receipt/earning and paid-Pass primitives under a narrow, fresh-admin migration claim. Original cash rows, saved booking amounts, Customer IDs, Pass ledgers and Timeline tokens are never rewritten. A partial failure can resume using the same plan; completed source keys cannot issue duplicate receipts or stamps. Source drift or an existing unclaimed membership requires review.

Approved VIP starts at actual launch. Qualification history is excluded from its maintenance cycle; the first Pass value is included once through a period opening backed by the original spending source. The opening cannot be edited or reused in a later year. Other historical dates and stamp expirations remain original. Old bookings with null revisions retain their agreed Member terms through a marked immutable snapshot, without editing the old booking.

Run only a local rehearsal with `node cloudflare/rewards/dev/migration_rehearsal.mjs <private-approval.json> <source.sqlite3> <new-output-rehearsal.sqlite3>`. It verifies approval/source file hashes, copies the source, applies additive schema only to that copy, imports twice, compares all original application tables and checks database integrity/foreign keys. The CLI accepts no remote destination and is excluded from Worker builds. No HTTP migration/apply route exists.

The 18-account rehearsal produced 255,000 live stamp units, one VIP, maintenance opening 510,000 satang and 490,000 satang remaining. Original tables matched exactly; repeat application added no operations. `test_historical_migration.mjs` and `test_historical_migration_d1.mjs` additionally cover rollback/resume, changed-source rejection, future cash booking continuation and next-year reset. Production has not been migrated or launched.

Rollback: before real rights exist, keep old code/config and disable Rewards flags. After a real import, retain immutable ledgers/claims; resume the same approved run or use authorized audited corrections. Do not restore an old whole database over newer payments or stays. A production apply still needs release readiness, a fresh verified backup and source-drift review at that time.

## Free-night redemption development checkpoint

Migration 006 adds immutable booking redemptions, per-pet FIFO batch allocations, cancellation decisions and original/returned batch provenance. Admin-only routes: GET `/api/rewards/members/:id/reward-bookings`; POST `/api/rewards/redemption-quote`, `/redemptions`, `/redemption-cancellation-quote`, `/redemption-cancellations`. Existing development gates and fresh admin checks apply. No customer Profile or Timeline mutations were added.

Member detail now offers an existing pending overnight booking picker, free nights per pet, server-calculated wallet/cash preview, reason and confirmation. Redemption immediately deducts live FIFO stamps and atomically updates only the existing booking's agreed cash amount, price snapshot and frozen service agreement. No income is created. Existing check-in retains free-night coverage and checkout earning uses only the remaining fully paid cash nights. VIP discounts attributable to free nights are removed rather than stacked.

Cancellation supports whole selected pets with fully free service, including part of a family booking. Calendar-day 7-day/50%/no-show/shop rules preserve per-pet integer totals across original batches. Shop cancellation after source expiry creates one-year compensation dated from the actual notified shop cancellation. Other returns retain original expiry; an expired restored balance can be expired again once for its new ledger state. Unchanged original cash allocations can be reused through a verified immutable agreement chain without duplicate spending.

Still guarded for review: previously paid bookings converted to free rights; Pass/free combinations; special promotions or indivisible cash splits; partial-booking excess-cash refunds before check-in; changed dates/quantities/late fees at check-in; edits/extensions of reward-funded stays. Generic booking delete/edit and Pass conversion cannot silently erase or reuse free-night coverage. These cases remain delivery work, not completed functionality.

`test_redemptions.mjs` and `test_redemptions_d1.mjs` passed on SQLite and actual local Cloudflare D1/workerd: family FIFO, 19.25→Medium leaves0.5, size rates, insufficient/cross-account rejection, request replay/conflict, concurrency, stale quotes, atomic audit rollback, cash-only existing check-in/earning, partial family cancellation, expiry restoration and shop compensation. Existing migration/service/legacy regression passed. TH/EN rendered admin scripts parse; physical-device/LINE acceptance remains outstanding.

Regression found and fixed: the main staff template inserted a Rewards navigation element inside its script when Rewards was enabled. Navigation is now only outside the script; rendered TH/EN scripts are tested with Rewards both enabled and disabled. The older checkout test's whitespace-sensitive assertions were made whitespace-tolerant while retaining its feature-gate checks.

## Mixed cancellation and real cash settlement checkpoint

Pending Rewards bookings now support whole-pet cancellation including pets with both free and cash nights, and cash-only siblings. Cash uses the same approved calendar-day cancellation percentage as stamps. Existing cancellation fees remain payable when a later sibling is cancelled; they are not applied twice. Original receipts are retained. The preview separately shows cancellation charge, remaining invoice, actual cash received, refund due and cash still due. Confirmation changes the booking/rights but does not pretend money has moved.

Migration 007 adds immutable `rewards_booking_cash_records` and `rewards_cash_refund_sources`, validations and source-receipt locks. After the whole booking is cancelled, the admin can record actual receipts/refunds (including several partial payments) with date, time, method, reference/evidence, reason and explicit confirmation. Positive ordinary income/refund rows connect to the existing finance system once. Refunds refer to original receipt sources and cannot exceed the current overpayment or source balance. Cancellation-fee receipts do not earn stamps or qualifying spending. Prior qualifying-spend effects are queued for review without automatic VIP loss.

Read-only admin `GET /api/rewards/members/:id/cancellation-cash` lists up to 50 cancelled bookings and settlement history; same-origin gated `POST /api/rewards/cancellation-cash` records reviewed actual movements. Open spending-impact items are visible through `/api/rewards/exceptions` and the Dashboard review list. There are no new customer-facing mutation APIs.

When some pets remain booked, cancellation quotes/fees and the revised invoice are supported. Excess-payment refund while retaining that booking remains guarded: the admin sees the warning and ordinary check-in refuses excess payment. This checkpoint does not enable partial-booking cash refund transport into a later stay. Previously paid bookings converted to free nights, Pass/free combinations, rescheduling/extensions of reward-funded stays, automatic exception resolution, gifts/settings/reports and full release acceptance remain outstanding.

`test_cancellation_cash.mjs` and `test_cancellation_cash_d1.mjs` passed on SQLite and native local Cloudflare D1: mixed charge/refund calculations, multiple family cancellations, prior fee retention, no-show/shop rules, actual cash and source links, partial cash movements, over-refund rejection, idempotency/concurrency, audit rollback, fresh admin and origin checks, locked original receipts and foreign keys. The portable backup now includes Rewards and Family Profile tables. A synthetic archive was restored to a separate local database with ledger/cash/source rows, triggers and foreign keys verified. Existing service/historical-migration/legacy regressions and Staff/Timeline dry-run builds passed. No Production migration/deployment or real customer cash movement occurred.

## Partial refund to check-in checkpoint (schema 008)

Administrators can now refund excess deposits after a partial family cancellation while the other pets remain booked. Refund-only settlement uses the original receipt sources and updates the booking's net-deposit adjustment atomically with the existing money, audit and source records. Additional incoming deposits continue through the original booking screen. A later cancellation subtracts previously refunded money when calculating the next amount due, preventing a second refund of the same cash.

Schema 008 adds immutable `rewards_booking_cash_handoffs`, the performing staff identity and validation/locking triggers. At ordinary staff check-in, existing refund transactions attach to the new stay in the same D1 batch as the stay, original deposits, consent, price and audit. No new money or credit transaction is created by this handoff. The saved stay snapshot records the net adjustment and original refund history. Stay balances, booking details and stay summaries retain the net amount exactly once. The check-in write compares the exact quoted price document to prevent a concurrent refund from invalidating the confirmed balance. A failed handoff rolls the whole check-in back, and retry/replay cannot attach twice.

The prior partial-refund guard described above is now implemented. Remaining delivery includes previously paid booking redemption conversion, combined Pass/free funding, reward-funded stay rescheduling/extensions, birthday gifts, editable effective-dated settings, full reports, customer Stay Pass cards and release acceptance. Refund effects on qualifying spend/VIP/stamps remain explicit admin review under the confirmed policy; this checkpoint does not silently reconcile those rights.

`test_partial_cash.mjs` and `test_partial_cash_d1.mjs` passed on SQLite and native local D1: two partial excess refunds, net deposit preview, normal staff check-in, one handoff/audit with performing actor, existing cash rows transferred once, invoice/balance conservation, repeat check-in, prevention of extra receipt and history tampering, failed-price rollback, subsequent cancellation using the correct net cash, and foreign keys. A separate restored portable backup retained handoff, refund/source rows and its validation trigger. Historical import/legacy smoke regression, rendered TH/EN scripts and Staff/Timeline dry-run builds passed. No production data/migration/deployment was changed. Physical-device and LINE acceptance remain outstanding.
