# Docker and Supabase local development

## Purpose and architecture

QiraatHub uses Docker as the container runtime for the **Supabase CLI-managed local stack**. The Next.js application runs on the host with Bun during normal development.

```text
Windows / macOS / Linux developer machine
  Docker Desktop (Windows: WSL2 backend recommended)
    Supabase CLI-managed containers
      PostgreSQL + Auth + API + Studio + local email capture
  Bun on host
    Next.js app (apps/web)
      browser + server use the host-reachable local Supabase API
```

Do not create a second Docker Compose definition for Supabase Postgres, Auth, REST, Studio or other services. Supabase CLI already owns their images, networking, configuration and lifecycle. A custom Dockerfile/Compose service for Next.js is intentionally deferred; host-run Bun provides faster hot reload and avoids introducing container-to-host URL differences before they are needed.

### Running beside another local project

This project does **not** use the CLI default ports, so another local Supabase project can run at the same time:

| Service | This project | CLI default (other projects) |
|---|---|---|
| API (Kong gateway) | `54421` | `54321` |
| PostgreSQL | `54422` | `54322` |
| Shadow database | `54420` | `54320` |
| Studio | `54423` | `54323` |
| Mailpit web UI | `54424` | `54324` |
| Mailpit SMTP | `54425` | `54325` |
| Analytics | `54427` / `54428` | `54327` / `54328` |
| Connection pooler | `54429` | `54329` |

The web app dev server uses port **`3300`** instead of `3000`. The ports live in `supabase/config.toml` (`project_id = "qiraathub"` keeps container names and volumes separate) and in the `dev` script of `apps/web/package.json`. The local auth `site_url` and redirect URLs in the same config point at port `3300`; change them together with the dev port, or sign-in redirects break. Auth email links that already exist in the local inbox keep the old port.

If a port is taken, change the whole block in `supabase/config.toml`, run `bun run supabase:stop` and `bun run supabase:start`, then update `NEXT_PUBLIC_SUPABASE_URL` in `apps/web/.env.local` and restart the dev server. Local data survives a port change because containers and volumes are named by `project_id`, not by port.

Local Supabase is disposable development infrastructure. It is not a backup of the hosted Supabase Free project and must never be treated as production data.

## Prerequisites

- Git.
- Bun **1.4.5**, matching the root `package.json` `packageManager` field.
- Node.js **20.9 or newer**, matching the repository engine requirement and CLI runtime requirement.
- Docker Desktop running (Windows, macOS or Linux), or another supported Docker API-compatible container runtime.
- Enough free memory and disk for the full local Supabase stack and its downloaded images.

### Windows setup

1. Install Docker Desktop for Windows.
2. Enable the WSL2 backend and install/update WSL2 if Docker Desktop requests it.
3. Start Docker Desktop and wait until its engine reports that it is running.
4. Open PowerShell or a WSL terminal.
5. Clone the repository and run Bun commands from the repository root.

For better filesystem performance with WSL2, consider keeping the checkout inside the WSL Linux filesystem (for example, under `~/src`) and editing it through a WSL-aware editor. A Windows checkout can still be used; if file watching or bind-mount performance is poor, try the WSL filesystem.

Docker is required to run local Supabase. Docker is **not** required merely to run the Next.js app when its environment is configured to use another reachable Supabase endpoint or when account features are not being exercised.

## Install and start

From the repository root:

```bash
bun install
bun run supabase:version
bun run supabase:start
bun run supabase:status
```

The repository pins Supabase CLI **3.4.0** as a root devDependency (exact version, `bun.lock` committed); the root scripts run that locked binary and CI installs the same version. Do not replace it with an unversioned `bunx supabase` invocation. Review the CLI changelog and update the version deliberately: change package.json, regenerate and commit `bun.lock`, and update both `version:` entries in `.github/workflows/ci.yml` in the same change.

The first start downloads the local Supabase Docker images. It can take several minutes and requires network access to the image registries. The existing `supabase/config.toml` is already committed; **do not run `supabase init`** and do not overwrite it.

Useful root scripts:

