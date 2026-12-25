# Little Paws change and release rules

The owner requires GitHub synchronization for every program change. Apply this to staff, timeline, public site, database migrations, assets and scripts.

1. Review the diff and run relevant tests. Include required source, generated files, approved public assets, tests and migrations. Exclude unrelated edits, private customer data, secrets, backups and local deployment state.
2. Commit and push every completed change to `littlepawsphuket/littlepaws` even when no deployment is requested. Use a named branch for work awaiting integration. Verify the remote branch SHA with `git ls-remote`. Preserve remote history and never force-push.
3. For each authorized production release, publish the exact tested commit to GitHub `main` as part of the same release. Verify the remote SHA before deploying. Respect branch protection and use a pull request when required. Build from that clean commit and deploy only the authorized services. A code change alone does not authorize a production release.
4. Verify the live version and smoke-test the affected service. Report the GitHub commit and production status together. If either step fails, report which version is live and which is on GitHub, and resolve the mismatch before marking the release complete.

## Staff versioning
For every staff production release, use a new immutable lightweight Git tag of the form `staff-vMAJOR.MINOR.PATCH` on the exact tested main commit. Start at 1.0.0. Check remote tags first. Increment PATCH for fixes or cosmetic changes, MINOR for new compatible features, MAJOR for breaking changes. Reset lower components to zero. Build with `STAFF_PRODUCTION=1 node build_release.mjs <absolute-output-directory>` from a clean checkout with that tag. Verify the displayed numeric version in staff_build.mjs. Push and verify both main and the tag before deployment. Include version and full SHA in the Cloudflare release message. Never move an existing tag.
For each staff release, prepend Thai and English feature and fix notes to cloudflare/staff_releases.mjs before tagging. Keep earlier entries intact.
