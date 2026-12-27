# Architecture Decision Records

**Chronological decision log:** [DECISION_LOG.md](DECISION_LOG.md). This index links individual ADRs and preserves historical decision summaries and status.

## Individual ADR records

The following decisions now have individual, version-controlled ADR files. This index preserves the original register and summarizes current status.

| ADR     | Status                                                                                                | Record                                                                                                                               |
| ------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| ADR-001 | Accepted                                                                                              | [Public Quran access and account boundaries](ADR-001-public-quran-access-and-account-boundaries.md)                                  |
| ADR-002 | Accepted as initial direction                                                                         | [Versioned canonical content and Supabase personal data](ADR-002-versioned-canonical-content-and-supabase-personal-data.md)          |
| ADR-003 | Accepted — OpenNext for MVP; verification pending                                                     | [Cloudflare adapter compatibility](ADR-003-cloudflare-adapter-compatibility.md)                                                      |
| ADR-004 | Accepted                                                                                              | [Record material decisions as ADRs](ADR-004-record-material-decisions-as-adrs.md)                                                    |
| ADR-005 | Proposed; implementation pattern exists and needs formal review                                       | [Build-time central configuration and feature flags](ADR-005-build-time-central-configuration-and-feature-flags.md)                  |
| ADR-006 | Proposed; owner acceptance required                                                                   | [Voluntary support links without in-app payments](ADR-006-voluntary-support-links-without-in-app-payments.md)                        |
| ADR-007 | Accepted                                                                                              | [Learning-first product direction](ADR-007-learning-first-product-direction.md)                                                      |
| ADR-008 | Accepted                                                                                              | [Phase-based roadmap governance](ADR-008-phase-based-roadmap-governance.md)                                                          |
| ADR-009 | Accepted                                                                                              | [MVP-first and no developer-tools scope](ADR-009-mvp-first-and-no-developer-tools.md)                                                |
| ADR-010 | Accepted                                                                                              | [Feature readiness and milestone release gates](ADR-010-feature-readiness-and-milestone-release-gates.md)                            |
| ADR-011 | Accepted                                                                                              | [Central product identity and renameability](ADR-011-central-product-identity-and-renameability.md)                                  |
| ADR-012 | Accepted                                                                                              | [Supabase Free Tier platform boundary](ADR-012-supabase-free-tier-platform-boundary.md)                                              |
| ADR-013 | Accepted                                                                                              | [Supabase CLI local development](ADR-013-supabase-cli-local-development.md)                                                          |
| ADR-014 | Accepted                                                                                              | [Account-enabled launch authentication methods](ADR-014-account-enabled-launch-authentication-methods.md)                            |
| ADR-015 | Accepted — validation strategy                                                                        | [Strict canonical Quran corpus validation](ADR-015-strict-canonical-quran-corpus-validation.md)                                      |
| ADR-016 | Accepted — preference contract; implementation pending                                                | [Independent language preferences and Profile persistence](ADR-016-independent-language-preferences.md)                              |
| ADR-017 | Accepted — owner source acceptance; legal/content verification remains separate                       | [Product-owner acceptance of audited MVP content sources](ADR-017-product-owner-acceptance-of-audited-mvp-content-sources.md)        |
| ADR-018 | Accepted — presentation policy; UI implementation pending                                             | [User-facing provenance, attribution and rights-status presentation](ADR-018-user-facing-provenance-and-attribution-presentation.md) |
| ADR-019 | Decided in direction 2026-12-08 — design notes outstanding for retention (hard delete) and conflicts  | [Offline sync data lifecycle and conflict policy](ADR-019-offline-sync-data-lifecycle-and-conflict-policy.md)                        |
| ADR-020 | Accepted 2026-12-08 — base-version design for hard delete and note conflicts; step 1 of 4 in progress | [Offline sync base-version design](ADR-020-offline-sync-base-version-design.md)                                                      |
| ADR-021 | Accepted — implemented | [Material language for the reader shell](ADR-021-material-language-for-the-reader-shell.md) |
| ADR-022 | Accepted — all-on enablement; rights recorded/credited, not a runtime gate | [All-on enablement policy and rights non-gating](ADR-022-all-on-enablement-and-rights-non-gating.md) |
| ADR-023 | Accepted — live only after owner steps | [Approval-gated production-only CD (no staging, amended 2026-12-28), migrations from CI](ADR-023-approval-gated-cd-and-delivery-pipeline.md) |
| ADR-024 | Accepted | [Service-role key blast radius — one sanctioned operation](ADR-024-service-role-blast-radius.md) |
| ADR-025 | Accepted — edge rules owner-pending | [Edge security — layered rate limiting, CSP form-action](ADR-025-edge-security-rate-limiting-and-csp.md) |
| ADR-026 | Accepted — Sentry live only after owner DSN | [Observability — structured logs, env-gated Sentry, health probe](ADR-026-observability-sentry-and-structured-logs.md) |
| ADR-027 | Accepted | [Incremental cache stays static read-only until a freshness trigger](ADR-027-incremental-cache-static-read-only.md) |
| ADR-028 | Accepted | [Collapse stub packages; three leaf packages with lint-enforced boundaries](ADR-028-package-boundaries-collapse-stubs.md) |
| ADR-029 | Accepted | [Offline sync scope freeze; reading history and learning plans stay online-only](ADR-029-offline-sync-scope-freeze.md) |
| ADR-030 | Accepted | [Data-driven catalogue and i18n foundation; #81/#84 stay open](ADR-030-data-driven-catalogue-and-i18n-foundation.md) |
| ADR-031 | Accepted | [Type ratchets (strict-plus) and axe expansion; #35 stays open](ADR-031-type-ratchets-and-axe-expansion.md) |

Current implementation note (2026-12-19): under ADR-022 every optional capability is enabled in code except social OAuth (separate approval); enabled is not Ready for release. Quran source rights are recorded as provenance with visible credit and are not a runtime gate (availability comes from the flags); unknown rights status is stated honestly and no clearance is claimed. Signed-in export/deletion remain privacy safeguards. See the [feature inventory](../feature-flags.md) and ADR-005's implementation observation; this does not change ADR-005's Proposed status.

## Original decision register (historical summaries)

## ADR-001: Public Quran access; accounts only for personalization

- Status: Accepted
- Decision: Reading the Quran and core public reading tools must not require authentication. Sign-in gates account-backed personalization and synchronization only.
- Rationale: Preserve frictionless access and avoid making religious content dependent on account creation.
- Consequences: Public routes and content delivery must work without a Supabase session. Account checks belong around personal-data actions, not around the reader shell.

## ADR-002: Version-controlled canonical content; Supabase for personal data

- Status: Accepted as the initial direction
- Decision: Curated Quran text and public reference metadata are versioned and validated as content. Supabase stores user-owned data and authentication state.
- Rationale: Keep canonical content reviewable, traceable and independent of account lifecycle; apply database authorization to personal records.
- Consequences: Every content dataset needs provenance and licensing metadata. User tables require RLS and ownership tests.

## ADR-003: Keep OpenNext for the MVP; defer vinext migration

- Status: Accepted — owner-approved 2026-12-05; compatibility verification pending.
- Decision: Keep the existing OpenNext adapter for the MVP. Reconsider vinext only if a representative compatibility spike demonstrates a clear material advantage without unacceptable gaps or migration risk.
- Rationale: This is an existing OpenNext application; Cloudflare's vinext recommendation is for new projects and vinext is beta. Avoid unnecessary migration risk before the MVP.
- Consequences: Keep adapter-specific code isolated. Complete the compatibility and operational checks in #105 before production go-live; acceptance of the direction is not proof those tests passed.

## ADR-004: Record material technical and product decisions as ADRs

- Status: Accepted
- Decision: Every material architectural, data, security, platform, or product-scope decision must be recorded in this directory before or alongside the implementation that depends on it. Each ADR must include a stable identifier, title, status, context, decision, alternatives considered, rationale, consequences, and links to related issues/PRs.
- Status lifecycle: Proposed, Accepted, Superseded, or Rejected. A proposal is not an implementation instruction until accepted.
- Amendments: Do not silently rewrite an accepted decision. Create a superseding ADR and link the prior record.
- Traceability: PRs that implement or change a decision link the relevant ADR; ADRs link the issue/PR that motivated or implemented them.
- Rationale: Keep decisions reviewable, prevent undocumented architectural drift, and preserve why a choice was made.
- Consequences: Update affected architecture, product-scope, and roadmap documents when an accepted decision changes the current system. Record small reversible implementation details in code/PR descriptions rather than creating noisy ADRs.

## ADR-005: Build-time central configuration; runtime flag source deferred

- Status: Proposed
- Context: Flags were scattered across env reads with no shared site identity or navigation config, and the launch constraints (`docs/product-scope.md`) rule out paid flag or admin infrastructure. Issue #20 asks for centralised branding and feature controls; issue #29 implements the first step.
- Decision: Keep identity, navigation and flags in version-controlled typed modules (`apps/web/src/lib/site-config.ts`, `apps/web/src/lib/features.ts`) with flags set as booleans in code (`featureConfig`), not environment variables (amended 2026-12-13). Core reading, Arabic text and legal pages are protected capabilities, not flags. New public pages default off until they ship (amended by ADR-022: current optional capabilities are enabled by owner decision; a new flag's starting value is an explicit recorded decision). Changing a flag is a code change and ships with the next deploy.
- Alternatives considered: (1) Supabase table read at runtime: adds a Supabase dependency to public reading, which ADR-001 forbids, and needs an admin authorization model. (2) Cloudflare KV: no rebuild needed, but needs an admin write path, audit history and safe defaults. (3) Paid flag SaaS: excluded by launch cost constraints.
- Rationale: Simplest option that meets launch needs, keeps guest reading independent of Supabase and avoids new attack surface.
- Consequences: No instant kill-switch; use a redeploy or rollback. Revisit a Cloudflare KV-backed read-only override only if redeploy latency becomes a real operational problem, behind authenticated admin access with audit history.
- Related: #20, #29.

## ADR-006: Voluntary support via third-party links; no in-app payments

- Status: Proposed (requires the product owner's acceptance before the page is enabled)
- Context: `docs/product-scope.md` defers subscriptions and ads and requires a near-zero recurring cost at launch. The project still has real costs (domain registration, possible future hosting upgrades, content review) and wants a transparent way to accept voluntary support. Issue #31.
- Decision: Provide an optional `/sponsor` page (behind `pageSponsor`; enabled under ADR-022 while this ADR remains Proposed) that explains costs without publishing figures the owner has not confirmed, lists voluntary support links to third-party pages from `apps/web/src/lib/support-config.ts` (absolute https only), and names supporters only with their permission. The app does not collect, process or store payment data.
- Alternatives considered: (1) In-app payments or subscriptions: adds payment-data and compliance burden and conflicts with the deferred scope. (2) Ads or sponsored content: rejected by product scope and unsuitable for Quran reading. (3) No support page: leaves costs unexplained.
- Rationale: Lowest risk and effort; keeps Quran access independent of support (ADR-001).
- Consequences: Choice of donation provider, any tax or legal-entity implications and acceptance wording are the owner's decision and need review. Update the Privacy Policy if a provider is linked. Supersede this ADR if in-app payments are ever introduced.
- Related: #31, #20.

## ADR-007: Learning-first product identity; Qira'at as future exploration

- Status: Accepted
- Date: 2026-12-05
- Context: The product had overlapping descriptions spanning Quran reading, translation/study, beginner Arabic learning, memorization and Qira'at. Without a primary identity, roadmap priorities and issue scope could expand into a broad Quran utility suite or specialist recitation product before the beginner learner journey is validated.
- Decision: QiraatHub's primary identity is a **Quran reading and learning platform**. Its central learning direction is to help learners progress from Arabic-script foundations toward reading the Quran with confidence and understanding. The reader remains directly accessible to experienced readers. Learning onboarding is optional and skippable. **Qira'at is an exploratory future specialist module**, not a core launch pillar or dependency for the beginner pathway.
- Alternatives considered: (1) General all-in-one Quran platform with equal priority for reading, study, memorization and utilities; (2) recitation/Qira'at-first product; (3) learning-first product with specialist Qira'at exploration deferred. Option 3 was selected to establish a clear primary user outcome and protect launch focus.
- Rationale: The product should address the barrier faced by people who do not yet read Arabic while remaining useful as a Quran reader. A focused learning journey creates a clearer product purpose than attempting to match every capability across established platforms. Specialist Qira'at requires distinct subject-matter expertise, terminology, provenance and review and should not dilute the first learning release.
- Consequences: Product scope and roadmap prioritize learner research, educator-reviewed curriculum, beginner progression, guided practice and guest access. Memorization is evaluated as a later extension, not assumed to be an MVP commitment. Recitation/audio can support reading practice but must not be described as Qira'at instruction or automated Tajweed assessment. A future Qira'at module requires a separate discovery and decision. Optional features remain independently controllable under ADR-005 and #20.
- Safeguards: The Quran reader remains guest-accessible; onboarding never blocks reading; Arabic Quran text remains canonical and unmodified; lesson content requires qualified review; content/audio rights remain release gates.
- Related: #17, #18, #19, #20, #9, #13, #14, #12.

## ADR-008: Phase-based product roadmap and issue governance

- Status: Accepted
- Date: 2026-12-05
- Decision: Use master roadmap issue #64, phase epics #65–#72, child issues and docs/PRODUCT_ROADMAP.md. Every capability has an explicit status and every implementation ticket has dependencies, acceptance criteria and evidence. Actual GitHub Milestones/Projects must mirror the phase structure; the issue hierarchy does not create those resources.
- Record: [ADR-008](ADR-008-phase-based-roadmap-governance.md)

## ADR-009: MVP-first release milestone and no developer-tools product scope

- Status: Accepted
- Date: 2026-12-05
- Decision: The first release milestone is MVP (#93); phases remain long-term workstreams. QiraatHub will not build developer-facing tools or a developer platform. Internal third-party API use remains an implementation detail subject to review.
- Record: [ADR-009](ADR-009-mvp-first-and-no-developer-tools.md)

## ADR-010: Evidence-based feature readiness and milestone-controlled enablement

- Status: Accepted
- Date: 2026-12-05
- Decision: Production features are enabled only after evidence-based readiness checks and explicit association with an approved release milestone. Closing an implementation issue alone does not authorize enablement. Incomplete or unverified features remain off. Core guest Quran reading is protected; optional capabilities are independently flag-controlled.
- Record: [ADR-010](ADR-010-feature-readiness-and-milestone-release-gates.md)

## ADR-011: Central product identity and renameability

- Status: Accepted
- Date: 2026-12-05
- Decision: Keep public product identity and canonical domain in one typed configuration source consumed by application UI and generated metadata. Keep legal entity identity separate. Technical package/repository identifiers are not brand strings and are not automatically renamed.
- Record: [ADR-011](ADR-011-central-product-identity-and-renameability.md)

## ADR-012: Supabase Free Tier platform boundary and operating model

- Status: Accepted
- Date: 2026-12-05
- Owner decision: Accepted on 2026-12-05. The owner accepts Free-tier project pausing, manual backups and no-SLA availability limitations for the initial public release; operational mitigations and launch gates remain mandatory.
- Decision: Use Supabase Free as the initial target for identity and minimal private account-data synchronization. Keep Quran content and guest reading outside Supabase runtime dependencies. Use IndexedDB for local-first state and bounded authenticated sync. Do not enable Storage, Realtime, Edge Functions or direct Postgres connectivity by default.
- Record: [ADR-012](ADR-012-supabase-free-tier-platform-boundary.md)
- Architecture: [Supabase Free Tier architecture](../architecture/supabase-free-tier.md)
- Tracking: #103 (master), #64, #65, #73, #93 and #94.

## ADR-013: Supabase CLI-managed local development containers

- Status: Accepted
- Date: 2026-12-05
- Decision: Use Docker Desktop (or a Docker API-compatible runtime) with the project-scoped Supabase CLI to manage local Supabase containers. Run the Next.js app on the host with Bun during normal development. Do not maintain a parallel Compose definition for Supabase services; defer a custom web Dockerfile/Compose service until a concrete need is demonstrated.
- Rationale: Reuse the committed Supabase configuration, migrations and pgTAP suites; reduce duplicated service configuration; preserve fast hot reload and host-reachable local API URLs; keep local development independent of hosted projects.
- Consequences: Developers need Docker running to start local Supabase, but can run the public Quran reader without Supabase. Local credentials come only from CLI status output and stay in `apps/web/.env.local`. Local reset/test scripts explicitly target the local stack. CLI upgrades require a deliberate version and lockfile update.
- Related: #104, #65, #64, #103.

## ADR-015: Strict canonical Quran corpus validation

- Status: Accepted — validation strategy; exact reference identity remains a prerequisite.
- Date: 2026-12-05
- Decision: Validate canonical Arabic Quran text and all selected companion resources against independently pinned reference manifests; make deterministic, read-only validation a required CI and release gate. Rights and scholarly review remain separate.
- Record: [ADR-015](ADR-015-strict-canonical-quran-corpus-validation.md)
- Specification: [Quran corpus validation standard](../QURAN_CORPUS_VALIDATION.md)
- Tracking: #13, #9 and #94.
  \n\n## ADR-016: Independent language preferences and Profile persistence\n\n- Status: Accepted — product preference contract; implementation and schema verification remain pending.\n- Date: 2026-12-05\n- Decision: Interface locale, exact Quran translation resource, exact transliteration resource/visibility, and learning language are independent preferences. Authenticated Profile values persist across devices and override locale suggestions; guest preferences persist locally and merge only into unset Profile fields. Country is never a language preference.\n- Record: [ADR-016](ADR-016-independent-language-preferences.md)\n

## ADR-017: Product-owner acceptance of audited MVP content sources

- Status: Accepted — owner source acceptance; legal/content verification remains separate.
- Date: 2026-12-05
- Decision: Proceed with all resources in the provenance audit for MVP engineering, including QUL resources and non-QUL Juz boundaries. This is not third-party rights clearance, scholarly approval or release readiness.
- Record: [ADR-017](ADR-017-product-owner-acceptance-of-audited-mvp-content-sources.md)

## ADR-018: User-facing provenance, attribution and rights-status presentation

- Status: Accepted — presentation policy; UI implementation and verification pending.
- Date: 2026-12-05
- Decision: Keep internal unknown/unreviewed rights states out of ordinary learner UI. Present purposeful, accurate attribution and all legally required notices; unresolved intended-use permissions remain a release blocker for the affected resource/use.
- Record: [ADR-018](ADR-018-user-facing-provenance-and-attribution-presentation.md)

## ADR-019: Offline sync data lifecycle and conflict policy

- Status: Decided in direction on 2026-12-08, design notes outstanding. Decided and implemented: decision 2 (clamp future client timestamps on the server, 5 minute tolerance) and the sign-out part of decision 3 (clear local data when nothing is pending; otherwise offer sync, keep or discard; offline with pending changes keeps them and tells the user). Decided in direction, **not yet implementable**: decision 1 (hard delete at once; the resurrection rule needs a design note), decision 4 (keep both copies of conflicting notes; quarantine rejected operations; needs a design note) and the account-deletion part of decision 3 (wait for the phase 4 session check).
- Date: 2026-12-08
- Summary: Options and recommendations for four open policy questions in #11: tombstone retention and compaction, client clock trust, pending changes on sign-out and account deletion, and which conflicts need user intervention. No numeric values are proposed.
- Record: [ADR-019](ADR-019-offline-sync-data-lifecycle-and-conflict-policy.md)

## ADR-020: Offline sync base-version design

- Status: Accepted on 2026-12-08, staged in four steps (step 1 in progress; the one-off tombstone removal and the notice wording remain the owner's). Date: 2026-12-08
- Summary: One mechanism (each queued edit records the server version it was based on) for the two things ADR-019 left open: stopping hard-deleted records from being recreated by an older queued write, and keeping both versions of a conflicting note. Compares four options, recommends the base-version check, stages it in four small steps and states the residual risks.
- Record: [ADR-020](ADR-020-offline-sync-base-version-design.md)

## ADR-022: All-on enablement; rights recorded and credited, not a runtime gate

- Status: Accepted (2026-12-19; formalizes the 2026-12-14 owner decision)
- Decision: Every optional capability is enabled in code except social OAuth, which needs separate approval. Enabled is not Ready for release; readiness evidence keeps being tracked honestly. Content rights are recorded per resource and credited, unknown status stated, no clearance claimed, and rights are not a runtime gate. ADR-017's acceptance-≠-clearance boundary is preserved; #9/#74/#93/#94 gates remain for go-live claims. Any flag flip updates the readiness record in the same commit, enforced by a snapshot test.
- Record: [ADR-022](ADR-022-all-on-enablement-and-rights-non-gating.md)

## ADR-023: Approval-gated production-only CD (no staging, amended 2026-12-28), migrations from CI

- Status: Accepted (2026-12-19, Phase 1; live only after the owner steps in `docs/DEPLOYMENT.md`)
- Decision: Merge to `main` deploys to a free-tier staging Worker + staging Supabase after CI/RLS gates and smoke checks; production requires manual approval in the GitHub `production` environment until two clean weeks. Migrations deploy from CI under the expand/contract rule. Format/lint/coverage/migration-date/version gates are enforced through the script entry points existing CI runs; CodeQL needs its workflow file pasted by the owner (integration cannot write workflow files). Root `package.json` is the single version source.
- Record: [ADR-023](ADR-023-approval-gated-cd-and-delivery-pipeline.md)
