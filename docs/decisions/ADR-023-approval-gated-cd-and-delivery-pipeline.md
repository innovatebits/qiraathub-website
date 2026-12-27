# ADR-023: Approval-gated production-only CD, migrations from CI

- Status: Accepted (2026-12-19, Phase 1; **amended 2026-12-28: no
  staging, production-only CD** — owner decision; mechanism live only
  after the owner steps in `docs/DEPLOYMENT.md` are completed)
- Deciders: Product owner (D2 superseded 2026-12-28: no staging)

## Context

Before Phase 1, deployment to Cloudflare Workers was manual
(`bun run cf:deploy`), CI green was a convention rather than an enforced
deployment gate, there was no staging environment, hosted migrations were
applied outside CI (Worker/schema drift was possible), and rollback was
documented as proposed but never rehearsed. A Cloudflare Workers Builds
Git integration is connected (it reports as a PR check), but what it
deploys is account configuration not verifiable from the repository, and
the automation integration cannot write `.github/workflows/*` on this
repository (403), so workflow files land via the owner's web-UI paste.

## Decision

1. **No staging (amended 2026-12-28).** The owner decided against a
   staging Worker/Supabase project. Every merge to `main` runs the CI
   checks + RLS gates on the exact commit, then waits for production
   approval; there is no pre-production environment to preview on.
2. **Manual approval before production.** Production deploy requires
   approval in the GitHub `production` environment until the pipeline has
   two clean weeks, at which point auto-deploy on merge is revisited.
   Exactly one system owns production deploys: the CD workflow once it is
   live; Workers Builds is then build/preview only, so the two cannot race.
3. **Migrations deploy from CI** (`supabase db push --dry-run`, then
   `supabase db push` to production in the approved job), under the
   expand/contract rule: a release
   may only add schema the previous Worker version tolerates; destructive
   changes ship in a later release. Migration filename dates must not run
   ahead of the authoring date (CI gate).
4. **Gates live in scripts, not only in workflow YAML.** Format, lint
   (every package), coverage floors, migration dates and version sync are
   enforced through the `bun run lint` / `bun run test` entry points the
   existing CI workflow already runs, so they protect `main` even while
   workflow-file changes wait on an owner paste. CodeQL is the exception:
   it needs its own workflow file and is not a gate until that file is on
   `main`.
5. **One version source.** The root `package.json` version is the release
   version; private workspace packages carry no version. Releases are
   tagged only after merge and green main CI, with CHANGELOG-driven notes
   that state honestly what is live.

## Consequences

- **Accepted risk:** no pre-production environment, so the first run of
  a migration/Worker combination is production. Mitigations: full CI +
  account-e2e + RLS gates on the exact commit, manual production
  approval, expand/contract migrations, `db push --dry-run` in the job,
  pre-push export, post-deploy smoke checks, and Worker-version
  rollback (rehearsal G16 still required, on production with a no-op).
- Restore drills have no staging target; they need a throwaway/local
  Supabase target instead (see DEPLOYMENT.md).
- The approval gate adds owner latency to production deploys for at least
  two weeks; that is the accepted cost of trusting a new pipeline.
- Dependabot covers Bun version updates and GitHub Actions; transitive
  vulnerability alerts remain a known gap (`bun.lock` is not read by
  GitHub's dependency graph), compensated by `bun audit`.
- Nothing here changes feature enablement (ADR-022) or content-rights
  status; enabled is still not Ready, and #74/#93/#94 gates remain.
