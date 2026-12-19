# Changelog

All notable changes to QiraatHub are recorded here, following
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The root
`package.json` version is the single source of truth for the release version
(workspace packages are private and carry no version of their own); a CI gate
(`bun run check:version`) fails on drift. Release and tagging steps are in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## [0.3.0] - Unreleased

Phase 1 of the architecture plan: delivery pipeline. No user-facing behaviour
change and no feature-flag changes (ADR-022 all-on policy unchanged).

### Added

- CI ratchets enforced through the existing CI workflow's script entry
  points: Prettier `format:check` (scoped to source/config/docs with a
  documented baseline of pre-existing unformatted files in
  `.prettierignore`), ESLint for every workspace package (previously only
  `apps/web` linted), Vitest coverage with enforced floors, a
  migration-filename date gate, and a version-sync gate.
- Dependabot configuration for Bun workspaces and GitHub Actions
  (`.github/dependabot.yml`).
- `docs/DEPLOYMENT.md`: pipeline description distinguishing what is live
  from owner-pending steps, the owner checklist for staging/secrets/workflow
  files, the rollback runbook, and the release/tag procedure.
- ADR-023: approval-gated CD (staging first, manual approval before
  production until two clean weeks).

### Changed

- Root `package.json` is the single source of truth for the version;
  workspace `package.json` files no longer carry duplicate versions.
- `bun run format` now formats the scoped source/config/docs set instead of
  the whole tree (imported Quran content data must never be reformatted).

### Security

- Dependency vulnerability fixes (`bun audit`: 17 findings — 3 critical,
  4 high, 9 moderate, 1 low — down to zero known advisories): zod 3 → 4.6.7
  (production), vitest/@vitest/coverage-v8 3 → 4.1.12 (drops vulnerable
  tinypool), @opennextjs/cloudflare 1.20.18 → 1.21.2 (glob 14; upstream
  fixed the cookie-import issue, so the local @opennextjs/aws patch is no
  longer applied), typescript-eslint 8.74 → 8.76, and scoped overrides for
  cross-spawn, minimatch 11, terser, and ws. Web coverage floor
  re-baselined for Vitest 4's stricter AST-aware coverage counting (same
  653 tests; see apps/web/vitest.config.ts).

### Owner-pending (not live until the owner completes docs/DEPLOYMENT.md)

- CodeQL and CD workflow files (`.github/workflows/codeql.yml`,
  `.github/workflows/deploy.yml`) and the updated `ci.yml`: the automation
  integration cannot write workflow files on this repository (403), so they
  are pasted via the GitHub web UI.
- Staging Cloudflare Worker + staging Supabase project (free tier, decision
  D2), GitHub environment secrets, and secret-scanning enablement.

## [0.2.0] - 2026-12-19

Phase 0 of the architecture plan: truth and gates (PR #242).

### Added

- ADR-022 formalizing the all-on enablement policy: every optional
  capability is enabled in code except social OAuth; enabled is not "Ready
  for release"; content rights are recorded and credited with unknown status
  stated honestly, no clearance claimed, and rights are not a runtime gate.
- Feature-config snapshot guard test pinning all 43 flag values, so a flag
  flip must update the readiness record in the same commit.

### Changed

- Documentation reconciled with reality across README, architecture,
  feature-flags, feature-readiness and `.env.example` (32 contradictions);
  no flag values changed.

## [0.1.0] - 2026-12-16

Baseline before the phased architecture plan: guest-first Quran reader and
learning platform (Next.js 16 / React 19 / TypeScript / Tailwind 4 on
Cloudflare Workers via OpenNext; Supabase Auth/Postgres with RLS for
user-owned data only; versioned QUL-imported Quran content; offline
IndexedDB/service-worker layer), CI with typecheck/lint/unit/Playwright/RLS
jobs, and 21 ADRs. Content rights per resource remain recorded as
unknown/not cleared where applicable; the MIT licence covers code only.
