# Contributing to Qiraat Hub

Thank you for helping. Please read the [Code of Conduct](CODE_OF_CONDUCT.md) first. Report security problems privately as described in [SECURITY.md](SECURITY.md), never in a public issue.

## Ways to help

- **Report an error in the Quran text, a translation or an attribution.** Use the `/contact` page on the site (when enabled) or the "Content error" issue template. Always give the surah, ayah and edition, and a source for the correction. Canonical text is never edited by hand; fixes go through the import and validation pipeline.
- **Report a bug or suggest a feature** with the issue templates.
- **Improve code, tests or docs** with a pull request.

For anything large, please open an issue first so we can agree on the approach.

## Setup

Requirements: Bun 1.4.5, Node.js 20.9+, and Docker Desktop for local Supabase. See the [README](README.md) for environment variables.

```bash
bun install
cp .env.example apps/web/.env.local
bun run dev
```

## Before you open a pull request

Run the same checks as CI:

```bash
bun run typecheck
bun run lint
bun run test
bun run test:e2e
bun run build
```

If you changed anything under `supabase/`, also run `bun run db:reset`, `bun run supabase db lint --schema public` and `bun run db:test` (they use the pinned CLI).

## Pull request guidelines

- Keep changes **small, focused and reversible**; one concern per PR. Branch from `main`.
- Link the issue (`Closes #123`). Use a short imperative title, for example `feat: add changelog page`.
- **Include tests** for code changes: unit tests for logic, Playwright for user-visible flows, pgTAP for database changes.
- Follow the existing conventions. Tested modules use relative imports, not the `@/` alias.
- Describe how you verified the change and any risk or rollback.

## Project rules to respect

- **Feature flags** are build-time `NEXT_PUBLIC_*` variables read as static `process.env.X` expressions and declared in `apps/web/src/lib/features/features.ts`. Optional capabilities default **off**; setting a flag does not override resource rights checks or release readiness. Core reading and the legal pages are never flags.
- **Feature readiness:** record every user-facing capability's lifecycle status, parent epic, target milestone, flag/default and evidence in `docs/FEATURE_READINESS.md` (or the linked readiness issue). Do not enable a capability because its implementation issue closed; it must be **Ready for release** and included in the authorizing release milestone.
- **Privacy and security:** protect personal tables with row level security, keep `SECURITY DEFINER` functions at `set search_path = ''`, never commit secrets, and never put secrets in `NEXT_PUBLIC_*`. Do not add trackers or cookies without updating the Privacy and Cookies pages.
- **Content rights:** availability of a dataset or audio file is not a licence. Do not add content without recording its source, attribution and licence status (see `docs/CONTENT_RIGHTS_REGISTER.md`).
- **Product identity:** all user-facing product name, tagline, and canonical domain references must consume `siteConfig` / `siteDomain` from `apps/web/src/lib/site-config.ts` (`site-identity.ts`), never hardcoded literals (enforced by `brand-audit.test.ts`; see `docs/BRAND_IDENTITY_AND_RENAME_RUNBOOK.md`).
- **Copy and claims:** write user-facing text for readers, not developers. Do not add unverified claims about rights, compliance, pricing or features.
- **Decisions:** significant choices are recorded as ADRs in `docs/decisions/README.md`.

## Labels

See [docs/labels.md](docs/labels.md) for what the area and priority labels mean.

## Licence

By contributing you agree that your contribution is licensed under the repository's [MIT licence](LICENSE).
