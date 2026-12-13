# Hosted Supabase verification runbook (issue #10, Layer 2)

Status: **hosted verification partly completed on 2026-12-07 (single-user and cross-user read checks, deletion); email-confirmation paths, hosted write-side cross-user checks and offline/switching not run (see "Hosted run").** A local rehearsal was also completed (see below). This is a runbook; the hosted run section records only what was observed.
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
- [x] The exact redirect URL for the test origin is added by the owner and removed again after the run.
      Done 2026-12-07/08: `http://localhost:3000/auth/callback` was added for the run and removed afterwards by the owner;
      the Site URL was left at the Supabase default (`http://localhost:3000`), which is fine for this test project only.

## 1. Configuration inspection (read-only dashboard review)

| Check                                   | Expected                                                              | Result |
| --------------------------------------- | --------------------------------------------------------------------- | ------ |
| Site URL and redirect allowlist         | Exact app origins and `/auth/callback`; no wildcards to foreign hosts |        |
| Email provider                          | Enabled only for the selected launch methods                          |        |
| OTP / magic-link expiry                 | Short, documented value (local config uses 3600 s)                    |        |
| Email confirmation on sign-up           | Enabled                                                               |        |
| Google / Microsoft (`azure`) / Facebook | Disabled unless separately approved                                   |        |
| Signups / anonymous sign-ins            | As intended (anonymous off)                                           |        |
| SMTP / sender / templates               | Supabase-supported delivery path only; credentials server-side (#102) |        |
| Rate limits (email, OTP, sign-in)       | Documented values; abuse controls tracked in #92                      |        |
| Service-role key                        | Not present in any deployed browser bundle or public env              |        |
| `featureConfig` at the deployed commit  | Only launch methods on; optional capabilities off (#112)              |        |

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

| Check                                                                                                        | Result |
| ------------------------------------------------------------------------------------------------------------ | ------ |
| Email/password sign-in as A through the real form; account page shows only A's data                          | Pass   |
| Offline bookmark queued as A, then sign-out: stays queued under A's owner id                                 | Pass   |
| Sign in as B on the same browser: B sees only B's own bookmark; no A notes or progress                       | Pass   |
| A's queue is not replayed as B (no row created on the server while B is signed in)                           | Pass   |
| Sign A back in: queued bookmark syncs under A and the queue empties                                          | Pass   |
| A's session revoked while an edit is queued, then back online: edit stays queued, nothing reaches the server | Pass   |
| `/account` with a revoked session shows a normal signed-out page with a Sign in link                         | Pass   |
| Public reading works with no session (`/surah/1` returns 200)                                                | Pass   |

Not covered by the rehearsal:

- **Cache Storage inspection** (section 4 step 3): the embedded browser registered no service worker, so there were
  no caches to inspect. Needs a production build in a normal browser.
- **Real network loss:** offline was simulated by overriding `navigator.onLine`.
- **Email flows** (magic link, OTP, recovery), delivery, the hosted redirect allowlist and hosted rate limits.
- **Known, documented gap (F1 in `docs/SECURITY_ACCESS_CONTROL.md`):** sign-out does not clear the previous owner's
  IndexedDB records; they stay owner-partitioned on the device. Observed again; unchanged.

Setup note: `next.config` builds the Content Security Policy at server start from `NEXT_PUBLIC_SUPABASE_URL`. After
changing `.env.local`, restart the dev server, otherwise the browser blocks calls to the new Supabase URL.

## Hosted run (2026-12-07)

Environment: the owner's hosted Supabase **test project** (new prototype project, no real learner data), reached from a
local dev server at `http://localhost:3000` (`NEXT_PUBLIC_APP_URL` set to that origin; its callback URL was added to the
redirect allowlist for the run). Two synthetic accounts (`+u1`, `+u2` plus-addressed aliases of an owner-controlled
mailbox) were created in the dashboard with Auto Confirm and **deleted through the app's own deletion flow** at the end.
No passwords, keys or tokens are recorded here.

| Check                                                                                                                            | Result                                          |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Sign-in through the real form as A reaches `/account` and shows A's email                                                        | Pass                                            |
| A inserts own bookmark and note; A reads exactly those rows                                                                      | Pass                                            |
| Anonymous key reads bookmarks, notes, profiles, reading progress, contact reports                                                | Refused on all (401, 42501)                     |
| A inserts a bookmark with another user's id                                                                                      | Refused (403)                                   |
| A's export: 200, attachment, `no-store, private`, only A's email and note                                                        | Pass                                            |
| Profile row is created on first save (A had none before)                                                                         | Pass                                            |
| Sign-out, then export returns 401; `/bookmarks` and `/account` show only a sign-in prompt; A's data absent                       | Pass                                            |
| Public reading while signed out (`/surah/1`)                                                                                     | Pass                                            |
| B signed in (manually): export has B's email only, 0 bookmarks, 0 notes; no A email or note on B's export or bookmarks page      | Pass                                            |
| A's rows unchanged after B's session (1 bookmark, 1 note, 1 profile; note text intact)                                           | Pass                                            |
| Account deletion through the app for B and for A: confirmation shown, export then 401, A's sign-in returns `invalid_credentials` | Pass (B's sign-in after deletion not re-tested) |

Not run on hosted:

- **B editing or deleting A's rows through the API** (no B token available). Covered locally by the pgTAP tests, not
  observed on hosted beyond the 403 spoofed-insert refusal above.
- **Email confirmation, magic link, OTP, recovery and the invalid, expired and replayed link cases.** Sign-up by email hit
  the project's email rate limit (`429 over_email_send_rate_limit`), so accounts were created in the dashboard instead.
- **Offline queue and account switching** (section 4) and **Cache Storage** inspection.
- **Dashboard configuration (section 1):** only the public `/auth/v1/settings` values were read: email provider enabled;
  Google, Azure and Facebook disabled; anonymous sign-ins off; sign-ups open; `mailer_autoconfirm` false. SMTP/sender,
  rate-limit values, OTP expiry and the Site URL were **not** confirmed.

Findings to follow up:

- A hosted sign-up that hits the email rate limit shows only the generic `error=signup`; the cause is not visible to
  the user or in the server log. Consider a distinct "try again later" message and logging the error code server-side.
- A's browser session returned 401 on the export about an hour after sign-in; signing in again worked. Cause not
  established (expiry versus another cause); not recorded as a pass.
- Saving `enen` as the preferred language produced no row and no visible message. It is unknown whether the save was
  rejected or not submitted; check client and server validation feedback.
- While signed in as B the page tried to reach `http://127.0.0.1:54321` (the earlier local stack), which the CSP blocked.
  No local address exists in the source. Most likely cause (not reproduced): after `.env.local` was switched from the local
  stack to the hosted project, the browser kept a client bundle compiled with the old `NEXT_PUBLIC_SUPABASE_URL` while the
  restarted server built its CSP from the new one. Developer-only; not related to F1. After changing `.env.local`, restart
  the dev server and hard-refresh or clear site data. Production check on 2026-12-08: the deployed CSP `connect-src` lists
  no Supabase host (`self` and Cloudflare Insights only), so production is not configured for Supabase yet and no mismatch
  is possible there. When auth is enabled on production, set the `NEXT_PUBLIC_SUPABASE_*` variables in the build
  environment, redeploy, and confirm `connect-src` lists exactly the project host.
- The email allowance on the built-in sender is small; testing email paths needs custom SMTP or a later window (#102).

Owner follow-up: confirm SMTP, rate limits, OTP expiry, JWT expiry and Site URL (section 1). The test redirect URL has
already been removed (see preconditions). Before real use, set the Site URL to the production origin and add its
`/auth/callback` to the redirect allow-list.

## Results

| Section             | Date       | Environment (no secrets)                           | Outcome | Notes / evidence link                                                                                   |
| ------------------- | ---------- | -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| 1 Configuration     | 2026-12-07 | Hosted test project, public settings endpoint only | Partial | Dashboard values (SMTP, rate limits, OTP expiry, Site URL) not confirmed                                |
| 2 Database          | 2026-12-07 | Hosted test project                                | Partial | Read isolation, anon refusal and spoofed insert pass; B-writes-to-A not run on hosted                   |
| 3 Authentication    | 2026-12-07 | Hosted test project, dashboard-created users       | Partial | Password sign-in, sign-out pass; email paths blocked by rate limit                                      |
| 4 Switching/offline |            |                                                    | Not run | Covered by the local rehearsal only                                                                     |
| 5 Guest access      | 2026-12-07 | Hosted test project                                | Pass    | Export 401, gated pages, public reading                                                                 |
| 6 Clean-up          | 2026-12-07 | Hosted test project                                | Partial | Both accounts deleted via the app; test redirect URL removed by the owner; Site URL left at the default |

Limitations to restate in the report: results apply only to the tested project and date; provider
availability and email deliverability can change; this run does not replace #92 (abuse protection) or #102 (email).

## Email templates: one-time code (owner action on the hosted project)

Email OTP and magic link share Supabase's email templates (`confirmation` for a new address, `magic_link` for an existing one). The Supabase default templates contain only a link, so the "Email one-time code" form's 6-digit code was never sent. The local templates in `supabase/templates/` now carry both the code (`{{ .Token }}`) and the link (`{{ .ConfirmationURL }}`), and `supabase/config.toml` applies them to the local stack only.

Verified locally on 2026-12-13 (Mailpit, synthetic address, removed afterwards): a new address received the code and link; the code verified with `type=email`; an existing user received the `magic_link` email with a code.

**Hosted project not changed.** Hosted templates live in the dashboard (Authentication, Email Templates). Before enabling email OTP, the owner should paste the same two templates there, then repeat the OTP check on the hosted project, including expiry and a reused code. Until then the hosted OTP journey is unverified and the flag must stay off.

### Common email layout (all auth emails)

Every auth email (`confirmation`, `magic_link`, `recovery`, `invite`, `email_change`, `reauthentication`) now shares one branded layout with a support footer (`legalConfig.supportEmail`). The HTML in `supabase/templates/` is generated: edit `scripts/build-auth-emails.ts` and run `bun run build:auth-emails`; a unit test fails if the committed files drift. Supabase security-notification emails (password changed and similar) are not configurable through CLI 3.4.0 and are not covered. The hosted project is **not** changed: the owner must paste each generated template and subject into the dashboard (Authentication, Email Templates) and configure custom SMTP (#102) before launch.
