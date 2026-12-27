# QiraatHub Decision Log

This file is the chronological index of material product and technical decisions. The individual ADR is authoritative for context, alternatives, rationale and consequences. A proposed decision is not approved implementation direction.

## Date handling

For ADRs whose original decision date was not captured in the repository, the date is recorded as **not recorded (initial repository architecture)** rather than inferred from commit history. Later ADRs use the dates recorded in their files. Corrections to the log do not change the original decision date.

## Initial repository architecture — original date not recorded

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-001](ADR-001-public-quran-access-and-account-boundaries.md) | Accepted | Public Quran reading remains available without sign-in; authentication gates account-backed personalization and sync only. |
| [ADR-002](ADR-002-versioned-canonical-content-and-supabase-personal-data.md) | Accepted as initial direction | Canonical/public Quran content is version-controlled and validated; Supabase stores identity and private account data. |
| [ADR-003](ADR-003-cloudflare-adapter-compatibility.md) | Accepted — OpenNext for MVP; verification pending | Keep OpenNext for the MVP; defer vinext unless a compatibility spike demonstrates a clear material advantage without unacceptable risk. |
| [ADR-004](ADR-004-record-material-decisions-as-adrs.md) | Accepted | Material product/technical decisions require traceable ADRs; accepted decisions are superseded, not silently rewritten. |
| [ADR-005](ADR-005-build-time-central-configuration-and-feature-flags.md) | Proposed | Use typed build-time identity/navigation/feature configuration; runtime flag source remains deferred. |
| [ADR-006](ADR-006-voluntary-support-links-without-in-app-payments.md) | Proposed | Optional third-party support links without in-app payment handling; owner/legal acceptance required. |

## 2026-12-05

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-007](ADR-007-learning-first-product-direction.md) | Accepted | QiraatHub is a learning-first Quran reading and learning platform; Qira'at is future specialist exploration. |
| [ADR-008](ADR-008-phase-based-roadmap-governance.md) | Accepted | Use master roadmap #64, phase epics #65–#72, child issues and evidence-based status governance. |
| [ADR-009](ADR-009-mvp-first-and-no-developer-tools.md) | Accepted | MVP is the first release milestone; QiraatHub is not a developer-tools product. |
| [ADR-010](ADR-010-feature-readiness-and-milestone-release-gates.md) | Accepted | Optional production capabilities require evidence-based readiness and approved milestone selection; core reader stays protected. |
| [ADR-011](ADR-011-central-product-identity-and-renameability.md) | Accepted | Public identity and canonical domain are centralized; legal entity identity remains separate. |
| [ADR-012](ADR-012-supabase-free-tier-platform-boundary.md) | Accepted | Supabase Free is the initial identity/private-data target; its pause/manual-backup/no-SLA limits are accepted with mandatory mitigations. |
| [ADR-013](ADR-013-supabase-cli-local-development.md) | Accepted | Supabase CLI manages local Supabase containers; Bun runs the web app on the host; no duplicate Compose-managed Supabase stack. |

| [ADR-014](ADR-014-account-enabled-launch-authentication-methods.md) | Accepted | Account-enabled launch methods are email/password, email OTP and magic link; social OAuth providers require separate approval and are not selected by default. |

## Pending decisions and review

- ADR-005: formally review the implemented build-time feature registry and safe-default policy; #112 owns the flag audit.
- ADR-006: obtain owner/legal acceptance before enabling any public support page or solicitation.
- #111 coordinates decision-record, README and architecture alignment. Any new material decision must receive a new ADR or explicitly supersede an existing one.

## Decision record requirements

Each new ADR must state status, decision date, owner where known, context, decision/proposal, alternatives, rationale, consequences, safeguards, related issues and implementation/evidence links. Never invent an approval date, reviewer, legal conclusion or production configuration.


## 2026-12-05 — ADR-015

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-015](ADR-015-strict-canonical-quran-corpus-validation.md) | Accepted — validation strategy | Adopt strict canonical comparison against an independently pinned authoritative reference; validate Arabic text, structure, metadata and all selected companion resources in deterministic, read-only required CI checks. Exact reference identity and qualified review remain prerequisites. |

