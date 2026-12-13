# Source release — 13 December 2026

Source synchronized from the production working directory. Staff release: `c7ea8271-50f4-4a72-b4d9-49895e2abce9`.

Includes customer website assets, Member and VIP themes, family profiles and timelines, Stay Pass and Rewards workflows, customer advances and directory filters, daily care, and Google staff login.

Production configuration: `cloudflare/wrangler.staff.production.toml` and `cloudflare/wrangler.timeline.production.toml`. Install dependencies with `npm ci` in `cloudflare/`. Public website assets are included at `public-site/private-club/dist/`. See `cloudflare/STAFF_GOOGLE_SETUP.md` for staff authentication setup.

Deploying requires separately configured Cloudflare credentials and secrets. The Google client ID is public configuration; no client secret is included. Customer databases, uploaded private media, credentials, local backups, and one-off production maintenance scripts are excluded. Database contents and account changes are not versioned here. SQL schema and migrations are included for review; do not rerun them blindly against an existing production database.

This commit synchronizes source only and does not deploy or change production data.
