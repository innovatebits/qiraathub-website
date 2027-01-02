# Changelog

All notable changes to QiraatHub are recorded here, following
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The root
`package.json` version is the single source of truth for the release version
(workspace packages are private and carry no version of their own); a CI gate
(`bun run check:version`) fails on drift. Release and tagging steps are in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## [Unreleased]

Language/locale (#81/#84): the profile language field is now an interface
language select listing only supported locales (English today), instead of
free text that accepted any tag while nothing consumed it. A saved
unsupported choice is preserved and labelled not yet available, never
silently replaced; Quran translation remains a separate reader choice.
Root layout lang/dir now come from the i18n foundation. Audit and
supported matrix in docs/LANGUAGE_AND_LOCALE_AUDIT.md; no locale is
advertised before its strings and QA are complete, rights unchanged.

Reading preferences (#96): /settings now reuses the reader drawer's live
controls — full translation catalogue, the ten-step Arabic size stepper,
light/dark/match-device theme and reset-to-defaults. It previously offered
a two-step Arabic size select writing a synced field nothing consumed, so
the control changed nothing visible; that legacy field stays in the schema
and DB constraint for compatibility but is no longer offered. Audit in
docs/READING_PREFERENCES_AUDIT.md. Sepia, presets, spacing and script/font
choices remain gated as documented there; canonical text unchanged.

Search quality (#14): Arabic search now indexes an alef-stripped matching
variant alongside the exact form, so the standard full-alef spelling finds
ayahs whose Uthmani text omits that alef (previously a pinned known gap:
the last word of 1:2). Alef-stripped matches rank below exact matches.
Matching-only; canonical and displayed text unchanged. Both the shard
store and legacy in-bundle search share the rule.

Guest locale setup (#17): deterministic browser-language translation
suggestion (pure resolver, explicit saved choice always wins, English
fallback, then Arabic-only; country/geolocation never used or stored)
with a non-blocking first-visit prompt shown only when no preference is
saved and never after dismissal. Gated by the translations flag. Rights
status unchanged (attribution is not clearance).

## [1.0.0] - 2027-01-01

MVP exit declared (#93, owner decision 2027-01-01): version 1.0.0 with
the nine named #74 gate exceptions carried forward — monitoring/uptime
(#36), edge WAF/rate-limit verification (#92), backup/restore drill
(#75), manual accessibility/device/PWA checklists, auth Layer 2 hosted
verification (#10), rights-evidence path (attribution is not clearance),
secret scanning/deploy ownership, rollback-rehearsal recording, and the
three unconsumed home flags (#94/#110). No capability is promoted to
Ready for release by this declaration, and content rights are not
cleared. Includes the queue shipped since 0.5.9 below.

Dependency audit fix: transitive `glob` (via `@opennextjs/cloudflare`,
whose `^14.0.6` range blocks the patched release) forced to `^15.0.14`
via root `overrides`, resolving `glob@15.0.21` and clearing
GHSA-ph72-6qx5-m2gq (moderate) and GHSA-w4g8-mp59-hhc3 (low). Lockfile
also drops `minipass`/`lru-cache` (no longer needed by glob 15) and
bumps `path-scurry` 3.0.3 -> 4.1.8. No code, flag, workflow, migration,
version or content change.

Readiness evidence (#94, #112): feature-readiness record updated with the
2026-12-30 queue evidence (#116/#39/#13/#10/#78/#11/#79/#35 shipped; no
capability promoted to Ready for release). Flag-safety audit found
`homeResourceDiscovery`, `homePersonalization` and `homeTrustContent` have
no consumer in the current home shell, so disabling them would hide
nothing; new `flag-consumers.test.ts` pins that set exactly (wiring or
removal owned by #94/#110, no flag values flipped). Stale e2e titles
implying runtime rights gating reworded to flag-off wording (reader
matrix G3 closed). No flag, workflow, migration, version or content
change.

Accessibility (#35): axe scans now include WCAG 2.2 AA tags in every e2e
project; the live-shell (reader-v2) scan adds sign-in, about, Sources &
Attributions, no-match search and privacy, plus skip-link keyboard,
single-h1/landmark, Arabic lang/dir, 320px reflow and reduced-motion
checks. Fixed: sign-in unconfigured/all-methods-disabled states had no
`h1`. Manual keyboard/screen-reader/RTL/zoom checklist added at
`docs/development/accessibility-manual-verification.md` (not yet run;
automated scans are not a conformance claim). No flag, workflow,
migration, version or content change.

Offline/PWA validation (#11, #79): service-worker precache is now
best-effort per URL (one failed fetch no longer fails the whole install),
the stale-while-revalidate content refresh now applies the same
private/no-store/Set-Cookie guard as the first store, and a long-lived
installed app checks for a worker update when it returns to the
foreground (hourly throttle, no page reload). `docs/OFFLINE_AND_SYNC.md`
re-audited with the PWA platform/lifecycle matrix and criteria status;
real-device install/update/eviction remains manual. No synced-entity,
flag, workflow, migration, version or content change.

Dependency audit fix: transitive `minimatch` bumped 11.0.19 → 11.0.31
in `bun.lock`, clearing GHSA-p9q2-3w37-w9wr (moderate) that failed the
blocking `bun audit` gate on main after PR #286.

Reader acceptance matrix re-audited against main `982a5d1` (Refs #78):
`docs/READER_ACCEPTANCE_MATRIX.md` refreshed from the stale 2026-12-13
audit to ADR-022 all-on truth (30 capability rows with route, guest/auth,
flag default, data/rights, accessibility/offline, test evidence, status
and owning issue; 13 guest journeys with negative states; gap list linked
to owning issues, proposed child issues not filed). New
`e2e/reader-navigation.spec.ts` covers previous/next surah navigation
including the 1/114 boundaries and out-of-range ayah anchors. No reader,
flag, workflow, migration, version or Quran content change; attribution
remains provenance, not rights clearance (#9).

Fixed the new #10 pgTAP definer-search-path assertion: Postgres stores
`SET search_path = ''` in `proconfig` as `search_path=""`, so the test
now accepts the stored form. Test-only; the four SECURITY DEFINER
functions already pin an empty search path in their migrations. The
rls CI failure on main `1e93d5c` blocked Deploy #50 at verify, so the
#10 migration has not reached hosted production yet.

Auth/RLS audit hardening (Refs #10): full personal-data inventory and
access-control matrix refreshed in `docs/SECURITY_ACCESS_CONTROL.md`
(reading history, learning plans, `record_reading`, service-role-only
contact RPC, retention purge). Migration
`20261229000000_auth_rls_audit_hardening.sql` forces RLS on
`contact_reports`, revokes PUBLIC table privileges there, and revokes
application-role EXECUTE on the three trigger functions (two were still
PUBLIC-executable; direct calls only errored). New pgTAP suite
`supabase/tests/auth-rls-audit.test.sql` pins catalogue invariants
(forced RLS on every public table, no anon/PUBLIC grants, function
EXECUTE allowlists, definer search paths) and the remaining matrix rows.
No P0/P1 finding; no flag, workflow or version change. The migration
applies to hosted production on merge + Deploy approval.

Corpus integrity validation extension (Refs #13): `bun run
validate:quran-data` now also validates companion/metadata alignment
read-only — bundled companions and all 49 shipped translation, 4
transliteration and 4 tafsir per-surah editions against the 6,236 canonical
verse keys (missing/duplicate/orphan rejected; tafsir grouped-commentary
back-references pinned per edition), word-by-word position integrity with
the three documented missing glosses (2:181:4, 8:6:5, 13:37:9) pinned as
known gaps, Juz/Hizb/Rub/page-start boundary consistency, surah metadata,
library manifests, recorded checksums for in-repo source exports, and audio
reference shape — with synthetic negative fixtures per invariant class
(`packages/quran-data/src/corpus-validation.ts`). Structural/alignment
evidence only: canonical text equivalence remains unverified (Tanzil
candidate still review-only), and rights/scholarly review stay separate
gates (#9/#76). No Quran content, flag, workflow or version change; CI
already invokes the validator.

Lighthouse CI + performance budgets (Refs #39): version-controlled
mobile (homepage, Quran index, Surah reader, Sources & Attributions) and
desktop (homepage) Lighthouse configs in `apps/web/lighthouserc*.cjs`
with median-of-3 ratchet budgets derived from a measured 2026-12-30
baseline (`docs/PERFORMANCE_BUDGETS.md`), a documented
`bun run test:lighthouse` local command, and `@lhci/cli` as a dev
dependency. The CI job itself lands via the owner's `ci.yml` paste after
this merges (workflow files cannot be pushed through the connector); the
same paste makes the dependency audit step blocking. No version bump, and
no flag, rights or migration changes.

Fix-forward for the Sources & Attributions merge (Refs #116): the
reader-flag e2e credits test asserted every About credits link is
`https://`, which the new internal `/about/sources-and-attributions`
link correctly is not. The assertion is now scoped to the external
catalogue/credit links, with the internal directory link asserted
separately by exact href. Test-only; no product change.

Sources & Attributions page (Refs #116, ADR-018): new public page at
`/about/sources-and-attributions` (gated by the parent `pageAbout` flag)
crediting every shipped resource family — Arabic text/script, all
catalogue translation/transliteration/tafsir editions plus the reader's
bundled companion editions, word-by-word, Surah/Juz metadata and header
artwork, per-reciter audio via AlQuran Cloud, and the Figtree/Barlow
fonts with their SIL Open Font License 1.1 notices. Entries come from a
typed public catalogue (`lib/site/attributions.ts`) that projects only
name, creator where recorded, language, source project and source link;
internal rights-review metadata is never rendered (guard-tested,
including a negative test), and no licence is named except where a
bundled notice establishes one. Linked from the footer, About credits
and the Quran index, and included in the sitemap via the footer nav.
Attribution is not rights clearance; #9/#74/#94 remain independent. No
version bump, and no new feature flag, rights or migration changes.

Docs alignment to the 2026-12-13 direction change (Refs #64, #65, #93,
#111): product-scope, PRODUCT_ROADMAP and MVP_SCOPE now describe the
guest-first Quran.com-parity reader on QUL data; the learning-first scope
(ADR-007) is recorded as retired, learning issues closed as not planned,
MVP ticket set is foundations + reader only, and MVP exit is a
release-readiness decision with v1.0.0 reserved. The MVP scope guard test
was updated to match. No version bump, and no feature-flag, rights or
migration changes.

Production-only CD live (Refs #103): Deploy #39 on `a8ec5d8`
(2026-12-29) passed verify, `supabase db push --remote` hosted
migrations, production Worker deploy and smoke checks (`/`, `/quran`,
`/surah/1`, `/sign-in`, `/api/health`, all 200; smoke curl sends a
`QiraatHub-Smoke` User-Agent after Cloudflare returned 403 to the
default curl agent). No staging (owner decision 2026-12-28). Rollback
rehearsal, Workers Builds deploy-ownership confirmation and Supabase
"Deploy to production" disablement confirmation remain open. No
version bump or feature-flag/rights/migration-file changes in this
docs update.

Production-only CD decision (Refs #103): owner decided no staging
(2026-12-28); ADR-023 amended, DEPLOYMENT.md/README updated, paste-ready
production-only `deploy.yml` prepared (verify → production approval →
migrate + deploy + smoke). CD went live 2026-12-29 (Deploy #39, see above). No version
bump, no feature-flag/rights/migration-file changes.

Hosted Supabase migration-history baseline completed 2026-12-28
(Refs #103): diagnostic confirmed the later 9 migrations were absent
hosted, bootstrap 9 repaired as applied, remaining 9 pushed after
backup/dry-run, `migration list --remote` shows all 18 local = remote.
Docs/status only in this change; no version bump, and no feature-flag,
rights or migration-file changes. CD later went live (Deploy #39), and
disabling Supabase "Deploy to production" is not yet confirmed.

Repository visibility (Refs #40): About description, homepage and 20
topics set; v0.5.9 published as the latest GitHub release; README now
carries a static v0.5.9 release badge (the dynamic shields endpoint
returned 520; bump the badge per release) and current status. No version bump, and
no feature-flag, rights or migration changes.

## [0.5.9] - Unreleased

Docs reconciliation (#111) and test-tooling major: capability-matrix,
MVP-scope, product-roadmap and child-safeguarding enablement dispositions
reconciled to ADR-022 all-on truth (39 of 42 flags `true`, social OAuth
`false`; enabled is not Ready, rights honest and non-gating), pinned by
guard tests. Vitest 4.1.12 → 5.1.2 with `@vitest/coverage-v8` 5.1.2
(supersedes Dependabot #257, which bumped vitest alone; coverage provider
peers vitest exactly, so Dependabot now groups `vitest` + `@vitest/*` and
the coverage-v8 major ignore is removed). Full unit + coverage gates pass
unchanged. No feature-flag, rights or migration changes.

Visibility pack refresh (Refs #40): README hero with live-site links,
CI/CodeQL/licence badges pinned to `main`, preview image and feature
summary; stale `lib/` paths corrected. No version bump (visibility-only;
version bumps happen in release PRs per docs/DEPLOYMENT.md), and no
feature-flag, rights or migration changes. Repository About/topics/social
preview and the first tagged release remain owner steps.

## [0.5.8] - Unreleased

Phase 3E of the architecture plan: type/lint ratchets and axe expansion
(ADR-031, Refs #35 — manual a11y review remains open). Both
`noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` are now on in
`tsconfig.base.json` for every package (trial counts: quran-data 5, web 30
errors, all fixed at declarations/call sites, no suppressions). Web
coverage floors raised to measured (57/51/51/58). Axe page scans add
settings, reset-password and search results; new interactive scans in the
reader config cover the reader settings drawer and search dialog open —
no violations found, no rules weakened. No feature-flag, rights or
migration changes.

## [0.5.7] - Unreleased

Phase 3D of the architecture plan: data-driven catalogue and i18n
foundation (ADR-030, Refs #81, #84 — neither closes). Every shipped
edition (49 translations, 4 transliterations, 4 tafsirs) is queryable
from `@qiraathub/quran-data/catalogue` with rights metadata carried
verbatim (all currently unreviewed/unknown; no runtime rights
enforcement, ADR-022 unchanged), pinned by a guard test against the
content shipped under `apps/web/public/`. The shared reader-preferences
schema no longer hard-codes translation edition ids (`translationId` is
a slug; the hosted DB constraint still limits synced values until a
migration widens it). `apps/web/src/lib/site/i18n.ts` declares the
supported interface locales (`en` only), resolution precedence and
message registry — foundation only, no translated UI or locale routing.
No feature-flag, rights or migration changes.

## [0.5.6] - Unreleased

Phase 3C of the architecture plan: offline sync scope freeze (ADR-029).
The synced entity inventory is frozen at bookmarks, notes and reading
progress (five operation types), declared in
`apps/web/src/lib/offline/sync-contract.ts` and pinned by a guard test
against the shared operation schema; reading history and learning plans
are online-only as explicit product policy, and no new synced entity
type may be added without the simplicity review ADR-029 defines.
`offline/repository.ts` (30 KB) is split by entity under
`offline/repository/` (database, bookmarks, notes, progress, outbox,
owner-data) behind the same barrel exports. Behaviour-preserving; no
feature-flag, rights or migration changes.

## [0.5.5] - Unreleased

Phase 3 batch 3B2d of the architecture plan: `apps/web/src/lib` feature
regrouping, final move-only batch. The platform group moves to
`apps/web/src/lib/platform/` (analytics/analytics-env/client-ip/
dialog-focus/error-recovery/observability/rate-limit/
report-client-error/search-response/security-headers/version/
zod-config, 18 files incl. tests), the feature registry to
`apps/web/src/lib/features/` (features/feature-availability/
feature-config-snapshot/feature-readiness, 6 files incl. tests),
contact/feedback/home-content join `apps/web/src/lib/site/` (5 files
incl. tests), and the documentation-pinning tests to
`apps/web/src/lib/governance/` (backup-recovery/brand-audit/
capability-matrix/child-safeguarding/editorial-workflow/mvp-scope/
release-checklist, 7 files); imports updated, behaviour and exports
unchanged, no feature-flag, rights or migration changes. No flat
files remain at the lib root; the lib-structure guard allowlist is
now empty and stays empty.

## [0.5.4] - Unreleased

Phase 3 batch 3B2c of the architecture plan: `apps/web/src/lib` feature
regrouping, third move-only batch. The account group moves to
`apps/web/src/lib/auth/` (account-export/account-gate/account-identity/
auth-email-templates/auth-errors/auth-oauth/guest-access/use-auth-session,
12 files incl. tests) and the personal-data group to
`apps/web/src/lib/personal/` (last-position/learning-plans/
personal-ayah-store/personal-data/reading-data/reading-goal/
reading-recorder/reading-stats/use-reading-goal/use-record-reading,
15 files incl. tests); imports updated, behaviour and exports
unchanged, no feature-flag, rights or migration changes. The
shrink-only lib-structure guard allowlist drops from 63 to 36 flat
files; the remaining batch is platform/misc (offline already grouped).

## [0.5.3] - Unreleased

Phase 3 batch 3B2b of the architecture plan: `apps/web/src/lib` feature
regrouping, second move-only batch. The reader group (ayah-locations/
dev-mushaf/extra-translation/glyph-data/glyph-font/popular/quran-store/
reader-display/reader-events/surah-search/switcher-data/verse-nav/
verse-of-the-day/verse-resource-types/voice-search, 27 files incl.
tests) moves to `apps/web/src/lib/reader/`; imports updated, behaviour
and exports unchanged, no feature-flag, rights or migration changes.
The shrink-only lib-structure guard allowlist drops from 90 to 63 flat
files; remaining batches are auth and personal (offline already
grouped).

## [0.5.2] - Unreleased

Phase 3 batch 3B2a of the architecture plan: `apps/web/src/lib` feature
regrouping, first move-only batch. The site group (announcement/careers/
changelog/credits/faq/help/legal/seo/site-config/site-identity/support/
theme, 26 files incl. tests) moves to `apps/web/src/lib/site/`; imports
updated, behaviour and exports unchanged, no feature-flag, rights or
migration changes. A shrink-only guard (`bun run check:lib-structure`,
inside `bun run lint`) bans new flat files at the lib root. Remaining
flat files move in 3B2b+ batches (auth, reader, personal; offline already
grouped).

Fixed: `#ayah-N` deep links now scroll instantly instead of inheriting the
stylesheet's smooth scroll. Animating tens of thousands of pixels down a
long surah raced layout growth and could end with the target ayah outside
the viewport (intermittent Juz e2e failure); in-page jumps stay smooth.

## [0.5.1] - Unreleased

Phase 3 batch 3B of the architecture plan: package boundaries (ADR-028,
decision D5). Behaviour-preserving; no feature-flag, rights-enforcement or
migration changes. The `@qiraathub/quran` and `@qiraathub/ui` stub
packages are deleted — domain contracts move to `@qiraathub/shared`
(`AyahReference` unified on the schema shape), the `Button` primitive
folds into `apps/web/src/components/ui`. Three leaf packages remain
(quran-data/shared/database) with lint-enforced boundaries (no
cross-package imports, declared entrypoints only). Database types are now
in `supabase gen types` format covering every table/function (the
hand-written types had missed `contact_reports`), regenerated with
`bun run db:types` and drift-guarded in CI by
`bun run check:database-types`. `apps/web/src/lib` feature regrouping follows in batch 3B2.

## [0.5.0] - Unreleased

Phase 3 batch 3A of the architecture plan: one reader. Behaviour-preserving
for the live shell; no migration changes. The `readerV2` feature flag is
removed (42 flags remain, ADR-022 all-on policy unchanged for the rest):
the redesigned shell/reader is now the only interface, and the legacy
reader, legacy home and their exclusive components are deleted.
`SurahReaderV2` and `SettingsDrawer` are split into feature components/hooks
with no file over ~15 KB. Remaining Phase 3 batches: 3B package boundaries,
3C offline sync scope freeze, 3D data-driven catalogue/i18n, 3E ratchets.
Account e2e now exercises the live reader's per-verse personal buttons
("Bookmark ayah N" / "Notes for ayah N") instead of the retired legacy
controls it previously pinned via the removed flag; those buttons stay
disabled until the owner's local data has loaded.

## [0.4.0] - Unreleased

Phase 2 of the architecture plan: platform hardening. No feature-flag
changes (ADR-022 all-on policy unchanged) and no migration changes.

### Added

- Proxy session refresh: signed-in requests refresh the Supabase session
  server-side and persist rotated cookies; guests skip it and failures
  fail open. Account e2e proves sign-in survives access-token expiry.
- App-level rate limits for password/email auth, contact, export, deletion
  and client-error intake (ADR-025); CSP `form-action 'self'` + Supabase.
- Structured JSON logs with request IDs, env-gated Sentry error tracking
  (no DSN = no-op), `GET /api/health`, client-error intake (ADR-026).
- `_headers` cache policy per content class; service worker caches bulk
  content JSON stale-while-revalidate under a release-versioned cache
  (dead `/quran-data/` rule removed; `/_quran-data/` stays unserved).
- Encrypted hosted-backup script, restore-drill evidence template,
  free→paid tier triggers, incident runbook, reader load-check script.
- ADR-024 (service-role blast radius), ADR-025 (edge security), ADR-026
  (observability), ADR-027 (incremental cache).

### Fixed

- Main CI after the Phase 2 + Dependabot merges: TypeScript 7 no longer
  auto-includes `@types` packages, so `@qiraathub/quran-data` (whose tests
  use `node:crypto`/`node:fs`/`node:path`) now declares `types: ["node"]`
  and an explicit `@types/node` devDependency; TypeScript is pinned back
  to 5.9.3 because typescript-eslint (latest) peers `typescript <6.1.0`
  and hard-fails lint on TS 7 (Dependabot major bumps for typescript are
  ignored until that support lands); `@vitest/coverage-v8` is likewise
  pinned back to 4.1.12 to match vitest 4 (5.x reports 0% coverage). Credential rate limiting
  is failure-counted (ADR-025 amendment): successful sign-ins no longer
  consume the bucket that locked out the account e2e suite and would
  lock out users sharing one IP; sign-up/OAuth keep attempt counting.

### Security

- `server-only` guards on service-role, Supabase server and Quran-store
  modules; service-role key narrowed to a single-operation contact wrapper.

### Owner-pending (not live until docs/DEPLOYMENT.md Phase 2 checklist)

- Cloudflare edge rate-limiting rules + live verification (#92), Sentry
  project/`SENTRY_DSN` + alert, uptime monitor, first hosted backup +
  schedule, restore drill into staging, budget ceiling D4.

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

- ~~CodeQL and CD workflow files~~ pasted by the owner 2026-12-20 and live
  (CodeQL green; Deploy staging fails on missing staging/secrets, production
  skipped). The updated `ci.yml` making `bun audit` blocking is still to paste.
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
