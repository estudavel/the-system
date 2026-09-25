# Invitation management

Published first to Sites. GitHub release requires separate owner approval.

## Access diagnostics and administrative history

The admin panel derives five steps from recorded facts: creation, email submission or link generation, email confirmation, accepted password setup, and first successful study-state load. The email step does **not** claim delivery. Older accepted accounts without a dated confirmation show completion with an unavailable timestamp. Incomplete invitations use a server-side Auth user lookup only for the confirmed timestamp; the account data is never returned wholesale to the browser.

The additive `supabase/schema/access-history.sql` adds `app_members.first_access_at` and a service-only `access_events` table. This migration does not modify existing accounts or study payloads. The first successful account load records the timestamp once; earlier first visits cannot be reconstructed, so historical timestamps remain blank until an account loads again. A member can only call the server action for their own authenticated account, after checking membership and password setup.

The server records administrative creations, approvals, renewals, corrections, revocations, archives, access changes and failures. Events record the actor, target, action, outcome and time. They contain no invitation link, token, password or internal note. Email-related outcomes mean **email submission requested** or **link generated**. Event insertion is separate from the action; if it fails after a successful operation, the response marks `auditWarning`, and the UI asks the administrator to check the result. Only the server role can read and insert events; no client role can query the table directly. The UI loads history in pages of 100; events before this change are still represented by the historical invitation and request rows, not invented audit events.

The account screen interprets expired or invalid authentication-link callbacks and gives two next steps: sign in if the user already has a password, or request a renewed link through support. The administrative filter and sort settings are stored only in the administrator's browser under their account ID; selection, invitation links and notes are not stored in those preferences.

## Data and service

Apply `supabase/schema/invitation-management.sql` once, after the account-access and access-requests schemas. The hosted migration was applied as `invitation_management`. Deploy both `supabase/functions/account-admin/index.js` and `invitations.js` as `account-admin`. The public request-access route still permits anonymous submissions; every other route verifies the bearer token, current membership and administrator role. The password-completion route is limited to the authenticated account itself.

`account_invitations` and administrative notes are service-only, protected with RLS and revoked anonymous/authenticated grants. No invitation tokens are stored in this table. Links returned to the administrator remain sensitive and should only be shared with the intended invitee.

Invitations progress through processing, pending, accepted, revoked or failed. Expired is calculated from the configured deadline. Completion is recorded when password setup completes, not when an email is requested. Legacy timestamps that cannot be established remain null. Existing members and study payloads are preserved.

Creation rejects duplicate memberships, invitations and pending requests. Reservation takes a row lock, checks version and enforces a 60-second cooldown. Operations hold a unique lease for five minutes. Finish/failure require that lease. Failed issuance never activates membership. Revocation and expiry block study reads/writes; accepted memberships lose the invitation deadline. Reissuing an invite is forbidden after completion. Correcting an email revokes the former invitation and creates a separate record; if issuance fails, the former stays revoked.

The displayed 1–24-hour validity is an administrative access deadline. Supabase Auth token expiry can be earlier. Unconfirmed users receive invitation links; email-verified users who have not finished setup receive recovery links. Email acceptance by the provider is not proof of delivery.

Bulk actions are confirmed with recipient lists, then run individually with separate success/error results. They are not an atomic transaction and successful items are never silently repeated. No real invitations were sent during automated verification.

## Verification

Tests: `tests/invitation-management.test.mjs`, `tests/invitation-delivery.test.mjs`, `tests/access-requests.test.mjs`, `tests/cloud-migration.test.mjs` (10 passed). TypeScript and production build passed. The supervised browser environment was unavailable, so visual/touch QA and live email delivery remain unverified.

Live checks confirmed 11 memberships retained, 9 historical completed invitations and 1 pending invitation, RLS enabled, and invitation RPC/table access denied to anonymous and ordinary authenticated roles. A narrow private SECURITY DEFINER helper returns only whether an active account has a password; hashes are never returned. Its execution is restricted to service_role.

Security advisor review:
- Service-only tables intentionally have no client RLS policies and no client grants. [Advisor explanation](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).
- Existing `save_study_state` is intentionally a privileged authenticated RPC. It verifies auth.uid, active membership, invitation expiry and per-owner optimistic concurrency. [Advisor explanation](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).
- Existing leaked-password protection is disabled. This setting was not changed in this invitation-management release. [Configuration guidance](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
