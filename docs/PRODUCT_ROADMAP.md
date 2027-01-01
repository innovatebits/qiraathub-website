# QiraatHub Product Roadmap

**Last reviewed:** 2026-12-29  
**Primary identity:** Guest-first Quran reader (Quran.com-parity on QUL data)  
**Qira'at:** Future specialist exploration; not a launch pillar  
**Roadmap owner:** Product owner

This document is the product-level roadmap source of truth. GitHub issue #64 is the master index; MVP scope is tracked by #93 and recorded in [MVP_SCOPE.md](MVP_SCOPE.md); phase epics #65–#72 contain the longer-term workstreams and child tickets. Product scope remains in product-scope.md; this roadmap describes sequencing and delivery gates.

## 1. Product direction

**Direction update (2026-12-13, recorded 2026-12-29):** QiraatHub is a
Quran.com-parity reader on QUL data. The learning-first scope (ADR-007) is
retired; the learning-first issues were closed as not planned. Existing
learning surfaces in code are supporting features, not a product pillar, and
an educator-reviewed beginner pathway is not a commitment unless the owner
reopens it with a new ADR. Guest-first reading, ADR-022 all-on enablement
(enabled is not Ready for release) and recorded, largely unreviewed content
rights are unchanged.

QiraatHub lets anyone read, search, listen to and understand the Quran without an account, with optional account-backed bookmarks, notes and progress.

The roadmap is reader-first: parity of reading experience, not a commitment to copy every capability in Quran.com, Tarteel, Tanzil, Alislam or QuranCentral, and no code, copy or assets are copied from them. QiraatHub is not a developer-tools product: public APIs/SDKs, developer portals, API marketplaces, developer consoles and developer sample apps are explicitly out of scope. Third-party APIs may be consumed internally when appropriate.

Qira'at is future specialist exploration only. Reciter selection/audio playback is not Qira'at education. Memorization, Hifz/SM-2, AI recitation grading, automated Tajweed assessment, broad LMS/classroom, social networking, prayer times, Qibla, adhkar, hadith, subscriptions and ads are not committed initial scope.

## 2. Roadmap hierarchy and working rules

- **Master roadmap:** #64
- **Phase epics:** #65–#72
- **Existing feature/quality issues:** preserve and place into the phase where they belong; do not create duplicates.
- **Child issues:** each should represent one reviewable outcome and contain dependencies, acceptance criteria, test evidence and flag behavior.
- **ADRs:** required for material product, architecture, content, privacy, data, provider or scope decisions.
- **No implementation before readiness:** requirements, user need, educator/legal review (where applicable), design, rights, architecture and acceptance criteria must be approved first.
- **Issue completion is evidence-based:** code merged is not sufficient if rights, accessibility, QA, deployment or operational evidence is missing.

### Status vocabulary

| Status | Meaning |
|---|---|
| Implemented and verified | Present on current main and supported by relevant tests/release evidence |
| Implemented; release clearance pending | Technically present, but rights, legal, editorial or operational approval remains unresolved |
| Needs validation | Existing capability or requirement has not been adequately verified |
| Planned | Approved direction, not yet implemented |
| Deferred | Explicitly not part of current release sequence |
| Future exploration | Discovery only; no delivery commitment |

The README and implementation roadmap describe substantial existing functionality. Do not assume that README statements alone prove implementation or release readiness. Issue #73 is the authoritative capability audit against current main; its evidence record is [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md).

## 3. Release milestone and product phases

The first actual GitHub release milestone is **MVP**, defined in issue #93 and recorded in [MVP_SCOPE.md](MVP_SCOPE.md). MVP is a release slice drawn from the foundations and reader workstreams—not a synonym for all of Phase 0 or Phase 1, and not the same thing as a phase epic. The selected child tickets are associated with the repository's `MVP` milestone while retaining their phase parent links.

