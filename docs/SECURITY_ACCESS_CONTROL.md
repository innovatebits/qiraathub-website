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
