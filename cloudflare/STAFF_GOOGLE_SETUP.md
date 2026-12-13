# Little Paws staff Google sign-in

## Live status — 13 December 2026

Google Login is active at https://team.littlepawsphuket.com/login. Google project: `driven-strength-262807`; Web Client: `Little Paws Team Web`. The owner completed an actual Google login, reached the existing owner account, and signed out successfully. Unauthenticated account, finance and user-management APIs return 401. The original staff hostname still redirects through Cloudflare Access.

Google publishing status remains **Testing** with both authorized emails in Test users. Future staff must also be added to Google Test users until a deliberate production publishing change is made. No Gmail, Drive or Contacts scopes are requested.

The hostname-specific Access application `Little Paws Team — Google Login` (`3e9155d6-9ef5-42bb-b0fe-f2d82f5828f3`) applies Bypass policy `c9ec4897-16c4-499c-bf34-c23607b3bde5` only to `team.littlepawsphuket.com`, after explicit owner approval. The original staff hostname and Worker-level protection remain unchanged. App authentication and role checks still protect all data APIs.

The setup instructions below describe initial provisioning and future recovery; the Google Cloud and Access prerequisites have now been completed.


Prepared accounts (owner-authorized):
- aboutadons@gmail.com → existing owner user ID 1, ดอน. Existing Access email and historical actor ID are preserved.
- moohuan@gmail.com → จั๊กจั่น, non-admin care role.

## Owner's one-time Google Cloud setup

1. Sign in to https://console.cloud.google.com/ using the owner's Google account. Create/select a project named `Little Paws`.
2. Open Google Auth Platform → Branding. App name: `Little Paws Team`; choose the owner's support/developer contact email. Authorized domain: `littlepawsphuket.com`. Homepage: `https://littlepawsphuket.com`; privacy URL: `https://team.littlepawsphuket.com/auth/privacy`. The logo is optional during initial setup; use the original Little Paws asset if adding one.
3. Audience: External (personal Gmail accounts). While the app is in Testing, add both `aboutadons@gmail.com` and `moohuan@gmail.com` as test users when the console asks for test users. Request only basic Sign in with Google identity (`openid`, `email`, `profile`). No Gmail, Drive or Contacts permissions are needed.
4. Clients → Create client → Web application. Name: `Little Paws Team Web`. Authorized JavaScript origin, exactly: `https://team.littlepawsphuket.com` (no slash or path). No redirect URI is required for this JavaScript callback implementation.
5. Copy only the **Client ID**, ending in `.apps.googleusercontent.com`, and send it to Codex. Do not send a Client Secret, password or verification code. Google Cloud's own consent/terms and account verification must be completed by the owner if prompted.

Google's setup reference: https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
Token verification reference: https://developers.google.com/identity/gsi/web/guides/verify-google-id-token

## Initial Access findings (resolved)

Production checks found that **every path on the new team domain currently redirects to Cloudflare Access**, including `/login` and `/auth/privacy`. This can be a Worker-level or broader Access application; inspect the actual application before changing its scope. The available Wrangler credentials have Workers/D1 rights but **no Access Apps/Policies write rights**. This was resolved later through the explicitly approved hostname-specific exception described above.

The Cloudflare account owner must use Zero Trust → Access → Applications to review the policy protecting `little-paws-staff`. Preserve the old `staff.littlepawsphuket.com` protection. Prepare a hostname-specific arrangement that lets the new `team.littlepawsphuket.com` reach the Worker's own Google session checks without the Access login page. If Worker-level protection is in use, all custom domains of that Worker are covered; merely adding a DNS name is insufficient. Review protection scope deliberately instead of disabling account-wide or existing staff protections. Do not open the old staff host or customer APIs.

The new application has its own server-side authentication; opening its sign-in entry is not granting user permissions. While `STAFF_GOOGLE_LOGIN="0"`, protected APIs still deny access even after the Access gate is removed. Verify `/api/account`, `/api/dashboard/finance` and `/api/staff-google/users` reject unauthenticated requests before turning Google login on.

Cloudflare references:
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://developers.cloudflare.com/cloudflare-one/access-controls/policies/app-paths/

## Activation after receiving the real Client ID

- Keep `staff.littlepawsphuket.com` and its Cloudflare Access policy unchanged as the recovery entry.
- The new `team.littlepawsphuket.com` custom domain points to the same staff Worker and D1. Every protected route still requires a valid app session; it does not trust client email headers.
- Verify the new domain's `/login`, `/auth/brand.png` and `/auth/privacy` are public and unauthenticated data APIs remain blocked. If an existing wildcard Access application intercepts the new domain, configure this domain deliberately; never disable protection on the old staff host.
- Set `STAFF_GOOGLE_CLIENT_ID` to the registered Web Client ID and `STAFF_GOOGLE_LOGIN="1"` in `cloudflare/wrangler.staff.production.toml`; origin must stay `https://team.littlepawsphuket.com`.
- Deploy and let the owner complete an actual Google sign-in on their own device. Check owner identity/permissions and logout before considering the entry ready.
- Test จั๊กจั่น's care-only entry (checklist, notebook, activities, media and family replies). Confirm finance/settings/user administration endpoints return 403 for care staff.
- Retain the original entry; there is no need to remove it for Google login to work.

## Implementation and privacy

RS256 Google signature + issuer/audience/expiry/nonce/email verification; explicit allowlist; immutable Google subject association; same-origin callback; short-lived single-use challenges; rate limiting; opaque secure HttpOnly SameSite cookies; 12-hour sessions. Every request rechecks active staff, allowlist, identity and session_version. Disabling Google access revokes sessions. No Google refresh/access token, user password or Google API permission is needed for this callback model.

Account owner role is read from `app_users.is_admin`, never from Google claims or a submitted email. For authorized Google aliases, SQL permission checks continue to use the original staff Access identity, preserving historical ownership.

Use Account → Manage users → Manage team Google sign-in to add or disable care accounts. Legacy Access-only user setup remains available. This release prepares infrastructure and identities; actual Google sign-in was subsequently enabled and tested as described in the live status above.
