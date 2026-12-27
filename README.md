# Qiraat Hub

**Read and learn the Quran.**

QiraatHub is a learning-first Quran reading and learning platform. It aims to help learners progress from Arabic-script foundations toward reading the Quran with confidence and understanding, while keeping the Quran reader directly accessible to everyone. It is a Next.js web app with an optional offline capability. By owner decision (ADR-022) every optional capability is enabled in code except social OAuth; enabled is not the same as release-ready, and content rights are recorded and credited rather than runtime-gated. Quran content is versioned independently from accounts; Supabase stores authentication and user-owned data; Cloudflare Workers hosts the web application.

## Project status

The current default branch includes a public Quran reader, QUL-based content/import pipeline, search and recitation components, study-resource packages, PWA/offline code, Supabase authentication flows and personal-data synchronization code. This is a source-presence summary, not a claim that every capability is fully tested, rights-cleared, provider-configured or enabled in production. The evidence-backed implementation inventory is [docs/CAPABILITY_MATRIX.md](docs/CAPABILITY_MATRIX.md), tracked by [#73](https://github.com/innovatebits/qiraathub-website/issues/73); production readiness and enablement are governed by [#74](https://github.com/innovatebits/qiraathub-website/issues/74) and [#94](https://github.com/innovatebits/qiraathub-website/issues/94).

Around the reader there is a public site shell (header, footer, legal pages, SEO), an optional contact and report-an-error form, About, FAQ, Sponsor, Careers and Internships pages behind flags, cookieless analytics behind a flag, security headers with a content security policy, and self-serve account export and deletion.

> **Content rights:** Rights are tracked per resource. Some selected QUL datasets and the external audio source currently have an unknown rights status. Availability from a catalogue or CDN is not a redistribution licence. Complete a rights review before production distribution.

## Stack

- Bun workspaces and Turborepo
- Next.js App Router, React, TypeScript and Tailwind CSS
- Supabase Auth and PostgreSQL with RLS
- IndexedDB and service worker for offline support
- Cloudflare Workers with OpenNext
- Vitest, Playwright and Supabase pgTAP

## Local development

Requirements: Bun 1.4.5, Node.js 20.9+, and Docker Desktop (or a compatible Docker API container runtime) for the local Supabase stack. Docker is not required to run the Next.js app itself.

Install dependencies and start the local Supabase services:

```bash
bun install
bun run supabase:start
bun run supabase:status
```

Copy the root example environment file into the Next.js app directory:

```bash
cp .env.example apps/web/.env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example apps/web/.env.local
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `apps/web/.env.local` using the local API URL and publishable key printed by `bun run supabase:status`. Do not copy a hosted project's credentials into this file. Keep local secrets out of Git.

Rebuild the local database from committed migrations and run the app:

```bash
bun run db:reset
bun run dev
```

The app is available at `http://localhost:3300`; local Supabase Studio is normally at `http://127.0.0.1:54423`. Treat `supabase status` output as authoritative if ports differ. This project uses its own local port block (5442x, API `54421`) and dev port `3300`, so it can run beside another local Supabase project that uses the default `5432x` ports.

Stop the local Supabase stack when finished:

```bash
bun run supabase:stop
```

The Supabase CLI manages its own Docker containers. Do not add a second Compose-managed copy of Postgres/Auth/Studio. The web app runs on the host with Bun for fast hot reload. The local CLI npm wrapper is temporarily pinned in the root scripts; CI currently installs a separately versioned CLI through its setup action. Verify local/CI binary parity and move to a reproducible root devDependency/lockfile as tracked in [#104](https://github.com/innovatebits/qiraathub-website/issues/104).

Hosted (Layer 2) verification of auth and personal-data isolation for [#10](https://github.com/innovatebits/qiraathub-website/issues/10) follows the [hosted Supabase verification runbook](docs/development/hosted-supabase-verification.md). A partial hosted run was done on 2026-12-07 (sign-in, own data, export, guest access, cross-user reads, deletion); email-confirmation paths, hosted write-side cross-user checks and offline/switching are still open. The results are recorded in the runbook.

See [Docker and Supabase local development](docs/development/docker-local-development.md) for Windows/WSL2 setup, local email testing, database tests, troubleshooting and production-isolation safeguards.

## Quality checks

```bash
bun run typecheck
bun run lint
bun run test
bun run test:e2e
bun run build
bun run validate:quran-data
```

Run database tests locally with:

```bash
bun run supabase:start
bun run db:reset
bun run db:test
```

## Public pages and flags

Legal pages (`/privacy`, `/terms`, `/cookies`, `/disclaimer`) are always available. The other public pages are code-level flags (`featureConfig` in `apps/web/src/lib/features/features.ts`), all currently enabled under the all-on owner policy (ADR-022): `pageAbout`, `pageFaq`, `pageHelp`, `pageContact`, `pageSponsor`, `pageCareers`, `pageInternships` and `pageChangelog`. A disabled page returns 404 and disappears from navigation and the sitemap. The central registry is `apps/web/src/lib/features/features.ts`; product identity and navigation are centralized in `apps/web/src/lib/site-identity.ts` and `apps/web/src/lib/site-config.ts` (see [Brand identity & rename runbook](docs/BRAND_IDENTITY_AND_RENAME_RUNBOOK.md)); legal identity and derived contact addresses are in `apps/web/src/lib/legal-config.ts`.

The contact form needs `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public build variable) and `TURNSTILE_SECRET_KEY` (a server-only Cloudflare Worker secret, never committed). Without the secret the form fails closed. Cloudflare Web Analytics runs only when its flag is on and a token is set.

## Authentication

The codebase contains configurable flows for email/password (including password recovery), email OTP, magic links and Google/Microsoft/Facebook OAuth. Email/password, password recovery, email OTP and magic link are enabled in code (ADR-022); Google/Microsoft/Facebook OAuth stays off pending separate approval. Enabled in code does not mean that providers, SMTP delivery, templates, redirect allowlists or production credentials are configured or release-ready. The account-enabled launch methods are email/password, email OTP and magic link. Each method's release evidence is tracked by [#10](https://github.com/innovatebits/qiraathub-website/issues/10), [#93](https://github.com/innovatebits/qiraathub-website/issues/93) and [#94](https://github.com/innovatebits/qiraathub-website/issues/94). Configure providers and email delivery in Supabase only after owner approval; see [Supabase Auth documentation](https://supabase.com/docs/guides/auth).

## Feature configuration

Optional capabilities are controlled by code-level flags in `featureConfig` (`apps/web/src/lib/features/features.ts`), not environment variables. Under the all-on owner policy (ADR-022) every optional capability is enabled except social OAuth; enabled is an owner decision, not a readiness verdict — evidence is tracked in [FEATURE_READINESS.md](docs/FEATURE_READINESS.md). See [the complete feature inventory](docs/feature-flags.md) for dependencies and availability checks. Changing a flag is a reviewed code change, must update the readiness record in the same commit, and ships with the next build/deploy. Environment variables are for secrets and per-environment configuration only (see [`.env.example`](.env.example)). Content rights are recorded per resource and credited, not runtime-gated: unknown rights status is stated honestly and no clearance is claimed. The core guest Quran reader and Arabic text are protected capabilities and always available.

For example, `bookmarks: true` exposes bookmarks subject to sign-in and RLS, while flipping `authMicrosoft` to `true` would still not be approval to enable that provider — social OAuth needs separate approval and provider configuration. Remaining `NEXT_PUBLIC_*` values (Supabase URL/key, app URL, analytics token) must be present when `bun run cf:build` runs; Cloudflare runtime variables cannot change values already inlined at build time. Flags control product availability, not authorization. Supabase RLS continues to protect user data.

## Account data

Signed-in users can download their data and permanently delete their account from the Account page. Deletion runs through a `SECURITY DEFINER` database function that removes only the caller, so no service-role key is used. See `supabase/migrations/` and `supabase/tests/`.

## Contributing, security and support

- [Contributing guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md)
- Report vulnerabilities privately: see [SECURITY.md](SECURITY.md)
- [Label guide](docs/labels.md)
- Questions: `hello@qiraathub.app`. Technical support: `support@qiraathub.app`. Privacy requests: `privacy@qiraathub.app`.

## Content maintenance

QUL resources are imported as versioned source data; QUL is not a runtime API dependency. Use the repository import scripts and validation command rather than editing generated indexes or canonical Quran text manually. Review each resource's attribution and licence independently before distribution.

The first release target is **MVP**; its scope, ticket set and exit criteria are recorded in [docs/MVP_SCOPE.md](docs/MVP_SCOPE.md) and tracked by [#93](https://github.com/innovatebits/qiraathub-website/issues/93). The project roadmap defines phase sequencing and gates; the GitHub `MVP` milestone contains the approved scope set. QiraatHub is not a developer-tools product. See [Product scope](docs/product-scope.md), [Complete product roadmap](docs/PRODUCT_ROADMAP.md), [Architecture](docs/architecture.md) and [Architecture decisions](docs/decisions/README.md) for product direction, delivery phases, implementation details and design constraints.

## Licence

The source code is released under the [MIT licence](LICENSE). Quran content, translations, tafsir and audio are **not** covered by it; each resource has its own source and rights status, tracked in [docs/CONTENT_RIGHTS_REGISTER.md](docs/CONTENT_RIGHTS_REGISTER.md).


## Supabase architecture and Free Tier

Supabase is used for authentication and minimal private account data—not as the Quran content CDN. Public Quran reading and content delivery remain independent of Supabase; IndexedDB supports local-first/offline behavior. See the [Supabase Free Tier architecture](docs/architecture/supabase-free-tier.md), [ADR-012](docs/decisions/ADR-012-supabase-free-tier-platform-boundary.md) and [master architecture issue #103](https://github.com/innovatebits/qiraathub-website/issues/103). The product owner has accepted the Free plan's inactive-project pause behavior, manual-backup responsibility and lack of a production uptime SLA for the initial release. This does not waive the required independent encrypted backup/restore drill or other release-readiness gates.


## Project status and decision records

Code present, automated tests passing, content rights cleared, provider configured, owner-approved, and production-enabled are separate states. Some imported QUL resources and external audio have unresolved rights; do not assume every resource is distributable or cacheable. See [capability inventory #73](https://github.com/innovatebits/qiraathub-website/issues/73), [content rights register](docs/CONTENT_RIGHTS_REGISTER.md), [feature readiness record](docs/FEATURE_READINESS.md), [release readiness #74](https://github.com/innovatebits/qiraathub-website/issues/74), and [feature readiness #94](https://github.com/innovatebits/qiraathub-website/issues/94).

The [ADR index](docs/decisions/README.md), [chronological decision log](docs/decisions/DECISION_LOG.md) and individual decision records are in [docs/decisions](docs/decisions/README.md). Proposed ADRs remain proposals until explicitly accepted. The repository-wide documentation/issue alignment is tracked in [#111](https://github.com/innovatebits/qiraathub-website/issues/111); feature-flag defaults and rights gating are audited in [#112](https://github.com/innovatebits/qiraathub-website/issues/112).