| Command | Purpose |
|---|---|
| `bun run supabase:start` | Start the local Supabase stack |
| `bun run supabase:stop` | Stop local Supabase containers |
| `bun run supabase:status` | Print service URLs and local keys |
| `bun run supabase:version` | Print the pinned CLI version |
| `bun run db:reset` | Recreate local database from migrations and seed |
| `bun run db:test` | Run Supabase pgTAP database tests |

Supabase CLI v3 runs database commands against the local stack by default. Remote operations require explicit remote targeting. Do not add `--remote`, project references or hosted database URLs to these local scripts. Never run `supabase link` as part of routine onboarding.

## Configure the web app

Copy the root environment template into the Next.js application directory.

macOS / Linux / WSL:

```bash
cp .env.example apps/web/.env.local
```

Windows PowerShell:

```powershell
Copy-Item .env.example apps/web/.env.local
```

Then **update `apps/web/.env.local` by hand**. This file is not tracked by Git, so a clone, a pull or a branch switch never changes it: you must edit it yourself, and it is easy to miss.

1. Run `bun run supabase:status` and read the **local API URL** and **local publishable key** from its output.
2. Open `apps/web/.env.local` and set all three values below.
3. Restart the dev server. Next.js reads these values only at start, so an edit has no effect until then.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local-publishable-key-from-status>
NEXT_PUBLIC_APP_URL=http://localhost:3300
```

Both URLs must match this project's ports:

| Variable | Correct value | Wrong value to watch for |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `http://127.0.0.1:54421` (API port) | `http://127.0.0.1:54321` (CLI default) |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3300` (dev port) | `http://localhost:3000` |

The root `.env.example` template sets `NEXT_PUBLIC_APP_URL=http://localhost:3300`, so a fresh copy already has the correct app URL. Check it anyway, because the file is untracked and may be old: if the app URL points at `3000`, sign-in callbacks and redirects go to the wrong port. If the API URL points at `54321`, the app talks to another project's local stack or to nothing at all.

Use the exact key printed by the local CLI; ports and key formats can change with local configuration. The URLs above reflect the current `supabase/config.toml` API port and the port in the `dev` script of `apps/web/package.json`.

Important:
- The local publishable key is for local development only.
- Never put a secret/service-role key in a `NEXT_PUBLIC_*` variable.
- Never copy the hosted project's URL, publishable key, secret key, service-role key or user data into local development files.
- `apps/web/.env.local` is ignored by Git. Keep it that way.
- The app's Next.js package is `apps/web`; keep the env file there, not only at repository root.

## Rebuild the local database

Run:

```bash
bun run db:reset
```

This resets the **local** database and reapplies the committed migrations and configured seed file, if present. It destroys local database contents. It is appropriate for disposable development data; do not use it as a way to repair or reset a hosted project.

Migrations in `supabase/migrations/` are the schema source of truth. If you prototype a schema change in Studio, create and commit a migration before treating the change as part of the project. Do not rely on undocumented manual Studio edits.

Seed data, if added, must be synthetic and non-personal. Never seed local environments from real user records or production exports.

## Run database and application tests

Start local Supabase first, then:

```bash
bun run db:test
bun run typecheck
bun run lint
bun run test
```

The database test command runs the pgTAP suites under `supabase/tests/`, including the current RLS/owner-isolation, contact-report and account-deletion tests. Do not mark database verification complete until the command has actually run successfully and its output has been reviewed.

For browser tests:

```bash
bun run test:e2e
```

Playwright browser installation may be required on a new machine; follow the browser-install output and repository test configuration. Do not assume a successful unit test run proves the browser suite passed.

## Authentication and local email

The local Supabase stack includes a development email capture service. Use the Mailpit URL (`MAILPIT_URL`) printed by `bun run supabase:status` to inspect test messages. CLI v3 no longer prints `INBUCKET_URL`. The local inbox UI is `http://127.0.0.1:54424` with this project's port block; the status output is authoritative.

Use this inbox to test:
- Email/password registration and confirmation.
- Email OTP.
- Magic-link sign-in.
- Password recovery.
- Confirmation and callback URL handling.

Auth email templates are generated from one shared layout: run `bun run build:auth-emails` after editing `scripts/build-auth-emails.ts`, and restart the stack when `supabase/config.toml` template entries change.

