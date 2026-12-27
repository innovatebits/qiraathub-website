# MVP Scope, Ticket Set and Exit Criteria

**Scope parent:** [#93](https://github.com/innovatebits/qiraathub-website/issues/93)  
**Readiness gate:** [#94](https://github.com/innovatebits/qiraathub-website/issues/94)  
**Go-live gate:** [#74](https://github.com/innovatebits/qiraathub-website/issues/74)  
**Current-main audit:** [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md) (#73)  
**Milestone reconciled:** 2026-12-06 against `main` (`fc4be53`)

This document is the authoritative, version-controlled record of the MVP scope. Issue #93 remains the GitHub scope parent; this file makes the approved scope reviewable in a pull request and protects it from documentation drift. Scope changes require an explicit product-owner decision and an update to both this file and #93. The operational enablement record is [FEATURE_READINESS.md](FEATURE_READINESS.md).

> **Release rule:** inclusion in the MVP milestone, closure of an implementation issue, or merged code is **not** permission to enable a feature. Only capabilities that reach **Ready for release** under #94, with applicable source-credit, quality, educator and technical evidence and passing release gates, may be enabled. Core guest Quran reading is protected and always available.

---

## 1. Product Promise

A person can open QiraatHub without signing in, read the Quran, and — if they are new to Arabic — start a small, trustworthy, educator-reviewed beginner pathway that builds foundational reading skills and moves toward Quran reading.

Experienced readers can go directly to the reader. Learning onboarding is optional, skippable and changeable.

MVP is a deliberately small first usable release drawn from three workstreams:

- the release-critical parts of Phase 0 trust, safety and operations (#65);
- the essential guest-first reader from Phase 1 (#66);
- one validated beginner learning slice from Phase 3 (#68).

It is **not** completion of those phases, and it is not every P0 issue.

---

## 2. Scope Principles

1. **Guest-first:** Quran reading, public discovery and the approved guest learning slice never require an account, Supabase session, CAPTCHA, email delivery or OAuth.
2. **Source credit:** translations, transliteration, tafsir, word-by-word content, header artwork and audio identify their source or provider in the user-facing experience (#9).
3. **Evidence before enablement:** each capability follows the #94 lifecycle (`Not started → In progress → Implemented, not verified → Ready for release → Released`).
4. **Flags are controls, not authorization:** per ADR-022 current optional capabilities are enabled in code (39 of 42 flags `true`; only social OAuth `authGoogle`/`authMicrosoft`/`authFacebook` is `false` pending separate approval). Enabled is not Ready for release (#94); server/route/data boundaries enforce the gate when a flag is off.
5. **Explicit coverage:** MVP names the exact translation editions, transliteration edition and interface locale(s) it ships. No language-only label implies complete coverage.
6. **Small learning slice:** letter recognition, letter forms/joining, basic harakat and sounding out, followed by an approved transition toward Quran reading. Educators determine the final sequence. No promise of a complete Arabic course.
7. **No developer-facing scope:** QiraatHub is a learner-facing product, not a developer platform.

---

## 3. MVP Ticket Set

Milestone `MVP` contains the tickets below plus the governance tickets in section 4. Phase membership does not grant release permission; #94 does.

### A. Trust, safety and release foundations

| Issue                                                              | Deliverable                                                          | Phase / epic    | Release role                                      | Current evidence / blocker                                                            |
| ------------------------------------------------------------------ | -------------------------------------------------------------------- | --------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [#9](https://github.com/innovatebits/qiraathub-website/issues/9)   | Content provenance and attribution review                            | 0 / #65         | Provenance and attribution inventory              | Source records and Juz metadata are inventoried; source credit is preserved           |
| [#10](https://github.com/innovatebits/qiraathub-website/issues/10) | Authentication, authorization and RLS baseline                       | 0 / #65         | Security gate; public reading remains independent | RLS/pgTAP tests exist in CI; hosted project settings and auth verification still open |
| [#13](https://github.com/innovatebits/qiraathub-website/issues/13) | Canonical Quran corpus integrity                                     | 0, 1 / #65, #66 | Content-integrity gate                            | Structural corpus validation runs in CI; strict canonical comparison still open       |
| [#35](https://github.com/innovatebits/qiraathub-website/issues/35) | Accessibility audit (WCAG 2.2 AA) and automated checks               | Cross-cutting   | Release gate for MVP journeys                     | Baseline component/E2E tests exist; full audit open                                   |
| [#36](https://github.com/innovatebits/qiraathub-website/issues/36) | Error monitoring and uptime checks                                   | 0, 6 / #65, #71 | Operational gate                                  | No production monitoring integration verified                                         |
| [#39](https://github.com/innovatebits/qiraathub-website/issues/39) | E2E and Lighthouse/performance budgets                               | Cross-cutting   | Release gate                                      | E2E suite exists; performance budgets/browser matrix incomplete                       |
| [#40](https://github.com/innovatebits/qiraathub-website/issues/40) | Public-site essentials: legal, org pages, flags, SEO                 | 0, 6 / #65, #71 | Release-critical subset only                      | Pages and tests exist behind flags; owner/content approval pending                    |
| [#74](https://github.com/innovatebits/qiraathub-website/issues/74) | Release readiness gates and production go-live checklist             | 0 / #65         | Go/no-go authority                                | Checklist not yet complete                                                            |
| [#75](https://github.com/innovatebits/qiraathub-website/issues/75) | Backup, restore and disaster-recovery procedures                     | 0 / #65         | Operational gate                                  | Procedures not yet designed/tested                                                    |
| [#76](https://github.com/innovatebits/qiraathub-website/issues/76) | Content publishing, editorial review and correction workflow         | 0 / #65         | Editorial gate                                    | Contact-report storage exists; no complete workflow or admin UI                       |
| [#77](https://github.com/innovatebits/qiraathub-website/issues/77) | Child safeguarding, learner privacy and age-appropriate requirements | 0 / #65         | Learning hard gate                                | Requirements not yet recorded                                                         |
| [#92](https://github.com/innovatebits/qiraathub-website/issues/92) | Production edge security controls and rate limiting                  | 0 / #65         | Security gate                                     | Source-level headers/tests exist; Cloudflare rules are external configuration         |
| [#94](https://github.com/innovatebits/qiraathub-website/issues/94) | Feature-readiness and milestone-controlled enablement gate           | Governance      | Enablement authority                              | Gate definition exists; release records pending                                       |

### B. Essential guest-first Quran reader

| Issue                                                              | Deliverable                                                        | Phase / epic    | Release role                                        | Current evidence / blocker                                                         |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ | --------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [#11](https://github.com/innovatebits/qiraathub-website/issues/11) | Minimum reliable offline behaviour and personal-data separation    | 1, 4 / #66, #69 | Reader reliability gate                             | Offline code/tests exist; lifecycle validation and rights-aware caching incomplete |
| [#14](https://github.com/innovatebits/qiraathub-website/issues/14) | Core search and recitation behaviour                               | 1, 2 / #66, #67 | Reader quality gate; advanced capabilities excluded | Search/audio code exists; quality review and rights unresolved                     |
| [#17](https://github.com/innovatebits/qiraathub-website/issues/17) | Reader setup, language selection and locale suggestions            | 1, 2 / #66, #67 | Reader setup contract                               | ADR-016 accepted; implementation/coverage incomplete                               |
| [#78](https://github.com/innovatebits/qiraathub-website/issues/78) | Reader capability and acceptance audit                             | 1 / #66         | Reader acceptance gate                              | Audit not yet recorded                                                             |
| [#79](https://github.com/innovatebits/qiraathub-website/issues/79) | PWA install/update/offline lifecycle                               | 1 / #66         | Reader reliability gate                             | Service worker and tests exist; lifecycle QA incomplete                            |
| [#81](https://github.com/innovatebits/qiraathub-website/issues/81) | Minimum translation catalogue and rights-cleared language coverage | 2 / #67         | Content gate                                        | No rights-cleared MVP edition selected                                             |
| [#84](https://github.com/innovatebits/qiraathub-website/issues/84) | Localization and RTL/LTR requirements                              | 2 / #67         | UI locale gate                                      | Requirements not yet defined                                                       |

### C. Minimum beginner learning experience

| Issue                                                              | Deliverable                                                | Phase / epic  | Release role                                  | Current evidence / blocker                     |
| ------------------------------------------------------------------ | ---------------------------------------------------------- | ------------- | --------------------------------------------- | ---------------------------------------------- |
| [#18](https://github.com/innovatebits/qiraathub-website/issues/18) | Learning discovery and beginner Arabic-to-Quran experience | 3, 4, 5 / #68 | Discovery input                               | Planned; no implementation                     |
| [#19](https://github.com/innovatebits/qiraathub-website/issues/19) | Beginner Arabic-to-Quran reading pathway                   | 3, 4 / #68    | Pathway input                                 | Planned; no implementation                     |
| [#60](https://github.com/innovatebits/qiraathub-website/issues/60) | Learner personas and measurable outcomes                   | 3 / #68       | Learning prerequisite                         | Not yet recorded                               |
| [#61](https://github.com/innovatebits/qiraathub-website/issues/61) | Educator-reviewed curriculum and terminology map           | 3 / #68       | Learning hard gate                            | Not yet recorded                               |
| [#62](https://github.com/innovatebits/qiraathub-website/issues/62) | Smallest viable learning prototype validated with learners | 3 / #68       | Learning prerequisite                         | Not yet recorded                               |
| [#82](https://github.com/innovatebits/qiraathub-website/issues/82) | Lesson authoring and educator approval workflow            | 3 / #68       | Learning hard gate                            | Not yet recorded                               |
| [#83](https://github.com/innovatebits/qiraathub-website/issues/83) | MVP learning requirements and implementation breakdown     | 3 / #68       | Implementation gate                           | Not yet recorded                               |
| [#85](https://github.com/innovatebits/qiraathub-website/issues/85) | Approved first beginner lesson/practice slice              | 3 / #68       | Only learning implementation selected for MVP | Blocked by #60–#62 and #82–#83; no code exists |

### D. MVP feature set: enabled in code (ADR-022), release evidence pending

**Reconciled 2026-12-27 (#111) to ADR-022.** Optional capabilities are enabled in code (39 of 42 flags `true`; social OAuth off). No optional capability is thereby **Ready for release** or **Released**: [FEATURE_READINESS.md](FEATURE_READINESS.md) and #94 still govern release readiness, and the evidence column below states what remains pending. Rights status is recorded honestly (`unreviewed`/`unknown`) and is not a runtime gate (ADR-022).

**Protected guest capabilities (never flag-gated):**

| Capability                          | Routes                                          | Why it is always available                                                           |
| ----------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| `quranReader`, `arabicText`         | `/`, `/quran`, `/surah/[surahId]`               | ADR-001 protected baseline; must work without an account, Supabase, email or CAPTCHA |
| `surahNavigation`                   | `/quran`, `/surah/[surahId]`                    | Core reader navigation                                                               |
| `juzNavigation`                     | `/juz`                                          | Core reader navigation                                                               |
| `legalPages`                        | `/privacy`, `/terms`, `/cookies`, `/disclaimer` | Protected public/legal baseline                                                      |
| Branded error and recovery surfaces | `/_not-found`, route errors, `global-error`     | Protected recovery baseline                                                          |

Their own release evidence remains mandatory (#9, #13, #35, #40, #74, #78); "protected" means they cannot be hidden behind an optional flag, not that their evidence is waived.

**Optional capabilities enabled in code, release evidence pending:**

| Capability group            | Flags (all `true` in code, ADR-022)                                                             | Enable only when                                                                                                                                                                                                    |
| --------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Companion reading text      | `translations`, `transliteration`                                                       | Exact edition rights/attribution and coverage pass (#9, #81, #17); otherwise Arabic only                                                                                                                            |
| Search                      | `search`                                                                                | Quality review and companion source credit recorded (#14, #9)                                                                                                                                                       |
| Voice search                | `searchVoice`                                                                           | Privacy wording reviewed and microphone behaviour checked on supported browsers; `search` is enabled |
| Recitation audio            | `audio`                                                                                 | Provider and recording rights plus quality review pass (#9, #14)                                                                                                                                                    |
| Offline/PWA caching         | `offline`                                                                               | Lifecycle QA and every non-audio caching right pass (#11, #79, #9)                                                                                                                                                  |
| Reader and shell redesign   | none (flag removed Phase 3A)                                                                              | Parity phases complete, accessibility/contrast checks pass (#35, #96); glyph font and data rights recorded (#9)  |
| Reader layout and artwork   | `mushafLayout`, `surahHeaders`                                                          | Reader audit passes (#78); artwork rights pass (#9). Header artwork remains post-MVP unless explicitly cleared                                                                                                      |
| Personal data               | `bookmarks`, `notes`, `readingProgress`, `readerPreferences`, `accountProfile`          | Auth/RLS and data-lifecycle evidence pass (#10, #88); at least one auth method is approved                                                                                                                          |
| Account hub and history      | `accountHub`, `readingHistory`, `learningPlans`                                         | Post-MVP: auth/RLS evidence passes (#10) and the privacy wording for reading history is reviewed                                                                                                                    |
| Account-enabled launch auth | `authEmailPassword`, `authPasswordReset`, `authEmailOtp`, `authMagicLink`               | Each journey independently passes #94 plus email delivery (#102), abuse controls (#92) and hosted verification (#10). ADR-014 selects these methods; it does not enable them                                        |
| Selected public pages       | `pageAbout`, `pageFaq`, `pageHelp`, `pageContact`                                                   | Content/config approval passes (#40); contact also needs Turnstile and rate limits (#92)                                                                                                                            |
| Announcement banner         | `announcementBanner`                                                                    | A reviewed, current announcement exists and #94 accepts it                                                                                                                                                          |
| Homepage sections           | `homeLearningPaths`, `homeResourceDiscovery`, `homePersonalization`, `homeTrustContent` | Learning has an approved destination (#61, #82, #85); resource discovery has cleared companion rights (#9, #81); personalization has an enabled auth method and account feature; trust copy is reviewed (#110, #94) |

**Explicitly deferred beyond MVP** (scope deferral, not flag state: these flags are `true` in code per ADR-022 except social OAuth, which is `false`):

| Capability group              | Flags / issues                                                            | Reason                                                            |
| ----------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Study material                | `tafsir`, `wordByWord`, `verseResources`; #80/#90                         | Explicit #93 non-goal; rights pending (#9)                        |
| Surah introductions           | `surahDescriptions`                                                       | Imported text needs editorial review and a recorded licence       |
| Glyph script (QPC V2)         | `glyphScript`                                                             | Licence unconfirmed; font delivery undecided (#9)                 |
| Social OAuth                  | `authGoogle`, `authMicrosoft`, `authFacebook`                             | Not in the ADR-014 launch selection; separate approval required   |
| Post-MVP public pages         | `pageSponsor`, `pageCareers`, `pageInternships`, `pageChangelog`; #58/#59 | Outside MVP scope                                                 |
| Analytics                     | `analytics`; #106                                                         | Not an MVP dependency; owner/privacy review required              |
| Session/device management     | #101                                                                      | Phase 4; no invented session inventory or global-revocation claim |
| Learning implementation       | #85                                                                       | Blocked by #60–#62 and #82–#83                                    |
| Page-accurate 604-page Mushaf | #12                                                                       | Explicitly deferred                                               |

`apps/web/src/lib/features/feature-readiness.test.ts` fails if this section or [FEATURE_READINESS.md](FEATURE_READINESS.md) loses a registered flag or the protected-capability boundary.

---

## 4. Governance, Prerequisites and Historical Assignments

| Issue                                                                | Role in MVP                                                      | Assignment state                                                                                                                     |
| -------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [#93](https://github.com/innovatebits/qiraathub-website/issues/93)   | Scope parent and exit-criteria authority                         | In `MVP` milestone                                                                                                                   |
| [#94](https://github.com/innovatebits/qiraathub-website/issues/94)   | Feature-readiness and enablement gate                            | In `MVP` milestone                                                                                                                   |
| [#111](https://github.com/innovatebits/qiraathub-website/issues/111) | Repository-wide issue/docs/ADR reconciliation                    | In `MVP` milestone (governance prerequisite)                                                                                         |
| [#112](https://github.com/innovatebits/qiraathub-website/issues/112) | Safe defaults for optional flags and rights-gated capabilities   | Closed 2026-12-05; in `MVP` milestone as a documented prerequisite for AC-11 (source audit merged, deployed values still unverified) |
| [#73](https://github.com/innovatebits/qiraathub-website/issues/73)   | Current-main capability audit                                    | Closed; historical milestone assignment retained                                                                                     |
| [#95](https://github.com/innovatebits/qiraathub-website/issues/95)   | Central product identity and renameability                       | Closed; historical milestone assignment retained                                                                                     |
| [#109](https://github.com/innovatebits/qiraathub-website/issues/109) | Branded error and recovery pages                                 | Closed; historical milestone assignment retained                                                                                     |
| [#110](https://github.com/innovatebits/qiraathub-website/issues/110) | Homepage redesign around guest-first reading and guided learning | Closed; historical milestone assignment retained (not a scope expansion)                                                             |
| [#126](https://github.com/innovatebits/qiraathub-website/issues/126) | Bug: Cloudflare Worker crashes on cookie-bearing requests        | Closed; assigned to the milestone as a defect fix, not a scope item                                                                  |

At reconciliation on 2026-12-06 the milestone contained **31 open** and **3 closed** issues; on 2026-12-13 it contained **29 open** and **7 closed** (#9, #73, #95, #109, #110, #112 and #126 are closed). Closed issues are retained for history; they do not consume release capacity.

---

## 5. Explicit Non-Goals

Unless the product owner explicitly approves a scope change, MVP excludes:

- Developer-facing tools: public APIs/SDKs, developer portal, API marketplace, developer console, sample developer apps or API products.
- Specialist Qira'at education or comparison.
- Page-accurate 604-page Mushaf rendering (#12); remains separately deferred.
- Advanced Study Mode, broad tafsir library, thematic discovery and advanced comparison (#80/#90).
- Hifz, SM-2, memorization analytics or AI recitation/Tajweed/pronunciation grading (#89 is discovery only).
- Account-synchronized learning progress (#87); local progress (#86) is optional and must be justified separately.
- Broad LMS/classroom, teacher administration, social networking, ads, subscriptions, prayer times, Qibla, adhkar and hadith browser.
- Volunteer and sponsorship operations as a first-release prerequisite (#58/#59 remain Phase 6).
- GA4 and AdSense (#106/#107); both remain disabled and outside the MVP dependency set.

These issues are intentionally **not** in the `MVP` milestone: #12, #58, #59, #63, #72, #80, #86, #87, #89, #90, #96, #97, #98, #101, #103, #104, #105, #106, #107, #108, #116, and phase epics #64–#72.

---

## 6. Acceptance Criteria and Current Status

Status values: `Met`, `Partially met`, `Not met`, `Blocked`. No criterion is marked met from roadmap prose alone.

| ID    | Acceptance criterion                                                                                       | Status                     | Evidence / blocking issue                                                                                                                                                                                                                                                                                                                          |
| ----- | ---------------------------------------------------------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | A first-time visitor can read the Quran without an account or Supabase dependency.                         | **Met** at source/CI level | Protected reader in `apps/web/src/app/page.tsx`, `quran/`, `surah/[surahId]/`; `e2e/home.spec.ts`; CI run `47561677871`. Production deployment verification remains #74.                                                                                                                                                                           |
| AC-02 | An experienced reader can bypass learning onboarding.                                                      | **Met** at source level    | Direct reader routes exist; no mandatory onboarding flow.                                                                                                                                                                                                                                                                                          |
| AC-03 | The core reader works on supported mobile and desktop browsers.                                            | **Partially met**          | Responsive/E2E coverage exists, including reader-flag e2e (#169) and a Chromium offline suite (#146); a browser/device matrix, real-device checks and the reader acceptance audit #78/#39 remain open.                                                                                                                                             |
| AC-04 | Canonical Arabic content passes integrity checks and has documented provenance.                            | **Partially met**          | Corpus validation runs in CI; provenance register exists; strict canonical comparison #13 remains open; #9 (provenance and attribution) is closed.                                                                                                                                                                                                 |
| AC-05 | Every published translation, audio asset and lesson resource records source provenance and visible credit. | **In progress**            | Source inventory exists (#9); dedicated public attribution coverage and remaining resource-credit placement remain open.                                                                                                                                                                                                                           |
| AC-06 | MVP-supported translations and interface languages are explicitly listed.                                  | **In progress**            | #81 and #84 must select exact editions/locales. Current release candidate is Arabic-only. Coverage tests prove the recorded translation and transliteration editions are complete for all 6,236 ayahs (#169), but no edition is selected for launch and rights/review remain unresolved.                                                           |
| AC-07 | A beginner can complete the approved first learning slice without mandatory sign-in.                       | **Blocked**                | No learning implementation (#85); blocked by #60–#62 and #82–#83.                                                                                                                                                                                                                                                                                  |
| AC-08 | Learning content has documented qualified educator approval.                                               | **Blocked**                | #61 and #82 not yet complete.                                                                                                                                                                                                                                                                                                                      |
| AC-09 | Arabic/RTL, keyboard, screen-reader, contrast and responsive checks pass for MVP journeys.                 | **Partially met**          | Baseline a11y/component tests and an axe accessibility scan exist (#135); full WCAG 2.2 AA audit #35, screen-reader/real-device checks and reader audit #78 remain open.                                                                                                                                                                           |
| AC-10 | Security, privacy, RLS and child-safeguarding requirements relevant to release are satisfied.              | **Partially met**          | RLS/pgTAP tests in CI and personal-data isolation hardening (#129); signed-in export/deletion e2e (#136). Hosted verification on a test project on 2026-12-07 was only partial (email paths and hosted cross-account writes not run; `docs/development/hosted-supabase-verification.md`). #10, edge controls #92 and safeguarding #77 remain open. |
| AC-11 | Feature flags can independently disable optional learning/study modules without breaking the Quran reader. | **Met** at source/CI level | Optional flags default `false`; effective availability and route/API boundaries are tested; deployed values remain unverified (D-05).                                                                                                                                                                                                              |
| AC-12 | E2E, performance, monitoring, backup/restore and deployment/rollback checks are complete.                  | **Not met**                | Offline e2e (#146) and a manual offline/sync checklist (#152) exist; #36, #39, #75 and #74 remain open; CI does not deploy.                                                                                                                                                                                                                        |
| AC-13 | Known limitations, unsupported features and content coverage are disclosed.                                | **Partially met**          | [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md) and rights register document current limits; the release record required by #74 is not yet produced.                                                                                                                                                                                                  |
| AC-14 | No developer-facing product/tooling scope is included.                                                     | **Met**                    | Scope and roadmap explicitly exclude developer tools ([product scope](product-scope.md) § Explicit exclusion).                                                                                                                                                                                                                                     |

---

## 7. Dependencies and Release Gates

Hard gates, in order:

1. **#73** current-state audit — complete; evidence in [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md).
2. **#9** source provenance and attribution inventory — credit and source records for Arabic text and optional resources.
3. **#13** canonical corpus integrity and **#10** auth/RLS baseline.
4. **#92** edge security, **#35** accessibility and **#39** E2E/performance.
5. **#77**, **#60–#62**, **#82–#83** before any learning implementation (#85).
6. **#81/#84** exact translation editions and interface locales before any non-Arabic MVP claim.
7. **#94** feature-readiness approval for every enabled capability.
8. **#74** production go/no-go, deployment/rollback verification and release record.
9. **#75** backup/restore and **#36** monitoring before production operations.

Learning implementation must not begin before curriculum, prototype, authoring workflow and requirements gates are approved. Rights and educator review are release gates, not post-launch cleanup.

---

## 8. Authentication, Language and Monetization Boundaries

### Authentication

- Guest reading is never gated by sign-in, email delivery, CAPTCHA or OAuth.
- The owner-selected account-enabled launch methods are email/password (including password reset), email OTP and magic link ([ADR-014](decisions/ADR-014-account-enabled-launch-authentication-methods.md)).
- Each journey is evaluated independently and enabled only after email delivery, callback/token lifecycle, abuse/security and #94 evidence.
- Google, Microsoft and Facebook OAuth are **not** selected by default and require separate approval and provider configuration.
- Session/device management (#101) is Phase 4 and excluded from MVP by default.
- If no account journey is approved, all auth methods remain disabled and the guest product still ships.

### Language

- ADR-016 separates interface locale, translation edition, transliteration edition/convention and learning language.
- MVP lists only the exact shipped editions and locales with source credit. Arabic Quran text remains Arabic.
- Locale suggestion is optional, non-blocking and never forces a country-to-language mapping. User choice always wins.

### Analytics and monetization

- GA4 (#106) is not an MVP dependency; it requires owner approval and privacy/consent review.
- AdSense (#107) is excluded from MVP and Phase 6/post-MVP only.
- No ads on Quran reading, Mushaf, recitation or beginner/child learning journeys.

---

## 9. Milestone Management Record

| Field                | Value                                                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub milestone     | `MVP` (renamed from `Milestone 1 - MVP` on 2026-12-06)                                                                                                                                      |
| Due date             | None. Cleared on 2026-12-06; do not invent a target date.                                                                                                                                   |
| Scope authority      | #93 plus this document                                                                                                                                                                      |
| Enablement authority | #94                                                                                                                                                                                         |
| Go-live authority    | #74                                                                                                                                                                                         |
| Assignment rule      | Only the tickets enumerated in sections 3–4, plus a separately documented prerequisite demonstrably required by an acceptance criterion. Do not assign every P0 issue or whole phase epics. |
| Current membership   | 29 open, 7 closed (2026-12-13, verified via the GitHub milestones API)                                                                                                                      |
| Phase epics          | #65–#72 remain workstreams, not release milestones                                                                                                                                          |

When scope changes, update #93, this document and the milestone together. Do not create a duplicate MVP milestone. Do not infer milestone membership from phase labels or priority.

---

## 10. Release Record Requirements

The actual release record is owned by #74 and must list, at minimum:

- release version, date and owner approval;
- exact enabled feature flags and deployed values;
- exact enabled translation editions, transliteration edition and interface locale(s);
- enabled authentication journeys, or an explicit statement that accounts are disabled;
- rights/attribution evidence for every published resource;
- accessibility, security, RLS, safeguarding and performance evidence;
- known limitations, unsupported features and content coverage;
- disabled/deferred capabilities;
- rollback steps and post-release verification.

A capability without recorded evidence is not Ready for release even if its implementation issue is closed or its flag is enabled (ADR-022).

---

## 11. Exit Criteria for #93

Issue #93 can close only when:

- [ ] All 14 acceptance criteria are `Met` with linked evidence.
- [ ] Every MVP ticket is either completed with evidence or explicitly carried to a named later milestone with owner approval.
- [ ] The `MVP` milestone membership matches sections 3–4.
- [ ] #74 records a production go/no-go decision and rollback verification.
- [ ] #94 records Ready-for-release status for every enabled capability.
- [ ] Known limitations and unsupported coverage are published.
- [ ] No enabled source/resource is shipped without source and edition provenance plus visible applicable credit.

Until then, #93 remains open as the scope and exit-criteria authority.

---

## 12. Documents That Must Agree

- [README.md](../README.md) — public product/status summary.
- [docs/product-scope.md](product-scope.md) — what the product is and is not.
- [docs/PRODUCT_ROADMAP.md](PRODUCT_ROADMAP.md) — phase sequencing and issue placement.
- [docs/CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md) — implemented vs verified vs rights-cleared vs enabled.
- [docs/feature-flags.md](feature-flags.md) — flag defaults and dependencies.
- [docs/CONTENT_RIGHTS_REGISTER.md](CONTENT_RIGHTS_REGISTER.md) — per-resource rights status.
- [docs/decisions/README.md](decisions/README.md) — ADR index and status.

`apps/web/src/lib/governance/mvp-scope.test.ts` fails if this document loses a required section, issue reference or acceptance criterion.

---

**No feature implementation is performed by this scope record.** It defines the release boundary; implementation and enablement remain governed by the referenced issues.