## 2026-12-05 — ADR-016

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-016](ADR-016-independent-language-preferences.md) | Accepted — product preference contract; implementation pending | Keep interface locale, translation edition, transliteration edition/visibility and learning language independent; persist explicit preferences in Profile and guest storage with deterministic precedence and no country-to-language assumption. |

## 2026-12-05 — ADR-017

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-017](ADR-017-product-owner-acceptance-of-audited-mvp-content-sources.md) | Accepted — owner source acceptance; legal/content verification remains separate | Product owner accepts all sources in the provenance audit for MVP project use, including QUL resources and non-QUL Juz boundaries; third-party rights, scholarly correctness and release readiness remain separate gates. |


## 2026-12-05 — ADR-018

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-018](ADR-018-user-facing-provenance-and-attribution-presentation.md) | Accepted — presentation policy; implementation pending | Keep internal unknown/unreviewed rights statuses out of ordinary learner UI; provide purposeful attribution and required notices; unresolved rights remain a release gate for affected uses. |

## 2026-12-08 — ADR-019

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-019](ADR-019-offline-sync-data-lifecycle-and-conflict-policy.md) | Proposed — awaiting product-owner decision | Options and recommendations for tombstone retention, client clock trust, pending changes on sign-out and account deletion, and conflict intervention. No decision made; no values proposed. |

## 2026-12-08 — ADR-019 (decision 3, sign-out)

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-019](ADR-019-offline-sync-data-lifecycle-and-conflict-policy.md) | Partially accepted — sign-out only | Sign-out clears the owner's local data when nothing is pending; with pending changes the user chooses sync, keep or discard; offline with pending changes keeps them and tells the user. Warning wording, the account-deletion part and decisions 1, 2 and 4 remain undecided. |

## 2026-12-08 — ADR-019 (decision 2, client clock trust)

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-019](ADR-019-offline-sync-data-lifecycle-and-conflict-policy.md) | Partially accepted — clock trust decided | The server clamps a client timestamp more than 5 minutes ahead of server time to server time plus 5 minutes, on all writes to the personal-data tables; ordering still follows client edit time. Existing out-of-range rows are not rewritten. Decisions 1 and 4 and the account-deletion part of decision 3 remain undecided. |

## 2026-12-08 — ADR-019 (decisions 1, 4 and the account-deletion part of 3)

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-019](ADR-019-offline-sync-data-lifecycle-and-conflict-policy.md) | Decided in direction; design notes outstanding | Tombstones: hard delete at once (a "90 days" answer applied only to the purge-window option; the owner confirmed hard delete was meant). Resurrection of a deleted record by an older queued write needs an explicit rule before any code. Conflicts: last writer wins for bookmarks and progress, both versions kept for notes; a permanently rejected operation is quarantined in a visible list, never dropped. Account deletion on other devices: nothing special until the phase 4 session check. |

## 2026-12-13 — ADR-021 (material language for the reader shell)

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-021](ADR-021-material-language-for-the-reader-shell.md) | Accepted — implemented | The live shell (`readerV2`) adopts the workbook palette and the ten materials, each with one role. The near-white and teal shell palette is retired; structure and behaviour stay. Tokens are contrast-tested (`--line-strong` 3.92:1 light, `--line-strong` dark 4.25:1, `--accent-ink` for small accent text, gold as fill only). All controls are 44px with one 3px focus ring, glass falls back under reduced transparency and missing blur support, and the shell gets its own axe run (`playwright.reader-v2.config.ts`). |

## 2026-12-08 — ADR-020 (base-version design)

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-020](ADR-020-offline-sync-base-version-design.md) | Accepted | Each queued bookmark or note edit carries the server version it was based on, so a hard-deleted record is not silently recreated by an older queued write and conflicting notes keep both versions. Four small steps; step 1 changes no behavior. The one-off removal of existing tombstones and the notice wording remain undecided. |

## 2026-12-19 — ADR-022

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-022](ADR-022-all-on-enablement-and-rights-non-gating.md) | Accepted | Formalizes all-on enablement (40 of 43 flags true; social OAuth off pending separate approval). Enabled is not Ready for release. Content rights are recorded and credited, unknown status honest, no clearance claimed, not a runtime gate; ADR-017 boundary preserved; #9/#74/#93/#94 gates remain. Flag flips require same-commit readiness-record updates, snapshot-tested. Amends ADR-010 enablement points and ADR-005 default-off expectation; ADR-005 stays Proposed. |

