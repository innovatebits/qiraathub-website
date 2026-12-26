# Security access-control matrix

This matrix records the current owner-isolation boundary for issue #10. It is
review evidence, not a claim that provider configuration or production release
approval is complete.

## Personal-data resources

| Resource | Anonymous | Authenticated owner | Authenticated non-owner | Service role / exception |
|---|---|---|---|---|
| `profiles` | Deny all table access | Select/insert/update own profile | Deny select/update; insert denied by policy | Service role is privileged infrastructure and may not be used for normal browser operations |
| `bookmarks` | Deny all table access | Select/insert/update/delete own rows | Deny all CRUD | Sync and account deletion are the only explicit application flows |
| `user_notes` | Deny all table access | Select/insert/update/delete own rows | Deny all CRUD | Sync operations must carry the verified owner ID |
| `reading_progress` | Deny all table access | Select/insert/update/delete own row | Deny all CRUD | Sync operations must carry the verified owner ID |

## RPC operations

| Operation | Anonymous | Authenticated owner | Authenticated non-owner | Result |
|---|---|---|---|---|
| `sync_bookmark` | Revoke execute | Allowed only when `p_owner_id = auth.uid()` | Rejected | Owner-scoped row upsert/tombstone |
| `sync_note` | Revoke execute | Allowed only when `p_owner_id = auth.uid()` | Rejected | Owner-scoped revision/tombstone |
| `sync_reading_progress` | Revoke execute | Allowed only when `p_owner_id = auth.uid()` | Rejected | Owner-scoped latest revision |
| `delete_my_account` | Revoke execute | Deletes only `auth.uid()` | Not applicable | Cascades personal rows through `auth.users` |

## Application and synchronization boundaries

| Surface | Access rule | Implementation |
|---|---|---|
| Public Quran reader/search/public study | No sign-in required | Public routes and public static assets; public service-worker cache requires public cache markers |
| Account export | Verified session required | `apps/web/src/app/account/export/route.ts` |
| Personal server actions | Verified session plus feature flag and Zod/boundary validation | `apps/web/src/app/actions/personal-data.ts`, `apps/web/src/app/actions/account.ts` |
| Password/OTP/magic-link/OAuth actions | Per-method feature flag and server-side input checks | `apps/web/src/app/actions/auth.ts`, `apps/web/src/app/auth/callback/route.ts` |
| Offline outbox and replay | Active authenticated owner must match queued owner | `apps/web/src/lib/offline/sync.ts` |
| IndexedDB private state | Partitioned by owner ID | `apps/web/src/lib/offline/repository.ts` |
| Service worker | Private/account responses are never deliberately cached | `apps/web/public/sw.js` |

## Enforced controls

- Every personal-data table has RLS enabled and forced.
- Policies compare the owner column with `(select auth.uid())`.
- The `anon` and `public` roles have no table privileges or direct sync-RPC
  execute privileges for personal resources.
- The authenticated role has table grants, while RLS remains the row boundary.
- Sync RPCs validate `p_owner_id` against `auth.uid()` and use safe search paths.
- Account export and private routes use `no-store, private` responses.
- Public reader responses require an explicit public cache marker and cannot
  contain `Set-Cookie`.

## Verification

The source-of-truth database tests are
`supabase/tests/user-data-rls.test.sql`,
`supabase/tests/delete-account.test.sql`, and
`supabase/tests/contact-reports.test.sql`.

Run:

```bash
bun run db:reset
bun run db:test
```

## Expired or revoked sessions

An expired or revoked session reaches PostgreSQL as the `authenticated` role with no verified
subject (`auth.uid()` is null), and reaches server code as a failed `auth.getUser()`.

| Resource / operation | Expected result | Proving test |
|---|---|---|
| Table reads (`profiles`, `bookmarks`, `user_notes`, `reading_progress`) | Zero rows | `user-data-session-boundaries.test.sql` |
| `sync_*` RPCs | `42501` owner mismatch | `user-data-session-boundaries.test.sql` |
| `delete_my_account` | `28000 not_authenticated` (anon: `42501`) | `user-data-session-boundaries.test.sql` |
| Personal server actions | Redirect to `/sign-in?error=auth`, no query issued | `app/actions/personal-data.test.ts` |
| Offline sync | Outbox kept, nothing acknowledged, nothing sent to the RPC | `lib/offline/account-isolation.test.ts` |

