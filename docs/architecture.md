# Architecture

## Status

This document describes the implementation in the repository. It is the architectural reference for the current web application; proposed or future work is labelled explicitly.

## Product principles

1. **Public Quran access:** reading the Quran is available without an account. Authentication gates personal data and cross-device synchronization, never the Quran itself.
2. **Content integrity:** canonical Arabic and reference metadata are versioned application content, not user-editable records. Never generate, silently repair or substitute Quran text.
3. **Explicit provenance:** every imported resource retains its source, edition, checksum and rights status. Unknown rights are not permission to redistribute.
4. **Private personal data:** account-owned data is protected at both the application boundary and PostgreSQL Row Level Security (RLS).
5. **Offline separation:** public-content caching and private-data synchronization are separate systems with separate cache and ownership rules.
6. **Configurable capabilities:** optional product capabilities and authentication methods are independently controlled by centralized feature flags, and Quran resources carry recorded source, edition and rights-review metadata with visible source credit. Since 2026-12-07 (`eecee34`) that metadata is provenance, not a runtime gate: availability comes from the flags alone, and unresolved rights are tracked under #9 and the release checklist (#74). Hiding a feature in the UI is not an authorization boundary; server actions, routes, data accessors and caching must enforce the relevant gate.

## Technology

| Concern                     | Implementation                        |
| --------------------------- | ------------------------------------- |
| Runtime and package manager | Bun 1.4.5                             |
| Monorepo                    | Bun workspaces and Turborepo          |
| Web application             | Next.js App Router, React, TypeScript |
| Styling                     | Tailwind CSS                          |
| Validation                  | Zod                                   |
| Authentication and database | Supabase Auth and PostgreSQL          |
| Local persistence           | IndexedDB                             |
| PWA                         | Web app manifest and service worker   |
| Hosting                     | Cloudflare Workers                    |
| Next.js adapter             | OpenNext                              |
| Tests                       | Vitest, Playwright and Supabase pgTAP |
| CI/CD                       | GitHub Actions                        |

The Cloudflare adapter is an implementation choice, not a domain dependency. Keep Cloudflare-specific configuration inside the web application and deployment workflow.

## Repository structure

- `apps/web`: Next.js routes, page composition, PWA integration, Supabase client factories, server actions and UI components.
- `packages/quran-data`: versioned Quran corpus, companion translations and transliteration, Surah metadata, study resources, audio references, provenance and import/validation logic. It has no Supabase or Cloudflare dependency.
- `packages/shared`: shared schemas, types and Quran domain contracts (including reader preference validation and the canonical `AyahReference`).
- `packages/database`: generated Supabase database types (`supabase gen types` format, drift-guarded in CI; ADR-028).

The three packages are leaves: none imports another `@qiraathub/*` package, and consumers use declared entrypoints only — both lint-enforced (ADR-028). The former `@qiraathub/quran` and `@qiraathub/ui` stub packages were collapsed in Phase 3B; UI primitives live in `apps/web/src/components/ui`.

- `scripts`: QUL import, validation, derived-index and PWA asset generation.
- `supabase/migrations`: schema, indexes, RPC synchronization functions and RLS policies.
- `supabase/tests`: database security and synchronization tests.
- `docs`: product scope, architecture decisions and operational guidance.

## Public Quran content

### Content pipeline

