# Deployment and delivery pipeline

Phase 1 of the architecture plan (v0.3.0). This document describes the
pipeline **as it actually is**, distinguishing what is live from what is
owner-pending. Do not read a pending item as a guarantee: if it is listed
under "Owner-pending", it does not protect production yet. Go-live authority
remains [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) (#74); this document is
the mechanism, not the go/no-go decision.

## What is live today

### CI (`.github/workflows/ci.yml`, existing workflow)

Runs on pull requests to `main` and pushes to `main`, three jobs:

- `checks`: frozen Bun install, typecheck (all packages), lint, unit tests,
  Quran corpus structural validation, Playwright suites (default, enabled,
  reader, reader-v2, offline, Cloudflare-cookie), production build.
- `account-e2e`: signed-in export/deletion against a seeded local Supabase.
- `rls`: local Supabase start, migration lint, pgTAP RLS tests.

Phase 1 ratchets are enforced **through the script entry points this
workflow already runs**, because the automation integration cannot write
`.github/workflows/*` on this repository (verified 2026-12-19: tree creation
returns `403 Resource not accessible by integration`, same restriction as on
the maintainer's personal repos). So `bun run lint` and `bun run test` are
the gates:

| Gate                | Command (run by CI)                  | What it enforces                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lint, every package | `bun run lint` → `turbo run lint`    | ESLint in `apps/web` (Next.js config) and in every `packages/*` (shared root `eslint.config.mjs`). Before Phase 1 only `apps/web` linted.                                                                                                                                                                                                                                                                                                                                                        |
| Format              | `bun run format:check` (in `lint`)   | Prettier over source/config/docs scope. Imported Quran content data, vendored skill packs and lockfiles are excluded in `.prettierignore`, together with a dated baseline of pre-existing unformatted files. New files must be formatted; substantially rewriting a baseline file means formatting it and deleting its baseline line in the same commit (small fixes should not reformat a whole file; a dedicated formatting PR can burn the list down in bulk). The baseline must only shrink. |
| Migration dates     | `bun run check:migrations`           | A migration filename must not be dated after the current UTC date. One grandfathered exception (`20261220000000_...`, already merged before the gate; renaming an applied migration is worse than the future date).                                                                                                                                                                                                                                                                              |
| Version sync        | `bun run check:version`              | Root `package.json` version is the single source of truth; any workspace `package.json` version that reappears must equal it.                                                                                                                                                                                                                                                                                                                                                                    |
| Unit-test coverage  | `bun run test` (Vitest `--coverage`) | Coverage floors in each package's Vitest config, set slightly below the measured 2026-12-19 values (see the config comments). Ratchet the floors up as coverage improves; never lower them to make a red build green without recording why in the PR.                                                                                                                                                                                                                                            |

### Dependabot (`.github/dependabot.yml`, live on merge)

Weekly version-update PRs for Bun workspaces (minor/patch grouped) and
GitHub Actions. Known limitation: GitHub's dependency graph does not read
`bun.lock`, so Dependabot **alerts** cover direct dependencies from
`package.json` only, and Bun security-update PRs are not supported by
Dependabot today. `bun audit` is the compensating check for transitive
vulnerabilities; it is included in the owner-pasted `ci.yml` update below
and can be run locally at any time.

### Cloudflare Workers Builds (connected, behaviour not fully verified)

PR checks include a "Workers Builds: qiraathub-website" check (observed on
PR #242, success in 1m28s), so a Cloudflare Git integration is connected to
this repository and builds the Worker (`apps/web/wrangler.jsonc`, Worker
name `qiraathub-website`, `previews: {}` present). What that integration
deploys — preview version per PR, production on merge to `main`, or build
only — is **account configuration that cannot be verified from the
repository**. The owner must confirm it in the Cloudflare dashboard
(Workers & Pages → `qiraathub-website` → Settings → Builds: production
branch, build command, deploy command, non-production branch builds) and
record the result here. Until then, do not claim PR preview URLs or
merge-to-production deploys exist. Production deployment is owned by
the CD workflow below (live since Deploy #39, 2026-12-29); manual
`bun run cf:deploy` is the fallback only. Confirming Workers Builds
does not also deploy production remains owner-pending — until then
treat a double deploy on merge as possible.

### Branch protection

`main` requires a pull request and at least one approving review from a
write-access account other than the PR author (observed on PR #242). Keep
it that way; the CD design below assumes it.

## Owner-pending

The following are prepared and ready, but each needs an owner account action.
Exact steps are in the owner checklist at the end of this document.

1. **Workflow files.** `codeql.yml` and production-only `deploy.yml`
   are on `main` and live (CD proven by Deploy #39, 2026-12-29). An
   updated `ci.yml` adding the Lighthouse job (#39,
   `docs/PERFORMANCE_BUDGETS.md`) and making `bun audit` blocking is
   prepared with the #39 PR and still needs owner paste via the GitHub
   web UI **after that PR merges** (integration cannot write workflows;
   pasting first would run Lighthouse without its config). Until the
   paste lands and a run passes, neither gate is live.
2. **No staging (owner decision 2026-12-28, ADR-023 amended).** There
   is deliberately no staging Worker or staging Supabase project.
3. ~~GitHub `production` environment/secrets and `deploy.yml` paste~~
   done 2026-12-29; Deploy #39 green end to end.
4. **Secret scanning** (and push protection) enablement in repository
   settings. For a public repository secret scanning is available; it is a
   settings toggle the integration cannot set.
5. **Workers Builds confirmation** (above): CD owns production
   deploys; confirm Workers Builds is build/preview only so they
   cannot race. Still unconfirmed.

## CD (live since 2026-12-29; ADR-023 amended: production-only, no staging)

First green run: [Deploy #39](https://github.com/innovatebits/qiraathub-website/actions/runs/52566145857)
on `a8ec5d8` — verify, hosted migrations (`supabase db push --remote`;
`--remote` is required, the CLI defaults to the local stack), Worker
deploy and smoke all passed. Every merge/push to `main` triggers
Deploy, so merging is a production deploy decision.

`deploy.yml` on merge to `main` (and manual dispatch):

1. `verify`: the same gates as CI `checks` + `rls` must pass on the exact
   commit (the workflow re-runs them; it does not trust a stale PR run).
2. `production`: requires **manual approval** in the GitHub `production`
   environment. On approval: `supabase db push --dry-run`, then apply
   hosted migrations to production (`db push --remote`), deploy the
   production Worker, run smoke checks against `https://qiraathub.app`
   (`/`, `/quran`, `/surah/1`, `/sign-in`, `/api/health`, expecting
   200). Smoke curl sends User-Agent
   `Mozilla/5.0 (compatible; QiraatHub-Smoke/1.0)` — Cloudflare
   returned 403 to the default curl agent on the first deployed run;
   if 403 recurs, add a WAF skip rule for that User-Agent rather than
   weakening the check.

**Accepted risk:** with no pre-production environment, the first run of
a migration/Worker combination is production. Mitigations are the full
CI/account-e2e/RLS gates on the exact commit, the manual approval gate,
expand/contract migrations, the in-job dry-run, a pre-push export,
post-deploy smoke checks, and Worker-version rollback. Migrations deploy
from CI so Worker and schema cannot drift.

### Hosted migration rules

- Migrations are forward-only. Every migration carries rollback notes in
  its header comment (existing convention).
- **Expand/contract:** a release may only add schema the previous Worker
  version tolerates (new tables/columns/policies). Destructive changes
  (drop/rename/narrow) ship in a later release, after the code that needs
  the new shape is live and the old shape is unused. Never put a
  destructive migration in the same release as the code that depends on it.
- Filename dates must not run ahead of the authoring date (CI gate above).
- Before `supabase db push` against production, confirm a current export
  exists (see [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md), #75);
  until automated backups land, that export is a manual owner step.

### Supabase Preview check failure: missing migration history (diagnosed 2026-12-20; resolved 2026-12-28)

Symptom: the `Supabase Preview` check fails in ~15 s on every `main`
commit with `relation "profiles" already exists (SQLSTATE 42P07)` on
`create table public.profiles`, and is `skipped` on pull requests.

Root cause: this is not a preview-branch replay and not a duplicate
migration. `public.profiles` is created exactly once, in
`20261124000000_initial_schema.sql` line 1. The hosted project's schema
was applied manually on 2026-12-07 by running
`docs/development/hosted-bootstrap/01-apply.sql` in the SQL editor (see
`docs/development/hosted-supabase-verification.md`), which deliberately
does not create `supabase_migrations.schema_migrations`. The Supabase
GitHub integration's "Deploy to production" therefore sees an empty
migration history on merge to `main` and tries to apply every migration
from the first one, against a database that already has the schema. PR
checks are `skipped` because preview branching is not active on this
project (Free plan), so the failure only surfaces after merge. The CI
`rls` job applying the same migrations to a fresh local database passes,
which confirms the migration files themselves are consistent.

**Resolved 2026-12-28 (owner step 3, Refs #103):** diagnostic SQL
confirmed the later 9 migrations were absent hosted; the bootstrap 9
were baselined with `migration repair --status applied`, a backup/dry-run
preceded `db push --remote` applying the remaining 9, and
`supabase migration list --remote` shows all 18 versions local = remote.
Whether Supabase "Deploy to production" was disabled (step 1 below) is
not yet confirmed — do not assume a single migration-deploy owner until
that is verified. The procedure below is retained as the runbook record.

Do not "fix" this by editing the initial migration (e.g. adding
`IF NOT EXISTS`): the replay would then fail on the next object, and
editing applied migrations breaks history integrity. The fix is to
baseline the hosted migration history. Owner steps, in order:

1. Decide the single migration-deploy owner. ADR-023 gives that role to
   the CD workflow (`supabase db push`); if the Supabase GitHub
   integration also deploys on merge, the two will race. Either disable
   "Deploy to production" in Supabase dashboard → Project Settings →
   Integrations → GitHub (recommended, keeps ADR-023), or keep the
   integration and remove the `db push` steps from `deploy.yml`. The
   baseline below is required either way before the first `db push`.
2. Confirm which migrations the hosted project actually has. The
   bootstrap snapshot covered the 9 migrations up to `20261207000000`.
   Whether the 9 later migrations (`20261208000000` …
   `20261220000000`) were applied manually afterwards is not recorded;
   check before marking anything applied, e.g. in the SQL editor:

   ```sql
   select to_regclass('public.reading_days') as reading_days_20261215,
          exists (select 1 from information_schema.columns
                  where table_schema = 'public'
                    and table_name = 'contact_reports'
                    and column_name = 'closed_at') as closed_at_20261219,
          to_regprocedure('public.clamp_client_updated_at()')
            as clamp_fn_20261208;
   ```

3. Baseline only the versions confirmed applied (at minimum the
   bootstrap 9), from a checkout with the Supabase CLI linked to the
   hosted project (`supabase link --project-ref <ref>`):

   ```bash
   supabase migration repair --status applied \
     20261124000000 20261125000000 20261125000001 20261125000002 \
     20261125000003 20261125000004 20261204000000 20261204000001 \
     20261207000000
   supabase migration list   # local vs remote must agree on those 9
   ```

   Add any later version to the repair command only if step 2 (or the
   dashboard migration list) proves it is already applied.

4. Preview what remains, then apply it (export first, per the rule
   above): `supabase db push --dry-run`, review the pending list, then
   `supabase db push`. If a pending migration fails with "already
   exists", it was applied manually without history: stop, verify its
   objects, repair that single version as applied, and repeat — do not
   edit the migration file.
5. Verify: `supabase migration list` shows all 18 versions applied
   locally and remotely, and the next merge to `main` gets a green (or,
   if integration deploy was disabled in step 1, absent/skipped)
   `Supabase Preview` check.

## Rollback runbook

Decide first which layer is broken; roll back only that layer.

### Bad Worker release (code/config)

1. Cloudflare dashboard → Workers & Pages → `qiraathub-website` →
   Deployments: roll back to the previous known-good version. (Wrangler
   equivalent from a checkout: `bunx wrangler rollback` in `apps/web`.)
   This is the fastest path and needs no rebuild.
2. If dashboard rollback is unavailable, redeploy the previous known-good
   commit: check it out and run `bun run cf:deploy`.
3. Verify: guest reader home and a surah page load signed out; sign-in page
   renders; response headers still match `security-headers.ts`.
4. Record what happened in the release record
   ([RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) section 5) and open/fix
   the issue before re-deploying.

A flag misbehaving is a code change, not a live toggle (ADR-022): set the
flag to `false` in `featureConfig`, update the readiness record in the same
commit, merge, redeploy — or roll back the Worker version as above.
Existing user data is kept either way.

### Bad migration

Migrations are forward-only; do not edit or delete an applied migration.
Ship a new corrective migration. If data was lost, restore from the export
taken before the push (backup procedure #75). The expand/contract rule is
what guarantees the previous Worker version keeps working against the new
schema while you do this.

### Rehearsal

Rollback is **not yet rehearsed** (release gate G16). With no staging,
rehearse on production with the current known-good version (exact
owner steps prepared 2026-12-29): note current Worker version ID and
the previous version, roll back one version in the dashboard, verify
`/`, `/surah/1`, `/api/health` return 200, then roll forward to the
current version (or re-run Deploy on `main`), verify again, and
record date, versions, duration and result here and in the release
checklist. Do this in a quiet window; guest reader must stay up
throughout — if any check fails after rollback, roll forward
immediately.

## Release and tagging procedure

Versioning: root `package.json` only; bump it in the release PR together
with the `CHANGELOG.md` entry (move Unreleased items under the new version
with the release date). `v1.0.0` is reserved for MVP #93 exit criteria.

After the release PR merges to `main` and main CI is green, the owner tags
and releases (tagging unmerged code is not allowed):

```bash
git checkout main && git pull
git tag -a v0.3.0 -m "v0.3.0 — delivery pipeline (Phase 1)"
git push origin v0.3.0
```

Then GitHub → Releases → Draft a new release → choose tag `v0.3.0`, title
`v0.3.0 — delivery pipeline`, body from the CHANGELOG entry for the version.
Draft release notes for v0.3.0 are prepared with the Phase 1 PR; adjust the
date and the owner-pending list to what is actually live at tag time — the
release notes must not claim CodeQL/CD if those steps are still
pending.

## Owner checklist (in order)

Account actions only the owner can do. No secret values belong in this
repository, in issues, or in chat.

1. **Approve and merge the Phase 1 PR** as `innovatebits` (branch
   protection requires an approving review from a write-access account
   other than the PR author), then confirm main CI is green.
2. **Paste the workflow files** via the GitHub web UI (signed in as
   `innovatebits`): repository → Add file / edit each of
   `.github/workflows/codeql.yml` (new), `.github/workflows/deploy.yml`
   (new), `.github/workflows/ci.yml` (replace). Prepared contents and
   click-by-click steps are supplied with the Phase 1 PR report. Commit
   each directly to `main` or via a PR; if via PR, approve as
   `innovatebits`. Confirm the CodeQL check appears on the next PR and in
   Security → Code scanning.
3. **Enable secret scanning**: repository Settings → Code security →
   Secret scanning → Enable, and enable push protection. Also confirm
   Dependabot alerts are enabled (Settings → Code security) knowing the
   `bun.lock` transitive-alert limitation above.
4. **Confirm Workers Builds behaviour** in the Cloudflare dashboard (see
   above) and record the finding in this document. Decide: Workers Builds
   owns production deploys, or the CD workflow does (recommended: CD owns
   it; set Workers Builds to build/preview only so they cannot race).
5. **No staging** (owner decision 2026-12-28): do not create a staging
   Worker/Supabase project or `staging` GitHub environment.
6. **Create GitHub environment** `production` only
   (Settings → Environments), with yourself as required reviewer — this
   is the ADR-023 approval gate. Add environment secrets (names only;
   values from the provider dashboards): `CLOUDFLARE_API_TOKEN` (scoped:
   Workers Scripts edit), `CLOUDFLARE_ACCOUNT_ID`,
   `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF` (production ref),
   `SUPABASE_DB_PASSWORD`; and environment variable `PRODUCTION_URL`
   (`https://qiraathub.app`). Worker runtime secrets/vars
   (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
   `NEXT_PUBLIC_APP_URL`, Turnstile and service-role secrets per
   `.env.example`) stay in Cloudflare on the production Worker.
7. **Paste production-only `deploy.yml`** (prepared paste pack supplied
   by Muse; connector cannot write workflow files) over
   `.github/workflows/deploy.yml` via the web UI as `innovatebits`,
   after step 6 so the first run does not fail on missing secrets.
   **First CD run**: dispatch `deploy.yml` manually; watch verify pass,
   approve production, confirm migrate + deploy + smoke green and
   `https://qiraathub.app` healthy. Then do the rollback rehearsal
   (no-op production version) and record it (G16).
8. **Tag and release v0.3.0** per the procedure above, with release notes
   stating honestly which of CodeQL/CD are live by then.

## Phase 2 platform hardening (v0.4.0): live vs owner-pending

Live in the Phase 2 PR (repo side): proxy session refresh + request IDs,
`server-only` guards and the single-operation service-role wrapper
(ADR-024), app-level rate limits + CSP `form-action` (ADR-025), structured
logs + env-gated Sentry client + `/api/health` + client-error intake
(ADR-026), `_headers` cache classes, service-worker content caching with
release-versioned cache, backup script + tier triggers + incident runbook
(docs/BACKUP_AND_RECOVERY.md §9, docs/TIER_TRIGGERS.md,
docs/INCIDENT_RUNBOOK.md), incremental-cache decision (ADR-027).

Owner-pending (account actions; nothing here is live until done):

1. **Cloudflare rate-limiting rules** (authoritative edge limit, ADR-025).
   Dashboard → qiraathub.app zone → Security → WAF → Rate limiting rules.
   Create, in order, action **Block** (or Managed Challenge for auth) with
   the default mitigation timeout:
   - Auth: expression `(http.request.uri.path eq "/sign-in" and http.request.method eq "POST")`,
     20 requests / 5 minutes per IP. (Server actions POST to the page URL.)
   - Contact/feedback: `(http.request.uri.path in {"/contact" "/feedback"} and http.request.method eq "POST")`,
     10 requests / 10 minutes per IP.
   - Export: `(http.request.uri.path eq "/account/export")`,
     20 requests / 1 hour per IP.
   - Client-error intake: `(http.request.uri.path eq "/api/client-error" and http.request.method eq "POST")`,
     60 requests / 5 minutes per IP.
     Verify live with a burst test from a non-owner IP and record the date
     here; #92 closes only after that verification. Note the free plan's
     rate-limiting rule count/period limits — if they block the set above,
     that is a TIER_TRIGGERS.md decision, not a reason to skip silently.
2. **Sentry** (D3): create the Sentry project (free tier), set Worker
   secret `SENTRY_DSN` (and optionally `SENTRY_ENVIRONMENT`), configure an
   issue alert to the owner, then induce a test error and confirm it is
   seen + alerted. Until then error tracking is logs-only.
3. **Uptime check**: external monitor on `GET /api/health` and `/surah/1`
   (1–5 min interval) alerting the owner.
4. **Backup**: first `bun run backup:hosted` run, choose the schedule
   (BACKUP_AND_RECOVERY.md §9), name operator + passphrase holder.
5. **Restore drill** into a throwaway/local Supabase target (no staging
   by owner decision); fill the evidence table in
   BACKUP_AND_RECOVERY.md §9. The migration-history baseline completed
   2026-12-28.
6. **Budget ceiling D4**: set the monthly ceiling in docs/TIER_TRIGGERS.md
   so triggers can fire without a fresh decision.
