# Hosted Supabase verification runbook (issue #10, Layer 2)

Status: **hosted verification not started; hosted schema applied and verified (see preconditions).** A local rehearsal was completed on 2026-12-07 (see below); it does not
substitute for the hosted run. This is a runbook, not evidence of hosted behaviour.
Record results in the table at the end and link them from #10 and #94.

## Preconditions (all must hold before any hosted step)

- [ ] A hosted Supabase project is explicitly designated as the **test/staging** target by the owner.
      If none exists within the free-tier allowance, obtain explicit owner approval for an isolated,
      non-destructive approach. **Never use the production project or production user data.**
- [ ] The project reference is recorded here by the owner (not guessed): `__________`
- [ ] The deployed test web origin is recorded: `__________` (must match the exact redirect allowlist below).
- [ ] Two synthetic mailboxes the owner controls (User A, User B). No real learner data.
- [ ] Test passwords/OTPs/tokens are never written to the repo, issues, PR text or logs.
- [x] Migrations were applied to the test project through the owner's normal reviewed process
      (do not run remote DB commands from local scripts; see `docker-local-development.md`).
      Done 2026-12-07 by the owner: the hosted project had no application schema (no tables or functions, no
      `supabase_migrations.schema_migrations`), so `hosted-bootstrap/01-apply.sql` was run in the hosted SQL editor.
      A re-run was refused by its guard (schema already present). `hosted-bootstrap/02-verify.sql` returned: 5 tables
      (`profiles`, `bookmarks`, `user_notes`, `reading_progress` with RLS enabled and forced; `contact_reports` with RLS
      enabled), the 6 expected functions, 0 anon/PUBLIC table grants, and anon able to execute only
      `submit_contact_report` and the `set_updated_at` trigger function. No migration history table exists on the
      hosted project; baseline it (`supabase migration repair`) before ever using `supabase db push`.
- [ ] The exact redirect URL for the test origin is added by the owner and removed again after the run.

## 1. Configuration inspection (read-only dashboard review)

| Check | Expected | Result |
|---|---|---|
| Site URL and redirect allowlist | Exact app origins and `/auth/callback`; no wildcards to foreign hosts | |
| Email provider | Enabled only for the selected launch methods | |
| OTP / magic-link expiry | Short, documented value (local config uses 3600 s) | |
| Email confirmation on sign-up | Enabled | |
| Google / Microsoft (`azure`) / Facebook | Disabled unless separately approved | |
| Signups / anonymous sign-ins | As intended (anonymous off) | |
| SMTP / sender / templates | Supabase-supported delivery path only; credentials server-side (#102) | |
| Rate limits (email, OTP, sign-in) | Documented values; abuse controls tracked in #92 | |
| Service-role key | Not present in any deployed browser bundle or public env | |
| Deployed `NEXT_PUBLIC_FEATURE_*` | Only launch methods on; optional capabilities off (#112) | |

## 2. Database checks with two synthetic users

Run from the **app or the dashboard SQL editor using User A / User B sessions**, not a service role.

1. A creates a bookmark, note, reading progress, profile preference. B sees none of them.
2. B tries to read/update/delete A's rows by ID (REST and RPC). Expect zero rows or `42501`.
3. B calls `sync_bookmark` / `sync_note` / `sync_reading_progress` with A's `p_owner_id`. Expect `42501`.
4. Anonymous request to each table and RPC. Expect permission denied.
5. Confirm RLS is enabled and forced on all four tables and `delete_my_account` is not executable by `anon`.

## 3. Authentication journeys (per enabled method)

For each of email/password, email OTP, magic link and password recovery, record success and each of:
invalid, expired, replayed (second use), and cancelled/unavailable where applicable.

- Registration vs sign-in behave distinctly and do not reveal whether an email exists.
- Callback redirects only to `/account` or `/reset-password`; a crafted `next` is ignored.
- Email delivery arrives from the intended sender with working links to the exact test origin.
- Sign-out ends the session; a stale tab cannot perform personal-data actions.
- Session refresh works; a revoked/expired session produces a recoverable sign-in state and
  public reading still works.

## 4. Account switching and offline

1. Sign in as A, create offline edits, sign out, sign in as B on the same browser: B sees none of A's data;
   A's queue does not replay as B.
2. Revoke/expire A's session while a sync is pending: operation stays queued, nothing is sent as B.
3. Inspect Cache Storage: no authenticated or private responses are cached.

## 5. Guest access

With no session, and with the Supabase URL blocked in dev tools, `/`, `/quran`, `/surah/1`, `/juz`, `/search`
and the legal pages still load.

## 6. Clean-up

- Delete both synthetic accounts through the self-serve deletion flow and confirm their rows are gone.
- Remove any test-only configuration changed for the run and record that it was restored.

## Local rehearsal (2026-12-07)

A manual walkthrough of the app in a browser against the **local** Supabase stack (CLI-managed Docker, seeded with
`supabase/seed.sql`: synthetic users A and B). It exercises the app code paths but not hosted configuration.
Not a substitute for sections 1-6 above.

| Check | Result |
|---|---|
| Email/password sign-in as A through the real form; account page shows only A's data | Pass |
| Offline bookmark queued as A, then sign-out: stays queued under A's owner id | Pass |
| Sign in as B on the same browser: B sees only B's own bookmark; no A notes or progress | Pass |
| A's queue is not replayed as B (no row created on the server while B is signed in) | Pass |
| Sign A back in: queued bookmark syncs under A and the queue empties | Pass |
| A's session revoked while an edit is queued, then back online: edit stays queued, nothing reaches the server | Pass |
| `/account` with a revoked session shows a normal signed-out page with a Sign in link | Pass |
| Public reading works with no session (`/surah/1` returns 200) | Pass |

Not covered by the rehearsal:

- **Cache Storage inspection** (section 4 step 3): the embedded browser registered no service worker, so there were
  no caches to inspect. Needs a production build in a normal browser.
- **Real network loss:** offline was simulated by overriding `navigator.onLine`.
- **Email flows** (magic link, OTP, recovery), delivery, the hosted redirect allowlist and hosted rate limits.
- **Known, documented gap (F1 in `docs/SECURITY_ACCESS_CONTROL.md`):** sign-out does not clear the previous owner's
  IndexedDB records; they stay owner-partitioned on the device. Observed again; unchanged.

Setup note: `next.config` builds the Content Security Policy at server start from `NEXT_PUBLIC_SUPABASE_URL`. After
changing `.env.local`, restart the dev server, otherwise the browser blocks calls to the new Supabase URL.

## Results

| Section | Date | Environment (no secrets) | Outcome | Notes / evidence link |
|---|---|---|---|---|
| 1 Configuration | | | | |
| 2 Database | | | | |
| 3 Authentication | | | | |
| 4 Switching/offline | | | | |
| 5 Guest access | | | | |
| 6 Clean-up | | | | |

Limitations to restate in the report: results apply only to the tested project and date; provider
availability and email deliverability can change; this run does not replace #92 (abuse protection) or #102 (email).
