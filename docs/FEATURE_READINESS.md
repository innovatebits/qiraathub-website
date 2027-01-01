# Feature Readiness and Enablement Gate

**Gate owner:** [#94](https://github.com/innovatebits/qiraathub-website/issues/94)  
**Decision record:** [ADR-010](decisions/ADR-010-feature-readiness-and-milestone-release-gates.md)  
**MVP scope authority:** [#93](https://github.com/innovatebits/qiraathub-website/issues/93) and [MVP_SCOPE.md](MVP_SCOPE.md)  
**Go-live authority:** [#74](https://github.com/innovatebits/qiraathub-website/issues/74)  
**Capability inventory:** [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md) (#73)  
**Flag registry:** [feature-flags.md](feature-flags.md)

This document is the operational record for the lifecycle, evidence and milestone rules in #94. It does not grant release permission by itself. Enablement in code follows the all-on owner policy in [ADR-022](decisions/ADR-022-all-on-enablement-and-rights-non-gating.md): every optional capability is enabled except social OAuth. That is an owner decision, not a readiness verdict — this record tracks the evidence that is still outstanding, and go-live claims still require the authorizing release milestone.

> **Core rule:** a closed implementation issue, merged pull request, passing unit test, milestone association or an enabled flag is **not** evidence that a capability is Ready for release. Under ADR-022 optional capabilities are enabled in code by owner decision while their evidence is incomplete; this record must keep saying so honestly. Core guest Quran reading is protected and must remain available when every optional capability is disabled.

---

## 1. Lifecycle Status

Every user-facing capability has exactly one current status:

| Status | Meaning | Production state |
| --- | --- | --- |
| **Not started** | No implementation exists. | Hidden |
| **In progress** | Implementation is partial; acceptance criteria or sub-flows are incomplete. | Hidden; non-production preview only at most |
| **Implemented, not verified** | Code exists, but required tests, specialist reviews or evidence are incomplete. | Hidden |
| **Ready for release** | All acceptance criteria and release gates pass; evidence is linked and the capability is assigned to the authorizing milestone. | Eligible to enable in that milestone only |
| **Released** | Enabled in production for the declared audience and version. | Enabled |
| **Disabled / rolled back** | Intentionally unavailable because of a defect, risk, missing dependency or product decision. | Off |
| **Deprecated** | Removal is planned and has been communicated. | Off for new use |

Status promotion requires evidence, not time or code presence. Moving a capability backwards (for example to **Disabled / rolled back**) is always allowed and never requires a new feature issue.

**Protected capability exception:** the guest Quran reader, Arabic text and surah/juz navigation are never switched off and are not subject to the optional-enablement rule. They remain available by product definition (ADR-001). This does not mark them Ready for release: their own rights, corpus, accessibility and reader-audit evidence must pass before go-live (#74).

---

## 2. Required Record for Every Feature Issue

Every user-facing feature issue must contain the fields below. The GitHub issue form [`.github/ISSUE_TEMPLATE/feature_readiness.yml`](../.github/ISSUE_TEMPLATE/feature_readiness.yml) captures them; existing issues can copy this block.

```markdown
## Feature readiness record

- Capability:
- Lifecycle status:
- Parent phase epic:
- Target release milestone:
- Prerequisites / dependencies:
- Owner:
- Feature flag and safe default:
- Supported audience and exact scope:
- Acceptance criteria:
- Test plan (unit / integration / E2E / accessibility):
- Evidence links (PR, CI run, E2E, review):
- Specialist gates (rights, educator, privacy/child safeguarding, security/RLS, legal, corpus):
- Known limitations and unavailable states:
- Disable / rollback steps:
```

Rules:

1. **Parent phase epic** identifies the workstream (#65–#72). Phase membership is not release authorization.
2. **Target release milestone** must be the actual GitHub milestone that authorizes production enablement, or the issue must be documented as a prerequisite rather than a user-facing feature.
3. **Dependencies** must be released and compatible, or included and verified in the same milestone.
4. **Owner** is a named person or role accountable for evidence and rollback.
5. **Evidence** must link real PRs, CI runs, test artefacts and specialist reviews. "Tests pass" without a link is not evidence.
6. **Feature flag and safe default** are mandatory for optional capabilities. Protected capabilities must say "none — protected" rather than inventing a flag.

---

## 3. Definition of Ready for Release

A capability may move to **Ready for release** only when every applicable item is true and recorded:

- [ ] Scope is explicit; no placeholder, dead-end or unimplemented sub-flow remains in the enabled journey.
- [ ] Every acceptance criterion in the feature issue is met and reviewed.
- [ ] Required unit, integration, route/server and E2E tests pass; regression tests cover the guest Quran reader.
- [ ] Supported mobile and desktop browsers and responsive states are verified.
- [ ] Accessibility checks pass for the capability's key journeys (WCAG 2.2 AA target).
- [ ] Security, privacy, authorization and data-lifecycle checks pass where applicable.
- [ ] Quran content/resource provenance and intended-use rights are documented where applicable (#9).
- [ ] Learning content has documented qualified educator approval where applicable (#61, #82).
- [ ] Loading, empty, error, offline and unavailable states are handled honestly.
- [ ] Feature flag values match ADR-022, are snapshot-pinned, and are tested in both enabled and disabled states at the applicable UI, route and server/data boundaries.
- [ ] Dependencies are released, or included and verified in the same target milestone.
- [ ] Documentation, support guidance, known limitations and rollback steps are updated.

Specialist gates are hard gates, not parallel cleanup: rights (#9), corpus integrity (#13), child safeguarding and learner privacy (#77), educator approval (#61/#82), security/RLS (#10/#92) and legal review (#40) apply whenever the capability touches that area.

---

## 4. Current Enablement Decision

**Recorded against `main` on 2026-12-19 (Phase 0, ADR-022).** No optional capability is **Ready for release** or **Released** at this revision, yet every optional capability except social OAuth is enabled in code by owner decision. The table records that disposition honestly: enabled in code, evidence outstanding. It does not claim that hosted provider configuration or deployment values were inspected.

### Protected capabilities (never flag-gated)

| Capability | Routes | Lifecycle status | Release evidence still required |
| --- | --- | --- | --- |
| `quranReader`, `arabicText` | `/`, `/quran`, `/surah/[surahId]` | Implemented, not verified | Rights (#9), canonical corpus (#13), reader audit (#78), accessibility (#35) |
| `surahNavigation` | `/quran`, `/surah/[surahId]` | Implemented, not verified | Surah metadata provenance (#9, #13) |
| `juzNavigation` | `/juz` | Implemented, not verified | Juz metadata rights (#9), corpus validation (#13) |
| `legalPages` | `/privacy`, `/terms`, `/cookies`, `/disclaimer` | Implemented, not verified | Qualified legal review (#40) |
| Branded error and recovery surfaces | `/_not-found`, route errors, `global-error` | Implemented, not verified | Observability (#36) |

These surfaces must not be hidden behind sign-in, email delivery, CAPTCHA or an optional flag. Their own release evidence remains mandatory for go-live (#74).

### Optional capabilities

| Capability group | Flags (enabled in code under ADR-022 unless stated) | Lifecycle status | Parent epic | Target milestone | Release disposition |
| --- | --- | --- | --- | --- | --- |
| Companion reading text | `translations`, `transliteration` | Implemented, not verified | #66, #67 | MVP conditional | Enabled in code (ADR-022), not Ready — edition/source coverage and QA (#9, #81, #17) |
| Search | `search` | Implemented, not verified | #66 | MVP only if quality passes | Enabled in code (ADR-022), not Ready — quality review (#14), companion source coverage (#9) |
| Voice search | `searchVoice` | Implemented, not verified | none yet | Optional | Enabled in code (ADR-022), not Ready — privacy wording review (audio is processed by the browser vendor), manual check on real devices and browsers |
| Recitation audio | `audio` | Implemented, not verified | #66 | MVP conditional | Enabled in code (ADR-022), not Ready — provider source credit and quality (#9, #14) |
| Offline/PWA caching | `offline` | Implemented, not verified | #66 | MVP only if lifecycle passes | Enabled in code (ADR-022), not Ready — lifecycle QA (#11, #79), source inventory (#9) |
| Reader and shell redesign (quran.com-style) | none (flag removed Phase 3A; shell is the only interface) | Implemented, not verified | #78, #96 | Post-MVP until parity phases and rights record pass | Enabled in code (ADR-022), not Ready — visual parity (docs/QURAN_COM_PARITY_SPEC.md), glyph font/data rights unconfirmed (#9) |
| Reader layout and artwork | `mushafLayout`, `surahHeaders` | Implemented, not verified | #66 | `mushafLayout` MVP subset; `surahHeaders` deferred | Enabled in code (ADR-022), not Ready — reader audit (#78); artwork source credit (#9) |
| Personal data | `bookmarks`, `notes`, `readingProgress`, `readerPreferences`, `accountProfile` | Implemented, not verified | #66, #69 | MVP only if auth is enabled | Enabled in code (ADR-022), not Ready — auth/RLS (#10), data lifecycle (#88), sync (#11) |
| Account hub, reading history, learning plans | `accountHub`, `readingHistory`, `learningPlans` | Implemented, not verified | #69 | Post-MVP | Enabled in code (ADR-022), not Ready — auth/RLS (#10), privacy wording review, hosted migration check |
| Account-enabled launch auth | `authEmailPassword`, `authPasswordReset`, `authEmailOtp`, `authMagicLink` | Implemented, not verified | #65 | MVP only per ADR-014 and #94 evidence | Enabled in code (ADR-022), not Ready — email delivery (#102), security/abuse (#10, #92), hosted verification |
| Selected public pages | `pageAbout`, `pageFaq`, `pageHelp`, `pageContact` | Implemented, not verified | #65 | MVP only if approved | Enabled in code (ADR-022), not Ready — content/config approval (#40); Turnstile and rate limits for contact (#92) |
| Announcement banner | `announcementBanner` | Implemented, not verified | #65 | MVP optional | Enabled in code (ADR-022), not Ready — requires a reviewed, current announcement |
| Homepage sections | `homeLearningPaths`, `homeResourceDiscovery`, `homePersonalization`, `homeTrustContent` | Implemented, not verified | #110 | MVP conditional | Enabled in code (ADR-022), not Ready — learning needs an approved destination; resource discovery needs cleared companion rights; personalization needs enabled auth/account features |
| Study material | `tafsir`, `wordByWord`, `verseResources` | Implemented, not verified | #67 | Post-MVP | Enabled in code (ADR-022) despite #93 non-goal scope; rights (#9). `verseResources` is the Tafsirs/Lessons/Reflections/Answers/Hadith/Related Content row; every kind says "not added yet" until a data file is imported |
| Surah introductions | `surahDescriptions` | Implemented, not verified | #67 | Post-MVP | Enabled in code (ADR-022); imported introduction text needs editorial review (parity plan B4) and a recorded licence |
| Glyph script | `glyphScript` | Implemented, not verified | #9 | Post-MVP | Enabled in code (ADR-022); QPC V2 licence unconfirmed and 93 MB of fonts need a delivery decision; falls back to Unicode Uthmani |
| Social OAuth | `authGoogle`, `authMicrosoft`, `authFacebook` | Implemented, not verified | #65 | Post-MVP unless separately approved | Off — not in the ADR-014 launch selection; separate approval required |
| Post-MVP public pages | `pageSponsor`, `pageCareers`, `pageInternships`, `pageChangelog` | Implemented, not verified | #71 | Post-MVP | Enabled in code (ADR-022), outside MVP scope (#93) |
| Analytics | `analytics` | Implemented, not verified | #65 | Post-MVP | Enabled in code (ADR-022); #106 approval and privacy review; not an MVP dependency |

**Homepage sections (#110):** The guest-first redesign has passed its local automated checks, but its lifecycle remains **Implemented, not verified** and all optional homepage flags are enabled in code (the learning-paths section remains hidden for lack of an approved destination). Evidence is recorded in `apps/web/.impeccable/surfaces/src-app-page-tsx.md`: 40 unit-test files / 166 tests, lint, typecheck, 43 Playwright E2E tests, and the repository build passed. Native browser zoom and screen-reader acceptance remain pending because the Mac mini test helper was unavailable. Do not promote homepage sections to Ready for release on this evidence alone; approved destinations, companion rights, account/profile readiness and the remaining accessibility acceptance are still required.

The exact MVP-enabled/disabled split is repeated in [MVP_SCOPE.md](MVP_SCOPE.md#d-mvp-enabled-feature-set-and-explicitly-disabled-capabilities). Any change to this table requires an owner-approved readiness review and evidence in #94 and #74.

---

## 5. Enforcement Boundaries

Hiding a button is not a release gate. Each optional capability must be enforced at every boundary that can expose it:

| Boundary | Requirement |
| --- | --- |
| UI | Navigation, sections, controls and empty states use the effective availability, not an unchecked raw flag. No dead links or misleading "coming soon" controls. |
| Route | Disabled pages and flows return `notFound()`/404 or an honest unavailable state; they are not reachable by direct URL. |
| Server/data | Route handlers, server actions and data fetches re-check the flag. Rights are recorded and credited, not re-checked as a runtime gate (ADR-022). A client-only check is insufficient. |
| Authorization | Flags are product availability controls, **not** authorization. Supabase RLS and server-side account checks remain mandatory. |
| Source provenance | A true flag requires source/edition attribution where the resource is presented. Licence and redistribution review is not a feature-enablement gate under the current product policy. |
| Offline/cache | Disabled capabilities must not be served from a stale cache, service-worker cache or previously downloaded copy. |

The reader shell, Arabic text, surah navigation and juz navigation must remain available if any optional check fails. RLS and authentication remain independently enforced; resource rights remain recorded and credited under #9, not runtime-enforced (ADR-022).

---

## 6. Required Flag Tests

For every flag that can be enabled, the same pull request or a linked prerequisite must prove:

- [ ] The live value matches ADR-022 and is snapshot-pinned; unset/empty/unrecognized test overrides fall back safely (`parseFlag`).
- [ ] The feature is genuinely available when the flag is enabled and applicable dependencies are satisfied.
- [ ] The feature is unavailable when the flag is disabled, including direct route/API access.
- [ ] Dependency failure keeps the feature unavailable even when the flag is `true`; source provenance and credit remain recorded separately.
- [ ] Disabling the flag does not remove guest Quran reading or another independent capability.
- [ ] Authentication flags are tested per method/provider; one disabled method does not disable another.
- [ ] Server and data boundaries are tested separately from the rendered UI where applicable.

Current baseline coverage includes `features.test.ts`, `feature-availability.test.ts`, `flag-consumers.test.ts` (every flag is read by application code except the recorded unconsumed set), the study API route test, the offline-availability route test and `capability-matrix.test.ts`. New flags must add equivalent evidence rather than relying on these examples.

### Evidence log: reader flags (#78)

`bun run test:e2e:reader` (`apps/web/e2e-reader`, CI step "Reader-flag end-to-end tests") builds with only `READER_PREFERENCES`, `MUSHAF_LAYOUT`, `TRANSLATIONS` and `TRANSLITERATION` on, with no Supabase configured. It shows: the settings page and every control are available to a guest; text size, Mushaf layout, translation and transliteration choices are stored on the device, change the reader and survive a reload; unreadable or out-of-range stored values fall back to the defaults; the layout choice works from the keyboard; the settings page makes no account request without Supabase; Mushaf mode shows no header artwork and its files stay 404 while `SURAH_HEADERS` is off; and axe finds no violations on the settings page and a Mushaf-mode surah page. The flag-off side stays in `e2e/home.spec.ts`. The audit also found two navigation landmarks with the same label on a surah page; the bottom one is now labelled "Surah navigation, end of surah".

**Not covered, so these flags are not Ready for release:** account sync of preferences to `profiles.reader_preferences` (needs the local Supabase stack), Mushaf layout on real devices and screen readers, and the owner's sign-off. `readerPreferences` is still listed with the personal-data group above; it is device-local for guests but syncs to the account profile when signed in.

### Evidence log: search and audio (#14, #9)

The same reader-area run also turns `SEARCH` and `AUDIO` on (`e2e-reader/search-audio.spec.ts`, audio CDN intercepted), and `packages/quran-data/src/search-quality.test.ts` holds a fixed query set. Findings, the audio source inventory and the open owner and reviewer decisions are in `docs/development/search-and-audio-review.md`. **Not Ready for release:** audio provider terms and recording rights are unreviewed (and `AUDIO=true` streams regardless), and search result quality has had no human review.

### Evidence log: translations and transliteration (#9, #81, #17)

`packages/quran-data/src/companion-coverage.test.ts` proves both editions are complete for all 6,236 ayahs, clean, and identical to the recorded source files; `e2e-reader/companions.spec.ts` proves they reach the page with a sources list. Details and open decisions: `docs/development/translations-review.md`. **Not Ready for release:** QUL records no licence, rights review is unreviewed, attribution is unknown, and no scholarly review has happened.

### Evidence log: offline lifecycle (#79)

`bun run test:e2e:offline` (Chromium, context offline switch) now also checks: the manifest is complete and its icons load; cleared caches (simulated eviction) still give the offline page, and reading recovers once online; and only public reader pages and static assets are cached, never other pages or non-GET requests. The eviction test found a gap: with `offline.html` also gone the worker answered with nothing and the browser showed its own error page. `public/sw.js` now falls back to a built-in offline page. Manual install and update checks (I1 to I4) were added to `docs/development/offline-manual-verification.md`. **Not Ready for release:** the manual checks (real network loss, real devices, other browsers, install, update) have not been run, and the owner's lifecycle sign-off is outstanding.


### Evidence log: readiness queue (#94/#112, 2026-12-30)

Shipped to production since the 2026-12-19 record above (main `de0b98f`,
Deploy #56): Sources & Attributions page (#116, attribution is not rights
clearance), Lighthouse budgets + blocking dependency audit (#39; the audit
gate caught and forced a fix for a newly published minimatch advisory),
corpus integrity validation (#13; canonical comparison still gated),
auth/RLS audit + hosted migration (#10; Layer 2 hosted verification still
owed), reader acceptance matrix (#78; 21/30 capabilities verified, gaps
G1-G10 owned), offline/PWA hardening (#11/#79; real-device checks owed),
and WCAG 2.2 axe expansion (#35; manual keyboard/screen-reader/RTL
checklist not yet run). None of this promotes any capability to
**Ready for release**: rights review (#9), manual accessibility evidence,
hosted auth verification, monitoring (#36), edge verification (#92) and
backup/restore (#75) remain open. Update 2027-01-01: #74 signed off
with nine named exceptions and #93 MVP exit declared as v1.0.0 with
those exceptions carried forward; still no capability is Ready for
release and content rights are not cleared.

Flag-safety audit (#112) at this revision: 39 of 42 flags `true`, social
OAuth off, values snapshot-pinned; protected capabilities are not flags;
server boundaries re-check flags (study/search/verse-resources APIs, auth
actions, page routes); flags are availability, not authorization (RLS
unchanged). One defect class found and recorded, not silently fixed by
flipping values: `homeResourceDiscovery`, `homePersonalization` and
`homeTrustContent` have **no consumer** in the current home shell, so
disabling them would hide nothing. `flag-consumers.test.ts` pins that set
exactly; wiring them to real sections or removing them is owned by
#94/#110. Stale e2e titles implying runtime rights gating were reworded
to flag-off wording (reader matrix gap G3 closed).

---

## 7. Milestone Readiness Review

Before a release, the release owner records this review in #94 and carries the outcome into #74:

1. List every capability requested for the release and its current lifecycle status.
2. Confirm each has a GitHub milestone association, or is a documented prerequisite that is not user-facing.
3. Confirm every **Ready for release** claim links acceptance, CI, E2E, accessibility, security/rights/educator evidence and the implementing PR.
4. Confirm capabilities that are off (currently social OAuth) are unreachable through direct routes or server/data endpoints, and that enabled capabilities are listed as enabled-by-owner-decision, not Ready.
5. Confirm the protected guest reader works with every optional capability disabled and without Supabase, email or CAPTCHA.
6. Confirm the exact deployed flag values and provider configuration; repository defaults are not deployment evidence.
7. Record the enabled list, disabled list, known limitations, owner approval, go/no-go decision and rollback plan.

If the milestone association cannot be verified in GitHub, the capability is not authorized for enablement until the association is confirmed.

---

## 8. Release Record and Rollback

The release record (owned by #74) must include:

- release version, date and owner approval;
- exact enabled capabilities and deployed flag values;
- exact translation/transliteration editions and interface locales, if any;
- enabled authentication methods and providers, or an explicit statement that accounts are disabled;
- rights/attribution evidence for every published resource;
- accessibility, security, RLS, safeguarding and performance evidence;
- known limitations and unsupported coverage;
- explicitly disabled/deferred capabilities;
- rollback or disable steps for each optional capability, including rebuild/redeploy requirements;
- post-release smoke tests for guest Quran reading and the enabled capability set.

Because flags are build-time code values in `featureConfig`, disabling a capability requires a reviewed code change, rebuild and redeploy, or a release rollback plan that the owner has verified. A failure after launch disables the affected optional capability or rolls back the release, and the incident and corrective issue are recorded.

---

## 9. Drift Protection

`apps/web/src/lib/features/feature-readiness.test.ts` checks that:

- this document keeps the lifecycle, readiness checklist, enforcement boundaries and current enablement record;
- the pull request template includes feature-readiness checks;
- the issue template captures parent epic, milestone, owner, evidence, flag/default and rollback;
- every optional flag and protected capability is registered here;
- [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md) maps its inventory statuses to the #94 lifecycle;
- [MVP_SCOPE.md](MVP_SCOPE.md) keeps the exact MVP-enabled and disabled/deferred dispositions.

When adding a capability, update the feature issue, this record, the capability matrix, the MVP scope where applicable and the flag registry in the same change. Any flag flip must update this record and `docs/feature-flags.md` in the same commit; `apps/web/src/lib/features/feature-config-snapshot.test.ts` pins the values so a flip cannot land unrecorded (ADR-022).