Shipped editions are exposed as a data-driven catalogue (`@qiraathub/quran-data/catalogue`, ADR-030) guard-pinned to the content under `apps/web/public/`; interface localization has an `en`-only foundation (`lib/site/i18n.ts`), no locale routing yet (#81/#84 stay open). Quran resources are sourced from the Quranic Universal Library (QUL) and other explicitly recorded sources. QUL is treated as a downloadable resource catalogue, not as a runtime API dependency.

The current corpus includes:

- QUL Uthmani Simple Arabic script (Hafs; ayah-by-ayah).
- Surah metadata and names.
- Saheeh International English translation.
- English Tajweed transliteration.
- Abridged Explanation of the Quran tafsir export.
- English word-by-word glosses.
- Surah header SVG assets.
- External per-ayah audio references.

The import scripts preserve source exports, validate resource structure and record SHA-256 checksums. The generated Surah index is derived output and must not be edited as canonical source data. Re-import from reviewed source exports instead.

### Identity and validation

- Surah and ayah identity is numeric and stable; use `surah:ayah` keys for ayah-level joins.
- Word-level resources use stable word positions in addition to Surah and ayah identity.
- Never join related resources by array order.
- Validate the complete corpus and sample rendered content after imports.
- Missing source glosses remain missing; do not reconstruct or infer them.
- Keep Arabic script, translations, transliteration, tafsir and glosses as separate resource types.

### Rights and attribution

Resource rights are tracked independently. Selected resources record their source and edition. Where known, the reader also gives source or provider credit. Licence and redistribution terms are recorded separately and are not an automatic runtime or feature-enablement blocker under the current product policy.

## Application data flow

### Public reader

Public routes provide the Quran index, Surah reading, search and optional companion content. Public Quran content is loaded from `@qiraathub/quran-data`; it does not require a Supabase session.

The reader supports Arabic text, selected translation, transliteration, recitation and optional study content. Optional surfaces are feature-flagged independently. Disabling an optional surface must not disable the underlying Quran text or prevent guest reading.

### Authentication

Supabase Auth is the identity provider. The application supports these methods when enabled:

- OAuth: Google, Microsoft (Supabase provider ID `azure`) and Facebook.
- Email/password: sign-up, password sign-in and password recovery.
- Email OTP: request a one-time email code and verify it.
- Magic link: request a sign-in link delivered by email.

Supabase owns credential storage, password hashing, email delivery and token verification. The application must never store passwords or OTPs. Provider secrets and SMTP configuration belong in Supabase/provider settings, not in browser variables or source control.

The OAuth and email confirmation callback is `/auth/callback`. Redirect URLs must be allowlisted in Supabase Auth. Configure the email template to expose the one-time token for OTP and the confirmation URL for magic-link delivery (or use separate templates if the project configuration supports them). Password recovery uses the recovery callback and a dedicated password-update screen. Configure and test these flows in the Supabase project before enabling them in production.

Account identities are not automatically merged based only on matching email addresses. Users should continue signing in with the same provider/identity unless a deliberate, verified account-linking flow is implemented.

### Personal data

Personal data currently includes:

- Profile language and reader preferences.

### Independent language preferences

Language preferences are independent, versioned values rather than one global preferred-language field. The conceptual dimensions are interface locale, exact Quran translation resource and visibility, exact transliteration resource (including target script/convention) and visibility, and learning/explanation language. Canonical Arabic Quran text remains Arabic. See [ADR-016](decisions/ADR-016-independent-language-preferences.md).

Resolve each preference independently: explicit authenticated Profile value → explicit current-session choice → explicit guest-device value only when Profile is unset → best-effort browser/device locale suggestion → documented product default. Guest values merge only into unset Profile fields. Browser/country changes never overwrite an explicit Profile choice; country is not language preference. Exact translation/transliteration resource IDs are governed by the rights/coverage catalogue, and an unavailable or withdrawn edition is never silently substituted.

Signed-in preferences are account-owned data protected by RLS and included in the #88 export/deletion lifecycle. Guest preferences remain device-local. Sign-out/account switching must not leak preferences. Guest Quran reading remains available if Profile, Supabase, locale detection or local storage is unavailable.

- Bookmarks.
- Notes.
- Reading progress.

Supabase stores synchronized account data. User-owned rows include an owner identifier and RLS policies compare it with `auth.uid()`. Server actions additionally authenticate the current user and validate input before database writes. RPC functions implement the local-first synchronization protocol.

Never expose a Supabase service-role key to browser code. Use only the publishable key in browser/server SSR clients; RLS remains the database authorization boundary.

## Offline and synchronization

The PWA service worker caches the public application shell and selected public reader routes/assets when the offline flag is enabled (it is, under ADR-022). Rights status is recorded and credited, not a runtime caching gate; offline permission for cached resources remains unverified in the rights register. It must never cache authenticated account responses, private study API responses or external audio streams.

IndexedDB stores owner-partitioned personal records with a durable outbox; it does not store public Surah content (the old `publicQuran` store is removed on upgrade, and public content is cached only by the service worker). See [`docs/OFFLINE_AND_SYNC.md`](OFFLINE_AND_SYNC.md) for the verified cache and sync matrices and known gaps. Synchronization is performed only for the currently authenticated owner. Operation identifiers make retries idempotent; timestamps and stable operation IDs provide deterministic conflict ordering. Tombstones represent deletions so that offline deletes can propagate.

Account switching must never expose one user's local records to another. Guest device preferences are local-only unless the user explicitly signs in and requests synchronization. Offline reading works independently of Supabase availability; the rights review of cached resources continues under #9.

## Feature flags

Optional capabilities are controlled centrally by `apps/web/src/lib/features/features.ts`. Under the all-on owner policy (ADR-022), every optional capability is enabled except social OAuth, which needs separate approval. Flags are plain booleans in the `featureConfig` table in that file (not environment variables), so server-rendered and client-rendered surfaces always agree; changing one is a reviewed code change that must update the readiness record in the same commit. Content rights are recorded per resource and credited, not enforced as a runtime gate; unknown rights status is stated honestly and no clearance is claimed. See the [complete flag inventory](feature-flags.md). Product identity (name, tagline, canonical URL) and navigation visibility live in `apps/web/src/lib/site/site-config.ts`; see ADR-005.

Flags cover content capabilities (translation, transliteration, tafsir, word-by-word, search, audio and offline support), reader presentation (Mushaf layout and Surah headers), personal capabilities (bookmarks, notes, reading progress, reader preferences and optional profile preferences), each authentication method/provider, and optional public site pages and services (about, FAQ, contact, sponsor, careers, internships, changelog, announcements and analytics). Enabled is an owner decision, not a readiness verdict: rights, dependency, test and release-approval evidence is tracked in FEATURE_READINESS.md and remains incomplete for every optional capability. Account-data export/deletion safeguards remain available to signed-in users and are not disabled by the profile-preferences flag. Legal pages and core reading are protected capabilities and are never flags.

Feature flags are deployment configuration, not per-user preferences and not a security system. Every disabled capability must be hidden in navigation/UI and rejected or omitted at the corresponding server route/action/data accessor. Public static files should retain the source credit shown by the interface and preserve the source inventory. Database RLS remains mandatory regardless of flags. The core Quran reader and Arabic Quran text are deliberately not switchable off because they are the product's primary access guarantee.

To change flags, edit `featureConfig` in `apps/web/src/lib/features/features.ts`, update the readiness record and flag inventory in the same commit, then rebuild/redeploy the application. Flags are not environment variables; defining repository or Cloudflare variables does not change them. The checked-in CI workflow runs checks only and does not deploy to Cloudflare. Do not expose an unauthenticated public admin endpoint for changing global flags. A future remotely managed feature-flag service would require authenticated administrative authorization, audit history, safe defaults and server-side enforcement.

## Security headers and rate limiting

Security headers, including a Content Security Policy, are built in `apps/web/src/lib/platform/security-headers.ts` and applied to every route by `apps/web/next.config.ts`. The policy allows only the origins the app uses: Supabase (derived from `NEXT_PUBLIC_SUPABASE_URL`), Cloudflare Turnstile, optional Cloudflare Web Analytics and the recitation audio CDN. Pages are statically rendered, so a per-request script nonce is not possible and `script-src` allows `'unsafe-inline'` for Next.js hydration; `'unsafe-eval'` and WebSocket connections are allowed in development only. `form-action` is `'self'` plus the Supabase origin (ADR-025), covering the OAuth action's redirect hop to Supabase Auth.

When adding a third-party script, image, frame or API origin, add it to `security-headers.ts` and its test in the same change. To roll back a broken policy without a code change, set `CSP_MODE=report-only` at build time and redeploy.

Rate limiting (ADR-025): app-level per-isolate limits brake password auth, email-sending auth, contact (in front of Turnstile, honeypot and database caps), export, deletion, and client-error intake. They are an abuse brake, not the authoritative limit: Cloudflare edge rules are specified in DEPLOYMENT.md and remain owner-pending dashboard configuration, verified live before #92 closes. Self-service export and deletion require authentication and remain available as privacy safeguards, independent of optional profile preferences.

## Security and privacy

- Validate untrusted form and API input with Zod or equivalent boundary validation.
- Authenticate server actions before personal-data operations.
- Enforce row ownership with RLS for every user-owned table and RPC.
- Do not trust client-provided owner IDs; derive the owner from the verified Supabase session.
- Do not log passwords, OTPs, access tokens, refresh tokens or private note content.
- Use HTTPS in production and allowlist exact callback origins.
- Keep public caches strictly separate from private responses.
- Keep secrets out of Git and all `NEXT_PUBLIC_*` variables.

## Quality gates

The CI workflow runs dependency installation, type checking, linting, unit tests, Playwright browser tests, production build, Supabase migration linting and pgTAP RLS tests. Since Phase 1 (v0.3.0, ADR-023), the lint/test entry points CI runs also enforce the delivery-pipeline ratchets: Prettier format check (scoped, with a shrinking baseline in `.prettierignore`), ESLint in every workspace package, Vitest coverage floors, a migration-filename date gate and a version-sync gate (root `package.json` is the single version source). Deployment is described in [DEPLOYMENT.md](DEPLOYMENT.md), which distinguishes what is live from owner-pending: CI and CodeQL workflows are live on `main`, the approval-gated CD workflow exists but staging/secrets do not yet (Deploy staging fails on missing secrets, production is skipped), and Supabase Preview stays red until the hosted migration-history baseline. Do not claim CD or staging work until the owner checklist in DEPLOYMENT.md is completed.

Changes to feature flags should include tests for defaults, explicit disablement and server-side enforcement. Authentication changes should include tests for method/provider allowlisting, invalid input, callback handling and guest access to public Quran routes.

## Operational configuration

Required web environment:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_APP_URL`

Observability (ADR-026): structured JSON logs with request IDs (proxy-minted `x-request-id`), env-gated Sentry error tracking (`SENTRY_DSN` Worker secret; unset = logs only), dependency-free `GET /api/health`, and rate-limited client-error intake. Incident procedure: [INCIDENT_RUNBOOK.md](INCIDENT_RUNBOOK.md); free→paid triggers: [TIER_TRIGGERS.md](TIER_TRIGGERS.md). Session refresh runs in `apps/web/src/proxy.ts` for requests carrying an auth cookie (guests skip it; failures fail open). Cache policy by content class lives in `apps/web/public/_headers`; the service worker caches hashed assets cache-first and bulk content JSON stale-while-revalidate under a release-versioned cache name; incremental cache stays static read-only per ADR-027.

Feature flags are code values in `featureConfig`, not environment variables; `.env.example` documents only secrets and per-environment configuration. OAuth client credentials and email delivery settings are configured in Supabase Auth and the respective provider/SMTP consoles. Cloudflare deployment requires a scoped API token and account ID in GitHub Actions secrets.

## Future considerations

- Rights-cleared translations, tafsir, fonts, Mushaf layouts and recitations.
- More advanced search and word-level audio synchronization.
- Administrative remote feature-flag management with auditability.
- Additional web/native clients reusing the content and shared-schema packages.
- Account linking only after a secure identity-verification design.

## Supabase Free Tier architecture and operations

The intended platform boundary is documented in [Supabase Free Tier architecture](architecture/supabase-free-tier.md), governed by [ADR-012](decisions/ADR-012-supabase-free-tier-platform-boundary.md) and GitHub issue [#103](https://github.com/innovatebits/qiraathub-website/issues/103).

Supabase is limited to Auth and minimal private account-owned data unless a separately reviewed decision approves another product. Quran text, translations, public study content, public search indexes and audio binaries remain outside Supabase and are delivered through versioned content packages and approved static/CDN paths. IndexedDB remains the local-first/offline layer; authenticated synchronization sends bounded deltas only.

The current migrations define `profiles`, `bookmarks`, `reading_progress`, `user_notes` and `contact_reports`. The live project plan, region, usage, quotas, provider configuration, backup state and restore readiness are not verified by repository source alone. Supabase Storage, Realtime and Edge Functions are not part of the default design. The Free-tier limitations (including possible inactivity pausing and no automatic daily backups) require explicit owner acceptance before public production launch. Do not assume an uptime SLA or authorize paid upgrades from this document.

## Local development environment

Local development uses Docker Desktop (Windows with WSL2 is supported) as the container runtime and the Supabase CLI to manage the local Supabase services. The existing `supabase/config.toml`, migrations and pgTAP tests are the source of truth. Do not create a parallel Compose stack for Postgres, Auth, REST or Studio.

The Next.js app runs on the host through Bun during normal development. This keeps hot reload straightforward and allows the browser and server-side Supabase clients to use the same host-reachable local API URL. A dedicated web Dockerfile/Compose service is deferred until it provides a demonstrated CI-parity or onboarding benefit.

Root scripts expose the local lifecycle: `supabase:start`, `supabase:stop`, `supabase:status`, `db:reset` (explicitly local) and `db:test`. The CLI version is currently pinned in these scripts while the repository lockfile is prepared for a project-scoped CLI dependency. Follow [Docker and Supabase local development](development/docker-local-development.md) and issue [#104](https://github.com/innovatebits/qiraathub-website/issues/104).

Never link a local workflow to a hosted project by default. Do not use remote database commands from local scripts. Local environment values belong in `apps/web/.env.local`, populated from the local CLI status output; hosted credentials and service-role keys must never be copied there or committed. The public Quran reader and versioned Quran content must continue to work without local Supabase running.

## Current-main alignment notes (updated 2026-12-19, Phase 0)

- The current web package declares OpenNext for Cloudflare Workers and exposes build/preview/deploy scripts. ADR-003 remains Proposed pending a documented compatibility review and explicit acceptance; do not treat package presence as proof that the adapter decision is fully validated in production.
- The central feature registry is implemented in `apps/web/src/lib/features/features.ts`; under ADR-022 every optional flag is enabled except social OAuth, and rights status is recorded as provenance with credit rather than enforced at runtime. See `docs/feature-flags.md`, the [capability inventory](CAPABILITY_MATRIX.md) and #112. Feature flags are availability controls, not authorization.
- The current root layout mounts `ReaderPreferencesProvider` globally. It synchronizes with Supabase only when the reader-preferences flag is enabled and Supabase is configured; guest reading is not gated on the result. Account-switch isolation remains tracked under #17/#88/#103.
- The homepage has four section flags (`homeLearningPaths`, `homeResourceDiscovery`, `homePersonalization`, `homeTrustContent`), all enabled; the learning-paths section stays hidden while no approved destination exists. #110 owns the redesign.
- Current App Router error files include error.tsx, global-error.tsx and not-found.tsx. #109 owns a current-state audit and any required recovery UX; existing files should be preserved and regression-tested rather than duplicated.
- Cloudflare Web Analytics is the current cookieless analytics integration, gated by a build-time flag and token; #106 is a separate GA4 evaluation and does not mean GA4 is configured.

These are source observations only. Production deployment settings, live Cloudflare/Supabase dashboards, rights clearance, and end-to-end browser behavior require separate evidence under #73/#74/#94.

## Authentication method decision

The selected account-enabled launch methods are recorded in [ADR-014](decisions/ADR-014-account-enabled-launch-authentication-methods.md): email/password, email OTP and magic link. Social OAuth providers are not selected by default. All methods remain optional and independently gated; public Quran reading must not depend on auth or email delivery. See #10/#93/#94/#102/#112.

## Local Supabase CLI version consistency

The Supabase CLI is pinned to exactly `3.4.0` as a root devDependency (`bun.lock` committed, frozen install enforced in CI). The root `supabase:*` and `db:*` scripts run that locked binary, and CI installs the same version through `supabase/setup-cli@v3`. Upgrade it deliberately in one change: package.json, `bun.lock` and both CI `version:` entries together (#104).