The phase epics below are long-term workstreams, not separate release milestones. Phase numbering is a sequence, not a calendar promise. Do not create phase-specific GitHub Milestones unless the product owner later chooses that release model.

## MVP release milestone

The repository's first GitHub release milestone is **MVP**. Its scope and release gate are defined by issue #93 and recorded in [MVP_SCOPE.md](MVP_SCOPE.md). The phase epics (#65–#71) remain the long-term product workstreams; they are not themselves the release milestone structure.

MVP draws a deliberately limited set of deliverables from:
- Phase 0 foundations (#65): only the trust, security, accessibility and operational controls required for a safe first release.
- Phase 1 reader (#66): essential guest-first Quran reading, navigation, selected translations, core search/audio and dependable PWA behavior.

Phase 2 and Phase 4 capabilities enter MVP only when explicitly selected in #93; advanced study, synchronized progress and deeper extensions are not assumed. #73 completed the required current-state audit in [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md) before new implementation tickets are created.

**MVP promise:** a visitor can read, search, listen to and understand the Quran without signing in, with optional account-backed bookmarks, notes and progress. **MVP exit declared 2027-01-01 as v1.0.0 (#93, owner decision), with the nine named #74 gate exceptions carried forward; no capability promoted to Ready for release, content rights not cleared.**

**MVP non-goals:** developer-facing tools or products (public APIs/SDKs, developer portal, API marketplace, developer console, sample developer apps), specialist Qira'at education, page-accurate 604-page Mushaf rendering, advanced Hifz/SM-2, AI recitation/Tajweed grading, broad LMS/classroom, social features and unrelated Islamic utilities.

The MVP issue set is listed in #93 and [MVP_SCOPE.md](MVP_SCOPE.md). Its selected child issues are placed in the GitHub `MVP` milestone while retaining their phase parent links. Do not create a separate milestone for every phase unless the owner later requests that release model.



### Phase 0 — Product governance, security, content trust and release readiness
**Epic:** #65  
**Outcome:** Establish trustworthy content, secure personal data, accessible experiences and operational release controls.

Existing issues:
- #9 — content licensing and attribution.
- #10 — authentication, authorization and RLS.
- #13 — Quran corpus integrity and import validation.
- #35 — accessibility audit.
- #36 — monitoring and uptime.
- #39 — E2E and Lighthouse/performance budgets.
- #40 — public site essentials.

New issues:
- #73 — capability inventory and requirement traceability.
- #74 — production release readiness and go-live checklist.
- #75 — backup, restore and disaster recovery.
- #76 — content publishing, editorial review and correction workflow.
- #77 — child safeguarding, learner privacy and age-appropriate requirements.
- #92 — production edge security controls and rate limiting.
- #95 — central product identity, canonical domain and renameability.

**Exit gate:** all production-enabled resources have evidence-backed rights and attribution; canonical corpus checks pass; RLS/account lifecycle is verified; critical accessibility/privacy/security issues are addressed; monitoring, rollback and restore procedures are tested; launch blockers are transparent.

### Phase 1 — Reliable public Quran reader
**Epic:** #66  
**Outcome:** A dependable, responsive, accessible reader available without sign-in.

Existing issues:
- #11 — offline reading, caching and sync validation.
- #12 — 604-page Mushaf fidelity investigation (deferred; not a release dependency).
- #14 — search and recitation experience.
- #17 — locale-aware reader setup.
- #13 and #35 — Phase 0/cross-cutting gates.

New issues:
- #78 — reader capability and acceptance audit.
- #79 — PWA installation, update and offline lifecycle.
- #96 — reading preferences and Quran page appearance (Phase 1 enhancement; MVP inclusion only for the minimum subset explicitly selected in #93).

**Capability scope:** Surah/ayah/Juz navigation; Arabic rendering and diacritics; supported layouts; essential reader settings; translation/transliteration controls; search/audio behavior; responsive/mobile/desktop use; direct reader entry; guest access.

**Exit gate:** reader journeys pass signed-out and accessibility testing; corpus is validated; offline behavior is predictable and rights-aware; no unsupported claim of page-accurate Mushaf rendering.

### Phase 2 — Language, understanding and reader study capabilities
**Epic:** #67  
**Outcome:** A clear and rights-cleared way to read with translation and access focused study/context tools.

Existing issues:
- #9 — rights and attribution.
- #14 — search/audio.
- #17 — translation setup.

New issues:
- #80 — Study Mode and verse-context requirements.
- #81 — translation catalogue, language metadata and rights governance.
- #84 — interface localization and multilingual UX.

**Capability candidates to evaluate:** translation reading mode and comparison; transliteration; word-by-word meanings; vocabulary; tafsir/context; Arabic/translation search; audio alignment; reader-to-study navigation. These are not all automatically approved just because a competitor offers them.

**Exit gate:** each capability has a user need, source, rights status, subject-matter review and explicit guest/account behavior. Quran text, translation, transliteration, gloss and tafsir are clearly distinguished. Language choice is user-controlled.

### Phases 3-5 — Retired learning workstreams

Epics #68, #69 and #70 and their child issues (#18, #19, #60-#63, #82, #83,
#85-#87, #89, #90) were closed as not planned on 2026-12-13 when the
learning-first scope was retired. They are not active phases and must not be
cited as dependencies. Personal continuity that exists in code (bookmarks,
notes, reading progress, learning plans) is governed by #88 and ADR-029, not
by a learning phase. Phase numbering is retained so existing references do
not break.

### Phase 6 — Operations, community and sustainability
**Epic:** #71  
**Outcome:** Responsible ongoing operation of a free-first initiative.

Existing issues:
- #40 — public-site essentials.
- #58 — volunteer programme.
- #59 — sponsorship, patronage and partnership programme.
- #36 — monitoring and uptime.

New issue:
- #91 — support, feedback, incident and content-correction operations.

**Exit gate:** volunteer roles have real coordinators and safeguards; sponsorship has a confirmed receiving entity and legal/accounting review; support and incident processes have accountable owners; public claims reflect actual capacity and legal status.

### Future exploration — Specialist Qira'at
**Epic:** #72  
**Outcome:** A specialist discovery report only when there is a demonstrated need and qualified capacity.

No launch date or implementation commitment. Any future scope needs precise terminology, qualified specialist review, content provenance/rights, user research and a separate ADR.

## 4. Cross-cutting quality gates

These apply to every phase and must not be treated as a one-time checklist:

- Quran text integrity, provenance and immutable canonical source.
- Resource-specific rights for display, redistribution, offline caching and commercial use.
- Guest-first public reader and public learning.
- Arabic/RTL, keyboard, screen reader, contrast, zoom, reduced motion and mobile usability.
- Security, privacy, RLS, secrets handling and data minimization.
- Feature flags: independently hide optional features and enforce disabled behavior server-side; flags are not authorization.
- Performance, E2E, browser/device coverage and regression tests.
- Monitoring, backup, restore, rollback and incident response.
- Documentation, ADR and changelog updates for material changes.
- No claims of educational mastery, Tajweed correctness or religious authority without suitable validation.

## 5. Existing issue placement

| Issue | Phase | Treatment |
|---|---|---|
| #9 Rights and attribution | 0 / all phases | Release gate for every resource |
| #10 Auth, authorization and RLS | 0 / 4 | Security baseline and sync gate |
| #11 Offline and synchronization | 1 / 4 | Verify existing implementation and personal-data isolation |
| #12 604-page Mushaf | Deferred | Separate fidelity investigation; not MVP dependency |
| #13 Quran corpus integrity | 0 / 1 | Canonical content release gate |
| #14 Search and recitation | 1 / 2 | Reader quality, not Qira'at curriculum |
| #17 Locale-aware setup | 1 / 2 | User choice overrides locale suggestion |
| #18 Learning experience | Closed | Not planned (2026-12-13 direction change) |
| #19 Beginner pathway | Closed | Not planned (2026-12-13 direction change) |
| #20 Phased delivery/configuration | Governance | Links and controls the whole roadmap |
| #35 Accessibility | All phases | Cross-cutting |
| #36 Monitoring/uptime | 0 / 6 | Production operations |
| #39 E2E/performance | All phases | Cross-cutting |
| #40 Public-site essentials | 0 / 6 | Reconcile checklist with actual child issue states |
| #58 Volunteer programme | 6 | Governance before opening roles |
| #59 Sponsorship programme | 6 | Receiving-entity/legal decision before fundraising |
| #60–#63 Learning discovery/progress | 3 / 4 | Existing learning follow-ups |

## 6. Product capabilities that must not fall through the gaps

Issue #73 must verify each item against current main, then assign a status and issue:

- Reader navigation, reading layouts, display settings and deep links.
- Translation catalogue, translation reading mode, transliteration and language fallback.
- Arabic, translation and transliteration search; audio controls and alignment.
- Study Mode, ayah context, word-level interaction, vocabulary, tafsir and comparison.
- Local progress, account sync, bookmarks, notes, preferences, export and deletion.
- PWA install/update, offline states and resource-specific cache behavior.
- Feature flag coverage, disabled route/server behavior and protected core reader.
- Localization, RTL/LTR mixed content and regional terminology.
- Privacy, safeguarding, accessibility, support, reporting and content correction.
- CI, performance, monitoring, backups, deployment, rollback and recovery.

## 7. Release sequencing and dependency rules

1. Complete #73 capability audit before creating duplicate implementation tickets or declaring features complete.
2. Resolve Phase 0 release blockers for any capability intended for production.
3. Validate reader capabilities in Phase 1; do not wait for the deferred 604-page Mushaf investigation.
4. Define and clear language/study resources in Phase 2.
5. Phases 3-5 learning workstreams are retired (closed not planned, 2026-12-13); do not sequence work behind them.
6. Run Phase 6 operating processes continuously; do not treat volunteer or sponsorship pages as proof of an operating programme.

Phases can overlap when dependencies allow, but downstream implementation tickets remain blocked until their upstream approval criteria are met.

## 8. GitHub organization

Use #64 as the master index, #93 as the MVP release-scope parent, and #65–#72 as phase epics. Add each child issue to its parent using GitHub issue relationships or explicit parent links. The existing **MVP** GitHub Milestone is the first release boundary; do not create phase-specific GitHub Milestones unless the product owner later asks for them. Assign only the selected MVP delivery tickets and release gates to MVP; keep long-running phase epics and future-phase work as workstream/parent issues. Use the GitHub Project for status, priority, owner, dependency and roadmap views.

The MVP GitHub Milestone is the first release milestone. On 2026-12-06 the existing milestone was verified, renamed from `Milestone 1 - MVP` to `MVP`, given no due date, and populated with the #93-selected tickets. The exact acceptance set and exclusions are recorded in [MVP_SCOPE.md](MVP_SCOPE.md); feature readiness remains governed by #94 and go-live by #74. Do not create a duplicate milestone or assign whole phase epics. GitHub Project views remain a separate planning surface.

## 9. Planning completion checklist

- [x] #73 verified every existing capability on current main in [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md).
- [ ] Every planned capability has a phase and issue.
- [ ] Every issue has a parent, dependencies, acceptance criteria and test evidence.
- [x] Existing GitHub `MVP` milestone contains the selected delivery tickets and release gates listed in #93 and [MVP_SCOPE.md](MVP_SCOPE.md), including #94, #111 and #112; no duplicate MVP milestone was created.
- [ ] Future Qira'at remains uncommitted and outside MVP.
- [ ] GitHub Project views show phase, status, priority, owner and dependencies.
- [ ] Product scope, architecture, ADR index and README agree with this roadmap.
- [ ] No implementation begins until the relevant discovery and readiness gates are approved.


## 10. Explicit product exclusion: developer tools

QiraatHub is a reader-facing Quran product, not a developer platform. Do not create product roadmap tickets for a public Quran API, API key management, SDKs, developer portal, API marketplace, developer console, API documentation site as a product, developer sample applications or third-party developer onboarding. Internal API consumption/integration may be used as an implementation detail, subject to rights, reliability, privacy and cost review. Reconsider this boundary only through an explicit product decision and ADR.


## 11. Feature readiness and milestone release control

Issue #94 is the mandatory operational gate for feature enablement. A feature is not production-ready merely because its code exists or its implementation issue is closed. The operational record and issue/PR templates are in [FEATURE_READINESS.md](FEATURE_READINESS.md).

Use this lifecycle for every user-facing capability: **Not started → In progress → Implemented, not verified → Ready for release → Released**, with **Disabled/rolled back** and **Deprecated** as explicit states. Anything before Ready for release remains off in production.

Before a feature is enabled:
- Its exact scope and supported audience are documented.
- Its acceptance criteria pass and evidence is linked (PR, CI, E2E, accessibility, security and specialist/content review as applicable).
- All required dependencies are already released and compatible, or are included in the same release milestone and verified together.
- Its flag defaults safely and both enabled and disabled behavior are tested at UI, route and server/data boundaries as applicable.
- Loading, empty, error, offline and unavailable states are handled without misleading users.
- Rights, educator approval, privacy, child safeguarding and security gates pass wherever relevant.
- The release record lists enabled features, disabled/deferred features, known limitations and rollback steps.

**Milestone rule:** every production feature must be assigned to the GitHub release milestone that authorizes it, or explicitly identified as a previously released dependency. Phase-epic membership alone does not authorize release. For MVP, #93 is the scope authority and #94 is the readiness authority. Later-phase features remain disabled until their own release milestone and readiness gate are approved.

**Protected capability:** core guest Quran reading is always available and must not be hidden behind sign-in or an optional feature flag. Optional modules must be independently disableable without breaking the reader.

Issue #73 recorded each capability's implementation status, target milestone, parent epic, feature flag, dependencies and evidence in [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md). Issue #74 must include the final feature enablement review, go/no-go decision and rollback verification.

## 12. Brand identity and future renameability

Issue #20 governs centralized product configuration. Issue #95 is the concrete audit and implementation ticket. The current default branch already has `apps/web/src/lib/site/site-config.ts`, which supplies the display name, short name, descriptions and default URL to the root layout and PWA manifest. This is a useful foundation, but not proof that every user-facing name/domain occurrence is centralized: project email domains in `legal-config.ts` and domain text in `support-config.ts` remain separate literals and the full source audit is still required.

The target is one typed public brand identity source for display name, short/PWA name, descriptions, canonical origin/domain, metadata and purpose-specific contact addresses. Legal operator/entity identity remains separate. Keep package/workspace names, repository paths, import aliases, environment-variable prefixes and other technical identifiers stable unless a separate migration decision is approved. #95 must add tests/CI protection and a practical rename runbook covering external services (DNS, email, OAuth redirects, Cloudflare, Supabase, assets and legal review).


## 13. Reconciled issue inventory and post-MVP candidates (2026-12-05)

The master issue #64 is the top-level index. The following corrections are deliberate and must remain consistent across GitHub issues, this document and the phase epics:

- **#85 and the other learning issues are closed not planned** (2026-12-13 direction change) and are not in MVP.
- **#95 belongs to Phase 0 (#65)** and is an MVP foundation prerequisite for central public identity and domain renameability.
- **#96 belongs to Phase 1 (#66)** as the reader appearance/preferences enhancement. It is not automatically an MVP deliverable; only the minimum reader settings required by the MVP scope may be included if explicitly selected in #93.
- **#97 (guest-accessible prayer times)** and **#98 (Islamic calendar, occasions and Ramadan)** are post-MVP candidates. They are not assigned to Phases 0–6 and are excluded from MVP. Any future phase placement requires an explicit product decision, parent relationship, scope review and #94 release-readiness approval.
- **#12 (604-page Mushaf fidelity)** remains deferred and is not a dependency for the MVP reader.
- **#86/#87/#89/#90** are closed not planned with the retired learning workstreams.

### Post-MVP candidate register

| Issue | Candidate | Current boundary |
|---|---|---|
| #97 | Guest-accessible prayer times | Post-MVP; no sign-in; independent flag; ₹0 mandatory incremental launch cost; no precise location persistence/server dependency |
| #98 | Islamic calendar, occasions and Ramadan | Post-MVP; guest-accessible; regional/date-convention distinctions and qualified content review required |
| #12 | Page-accurate 604-page Mushaf fidelity | Deferred investigation; not an MVP prerequisite |
| #86 | Guest/local learning progress | Closed not planned |
| #87 | Synchronized learning progress | Closed not planned |
| #89 | Memorization/revision research | Closed not planned |
| #90 | Advanced study evaluation | Closed not planned |
| #72 | Specialist Qira'at | Future exploration only |

Do not place prayer times or calendar into an existing phase merely because they are Islamic utilities. Keep their independent post-MVP decisions visible until the product owner explicitly approves a phase and release boundary.


## Repository-wide alignment and current follow-ups (2026-12-05)

The following cross-cutting work was added after the initial phase inventory. GitHub issue #64 remains the master traceability index; #111 coordinates the repository-wide consistency audit.

- #103 — Supabase Free Tier master architecture and operating model (Phase 0 / #65).
- #104 — Docker-based local development with Supabase CLI (Phase 0 / #65).
- #105 — Cloudflare Free Tier architecture and operational verification (Phase 0 / #65).
- #106 — GA4 privacy/consent review; optional, not an MVP dependency.
- #107 — AdSense assessment; Phase 6/post-MVP only and excluded from MVP.
- #108 — Just-in-time browser permissions and privacy controls (Phase 0 cross-cutting; #74 release gate).
- #109 — Branded error pages and graceful recovery (public-site shell #40; quality #35/#39).
- #110 — Guest-first homepage redesign (closed; no implied MVP scope expansion).
- #111 — Repository-wide code, issue, documentation, ADR and decision-log reconciliation.
- #112 — Safe defaults for optional feature flags and rights-gated capabilities (#20/#73/#94).

### Current source-audit caveats

- The homepage quick-recitation panel appears when the `audio` flag is enabled (ADR-022); rights status is recorded, not a runtime gate.
- Optional capability flags are enabled in code per ADR-022 (39 of 42 `true`; social OAuth `false`); content rights are recorded honestly and are not a runtime gate. #112 documents the audit; do not equate an enabled flag with release readiness.
- Owner-selected account-enabled launch methods are email/password, email OTP and magic link. Social OAuth providers require separate approval/configuration and are not implicitly part of MVP.
- Browser permission and custom error requirements are tracked by #108/#109; issue creation is not proof of implementation.
- The individual ADR files and status index are maintained under docs/decisions/. ADR-003, ADR-005 and ADR-006 remain Proposed pending their respective review/owner decisions.
- The GitHub milestone was reconciled on 2026-12-06: it is named `MVP`, has no due date, and contains the #93-selected tickets listed in [MVP_SCOPE.md](MVP_SCOPE.md). Milestone membership still does not authorize enablement; see #94.


## Authentication decision record (2026-12-05)

[ADR-014](decisions/ADR-014-account-enabled-launch-authentication-methods.md) records the selected account-enabled launch methods: email/password, email OTP and magic link. Authentication remains optional and never gates public Quran reading or approved guest learning. Google, Microsoft and Facebook OAuth are not selected by default and require separate approval/configuration and #94 readiness evidence. The earlier social-only Junie plan is historical and superseded.