Local email capture is not Resend and does not verify hosted SMTP deliverability. Do not configure real user-facing SMTP credentials for routine local development. OAuth provider credentials are also a separate hosted-provider configuration task; local tests should use mocks or explicitly designated development OAuth credentials.

## Seed data (local only)

`bun run db:reset` also applies `supabase/seed.sql`, which creates two synthetic, email-confirmed users for manual testing. The passwords are published in the file and are valid only on the local stack. Never run the seed against a hosted project.

| User | Email | Password | Data |
|---|---|---|---|
| A | `seed-a@example.test` | `LocalSeed-A-2026!` | 3 bookmarks, 1 note, reading progress |
| B | `seed-b@example.test` | `LocalSeed-B-2026!` | 1 bookmark only |

Sign in as A and then B on the same browser to check that B never sees A's data. The seed uses fixed IDs that do not collide with the IDs in `supabase/tests/`. Re-run `bun run db:reset` to restore the seed state.

## Account flow end-to-end tests

`apps/web/e2e-account/` signs in as the seed users and exercises account export and deletion against the local stack. It refuses any non-loopback Supabase URL, creates and removes its own throwaway users, and never deletes the seed users. With the stack running and seeded (`bun run db:reset`), export the local keys from `bun run supabase:status` and run:

```powershell
$env:SUPABASE_E2E_PUBLISHABLE_KEY = '<local publishable key>'
$env:SUPABASE_E2E_SECRET_KEY = '<local secret key>'
bun run test:e2e:account
```

These are the stack's local demo keys only; never use hosted keys. CI runs the suite in the `account-e2e` job.

## Guest-reader independence

The Quran reader and versioned Quran content must continue to work without a Supabase session. A useful smoke test is:

1. Start the web app with a valid local environment.
2. Open the public Quran reader as a signed-out visitor.
3. Stop local Supabase with `bun run supabase:stop`.
4. Verify that public Quran routes and already available bundled/cached content remain usable; account-backed operations may report that synchronization/authentication is unavailable.
5. Restart Supabase when testing sign-in or account data again.

Do not add Supabase calls to canonical Quran content loading or public reader rendering. Docker/Supabase being unavailable must not block guest access to Quran text.

> Checks that local Docker cannot cover (real email delivery, the hosted redirect allowlist) are listed in the [hosted verification runbook](hosted-supabase-verification.md). Never point local scripts at a remote project.

## Safe local/remote boundary

- Local scripts do not link to, deploy to, reset or push migrations to a hosted project.
- CLI v3 is local-by-default; remote operations must be explicitly requested. Treat any command containing `--remote`, a hosted project reference or a hosted database URL as a separate, deliberate operation.
- Never put a production project reference in local onboarding commands.
- Never commit `.env.local`, tokens, OAuth secrets, SMTP credentials, Turnstile secrets or service-role keys.
- Never expose the local Supabase ports to the public internet. Keep local services bound to the developer machine/trusted development environment.
- Local database data is not a backup or substitute for the independent encrypted backup/restore process required by ADR-012 and #103/#75.
- Do not install paid services or change hosted project configuration as part of local Docker setup.

## Stop and cleanup

Stop services without deleting local data:

```bash
bun run supabase:stop
```

A normal stop preserves the local database volume for the next session. Avoid routine `docker volume prune`, `docker system prune --volumes` or manual deletion of Supabase volumes; these can destroy local database state. If the local database must be recreated intentionally, use the documented `bun run db:reset` command.

## Troubleshooting

| Symptom | Checks |
|---|---|
| Docker daemon unavailable | Start Docker Desktop; confirm its engine is running; restart WSL2 integration if needed. |
| Port already in use | Check local listeners and compare with `supabase status`; change ports only through reviewed `supabase/config.toml` edits. |
| First start appears slow | Image downloads are expected on first start; check Docker image-pull progress and network connectivity. |
| Supabase services unhealthy | Inspect Docker Desktop container logs and CLI output; retry status after services settle. |
| Web app cannot reach Supabase | Confirm local API URL/key in `apps/web/.env.local`, restart Next.js after env edits, and use a host-reachable address. |
| Auth email not visible | Check the email capture URL printed by `supabase status`; verify the local auth email settings in `supabase/config.toml`. |
| Migration fails | Inspect the first SQL error, confirm migration ordering and reset only the local database; fix the migration and rerun tests. |
| WSL file watching is slow | Move the checkout into the WSL Linux filesystem and reopen it from WSL. |