## Inventory conclusions

- **Tables:** `profiles`, `bookmarks`, `user_notes`, `reading_progress` (user-owned, RLS forced) and
  `contact_reports` (all direct table privileges revoked; insert only through the audited RPC).
- **Views / materialized views / storage buckets and policies:** none exist in `supabase/migrations`.
  Any future one needs a matrix row and a pgTAP test before merge.
- **`SECURITY DEFINER` functions:** `delete_my_account` (acts only on `auth.uid()`, null rejected,
  `search_path = ''`, execute revoked from `public`/`anon`) and `submit_contact_report`
  (`search_path = ''`, execute grants limited by its migration). The three `sync_*` functions are
  `SECURITY INVOKER`, so RLS applies to them as well as the explicit `auth.uid()` check.
- **Service role:** exactly one sanctioned operation — contact-report submission through
  `lib/supabase/contact-service.ts` (ADR-024), `server-only`-guarded; everything else reads only the
  publishable key (`apps/web/src/lib/supabase/env.ts`).

## Findings

No P0 or P1 vulnerability was found. Severity is by this audit's judgement and needs human review.

| # | Severity | Finding | Status |
|---|---|---|---|
| F1 | Low | Records of a signed-out owner stay in IndexedDB, owner-partitioned and not readable by another account through the app. **Partly remediated:** signing out from the account page now clears this device's copy when nothing is waiting to sync, and otherwise lets the user choose sync, keep or discard (ADR-019; unit tests and `e2e-account/sign-out.spec.ts`, local Supabase). **Still open:** records stay when the user chooses to keep waiting changes, when the session ends any other way (expiry, revocation, sign-out in another tab or on another device), when the browser has JavaScript disabled (by design of the form fallback; not tested), and for another device after the account is deleted; offline, sign-out cannot complete at all. | Partly remediated; remainder tracked with #11/#88 (lifecycle) |
| F2 | Low | `PersonalAyahControls` activates an owner from `auth.getSession()` (unverified local storage). Server writes still require a verified `auth.getUser()`, and sync re-verifies before every replay, so impact is limited to local display. | Accepted; noted |
| F3 | Info | `/auth/callback` honours only `next=/reset-password` and otherwise lands on `/account`; arbitrary `next` values are ignored (no open redirect). | Covered by test |
| F4 | Info | Hosted configuration (provider enablement, redirect allowlist, SMTP, session lifetime, email confirmation) cannot be established from source. | Open: Layer 2 verification |

## Added regression coverage

| Boundary | Test |
|---|---|
| Forged owner on insert/update, ownership transfer, cross-owner delete, expired session, definer grants | `supabase/tests/user-data-session-boundaries.test.sql` |
| Anonymous/expired/revoked callers, flags off, malformed input, forged owner fields, non-enumeration | `apps/web/src/app/actions/personal-data.test.ts` |
| Per-method flag fail-closed, provider allowlist, input validation, uniform errors, redirect origin, recovery | `apps/web/src/app/actions/auth.test.ts` |
| Callback: replayed/invalid/missing code, cancelled consent, open redirect, unconfigured | `apps/web/src/app/auth/callback/route.test.ts` |
| Account switch, sign-out, revoked session, expiry during sync, idempotent replay, owner partitioning | `apps/web/src/lib/offline/account-isolation.test.ts` |
| Public routes independent of Supabase and session | `apps/web/src/lib/auth/guest-access.test.ts` |

## Limitations and Layer 2 (hosted) verification still required

- The pgTAP files require the local Supabase stack (Docker). They were written but **not executed**
  in the authoring environment; run `bun run db:reset && bun run db:test` before merge.
- Application tests use mocked Supabase clients. They prove this code's authorization decisions, not
  Supabase Auth's token handling (PKCE, expiry, replay), which needs hosted verification.
- Before release, with two synthetic accounts in a designated hosted test project: verify email/password,
  email OTP and magic-link delivery, exact redirect allowlist, session refresh/expiry, sign-out and
  cross-account isolation. Do not use production data. Record the results in #10 and #94.
- Register-vs-sign-in UI copy, resend cooldowns and rate limits are not changed here (#92, #102).