## 2026-12-28 — ADR-023 amendment

Owner decided **no staging**: production-only CD (verify → production-environment approval → migrate + deploy + smoke). Paste-ready `deploy.yml` prepared outside the repo (workflow writes are connector-blocked); CD not live until owner pastes it and creates the `production` environment/secrets. Refs #103.

## 2026-12-19 — ADR-023

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-023](ADR-023-approval-gated-cd-and-delivery-pipeline.md) | Accepted | Approval-gated CD: staging first (free Supabase, D2), manual approval before production until two clean weeks, migrations from CI under expand/contract, CI ratchets enforced via existing script entry points, CodeQL/CD workflow files owner-pasted (integration 403 on workflow writes), root package.json single version source. Live only after owner steps in docs/DEPLOYMENT.md. |

## 2026-12-20 — ADR-024, ADR-025, ADR-026, ADR-027 (Phase 2 platform hardening)

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-024](ADR-024-service-role-blast-radius.md) | Accepted | Service-role key narrowed to one sanctioned operation (contact RPC wrapper); server-only guards; leaked-secret blast radius stated, rotation is the response. |
| [ADR-025](ADR-025-edge-security-rate-limiting-and-csp.md) | Accepted | Layered rate limiting: app-level per-isolate brake now, Cloudflare edge rules authoritative once owner configures them (#92 repo side). CSP form-action 'self' + Supabase; script-src unsafe-inline accepted with rationale. |
| [ADR-026](ADR-026-observability-sentry-and-structured-logs.md) | Accepted | Structured JSON logs + request IDs, env-gated Sentry envelope client (D3 free tier; no DSN = no-op), dependency-free /api/health. Tracking/alerts live only after owner Sentry + uptime setup. |
| [ADR-027](ADR-027-incremental-cache-static-read-only.md) | Accepted | Static read-only incremental cache stays; deploy is the content-publishing mechanism; named freshness trigger forces R2/KV re-evaluation. |

## 2026-12-25 — ADR-028 (Phase 3B package boundaries)

| ADR | Status | Decision summary |
|---|---|---|
| [ADR-028](ADR-028-package-boundaries-collapse-stubs.md) | Accepted | D5 collapse stubs: `@qiraathub/quran` contracts move to `@qiraathub/shared` (AyahReference unified on the schema shape), `@qiraathub/ui` Button folds into apps/web; three leaf packages remain (quran-data/shared/database), boundaries lint-enforced, database types in `supabase gen types` format with a CI drift guard. lib regrouping deferred to 3B2. |

## 2026-12-27 — ADR-029 (Phase 3C offline sync scope freeze)

| ADR | Status | Decision |
|---|---|---|
| [ADR-029](ADR-029-offline-sync-scope-freeze.md) | Accepted | Sync contract frozen at three entity types (bookmark/note/progress, five operation types) pinned by a guard test against the shared schema; reading history and learning plans are online-only as product policy; no new synced entity without a simplicity review in a superseding ADR. `offline/repository.ts` split by entity behind the same barrel. |

## 2026-12-27 — ADR-030 (Phase 3D catalogue + i18n foundation)

| ADR | Status | Decision |
|---|---|---|
| [ADR-030](ADR-030-data-driven-catalogue-and-i18n-foundation.md) | Accepted | Shipped editions queryable as data via `@qiraathub/quran-data/catalogue` with honest rights metadata (all unreviewed; non-gating per ADR-022), guard-pinned to shipped public content; shared schema drops hard-coded translation ids; i18n foundation declares `en`-only supported locales + resolution precedence, no translated UI/routing yet. Refs #81, #84 (both stay open). |

## 2026-12-27 — ADR-031 (Phase 3E ratchets + axe)

| ADR | Status | Decision |
|---|---|---|
| [ADR-031](ADR-031-type-ratchets-and-axe-expansion.md) | Accepted | `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` on in base tsconfig for all packages, errors fixed without suppressions; web coverage floors raised to measured (57/51/51/58); axe gains settings/reset-password/search-results pages plus reader-settings-drawer and search-dialog interactive scans (no violations, no rules weakened). Refs #35 (stays open). |