## Version updates

The CLI version is pinned in root package scripts. Before upgrading it:

1. Review the official Supabase CLI release notes and breaking-change guide.
2. Check compatibility with the committed Postgres major version and `supabase/config.toml`.
3. Change the pinned version deliberately.
4. Add the CLI as an exact root devDependency and regenerate `bun.lock` with the repository's Bun version (tracked in #104).
5. Run `supabase status`, local database reset, pgTAP tests and application tests.
6. Update this guide and record any material architectural change in an ADR.

References:
- [Supabase local development](https://supabase.com/docs/guides/local-development)
- [Supabase CLI getting started](https://supabase.com/docs/guides/local-development/cli/getting-started)
- [Supabase CLI v3 migration guide](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3)
- [Docker Desktop](https://docs.docker.com/desktop/)
- [WSL 2](https://learn.microsoft.com/windows/wsl/)


## CLI version consistency note (2026-12-05)

Local scripts and CI both use Supabase CLI `3.4.0` (root devDependency; `supabase/setup-cli@v3` with `version: 3.4.0` in CI). Check the local version with `bun run supabase:version`. When upgrading, change the three places together (package.json with a regenerated `bun.lock`, and both CI entries). Do not hand-edit bun.lock.

## CLI v3 breaking-change review (2026-12-08)

Reviewed against the [Supabase CLI v3 migration guide](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3) (summarised from that page; the CLI source and release notes were not read) and checked against this repository at CLI 3.4.0. The review is about this repository's own scripts, CI and config, not about the guide.

| v3 change | This repository |
|---|---|
| Database commands default to the local stack; hosted targets need `--remote` | Only `start`, `stop`, `status`, `db reset`, `test db` and `db lint` are used, all local. No `--remote`, `--linked`, `--project-ref`, `--db-url` or `supabase link` appears in scripts, CI or config. |
| Hosted-mutating commands ask first and fail without `--yes` in CI | Nothing here mutates a hosted project (`db push`, `functions deploy`, `secrets`, `config push` are not used), so no `--yes` is needed or set. |
| Config precedence: flag, shell `SUPABASE_*`, project env files, then config | There are no `supabase/.env*` or root `.env*` files; CI sets only `SUPABASE_E2E_*` variables for the tests. |
| Local container names come from `project_id` | `project_id = "qiraathub"` is set in `supabase/config.toml`. |
| pg-delta is the default for `db diff` and `db pull` | Neither command is used by any script or CI job. If `db diff` is adopted, re-read the guide first. |
| Removed commands, flags, config keys (`[inbucket]`, `auth.external.linkedin`/`slack`, per-function `import_map.json`, `supabase-go`, and others) | None are present: no `[inbucket]` section, no external providers, no `supabase/functions`, no `supabase-go`. |
| `INBUCKET_URL` replaced by `MAILPIT_URL` in `status` output | Nothing reads `INBUCKET_URL`. CI reads `ANON_KEY` and `SERVICE_ROLE_KEY` from `supabase status -o env`, which still print on 3.4.0. The email section above now says Mailpit. |
| `[auth.email] enable_signup` is deprecated in favour of `enabled` (removed in v4) | **Replaced** (2026-12-12, #161): `supabase/config.toml` now sets `[auth.email] enabled = true`, so the CLI no longer prints the deprecation warning. `enabled` controls both email sign-up and sign-in, and both stay on, which matches the former `enable_signup = true` in this local config. The project has no "no new sign-ups" mode: if one is ever wanted, use `[auth] enable_signup = false` instead of `[auth.email] enabled = false`, because the latter also stops existing users from signing in by email. Hosted settings are separate and tracked in #10. |
| `[auth.sms] enable_confirmations` applied as written | No `[auth.sms]` section. |

Verified by running, on 3.4.0: `db reset`, `db lint --schema public`, `test db`, start and stop, and CI (`rls`, `account-e2e`, `checks`). This review does not cover `db diff`, `db pull`, `db push` or hosted commands, which the project does not use.
