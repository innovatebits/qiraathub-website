# Editorial publishing, review and correction workflow

**Issue:** [#76](https://github.com/innovatebits/qiraathub-website/issues/76) · **Related:** #9 (rights), #13 (corpus integrity), #82 (lesson production), #77 (child safeguarding), #91 (correction intake), #11 (offline caches), [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) gate G14  
**Written against `main`:** 2026-12-13

> **Status: draft for owner review. The review kinds and thresholds below are proposals, not approved policy, and no reviewer, owner or staffing model is assumed.** Nothing here approves content, rights, scholarship or lessons. The lifecycle in section 3 is a tested contract in `packages/quran-data/src/editorial.ts`; **nothing calls it at runtime yet.**

## 1. What exists today, and one finding

| Area                                                | Today                                                                                                                                                                                                                                     |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source records                                      | Every resource carries `source`, `edition`, `url`, `sha256`, `verifiedAt` and a `rightsReview` (`reviewStatus`, `rightsHolder`, evidence, attribution, per-use permissions, reviewer role and date) in `packages/quran-data/src/index.ts` |
| Import safety                                       | Import scripts hash source files, preserve earlier review decisions (`preserveQuranSourceRights`) and validate counts; `validate:quran-data` checks the corpus and structure                                                              |
| Provenance audit                                    | [content-governance/QUL_RESOURCE_PROVENANCE_AUDIT.md](content-governance/QUL_RESOURCE_PROVENANCE_AUDIT.md)                                                                                                                                |
| Correction intake                                   | The contact form has a "report an error" category and a `contact_reports` table; no triage or response process is defined (#91)                                                                                                           |
| Lifecycle states, review approvals, version history | **Not in the data model.** Only `unreviewed`/`reviewed` rights status exists                                                                                                                                                              |

**Finding: rights are not a runtime gate.** `getFeatureAvailability()` returns the flags only. Rights gating was added on 2026-12-05 (`3eb56c0`) and removed on 2026-12-07 (`eecee34`, "record Quran sources as provenance rather than rights gates"). Several documents still described the gate and were corrected alongside this file. So today a flag set to `true` shows the resource with its source credit whatever its `rightsReview` says, and `offlineCaching` permission is not consulted when caching. #76's acceptance criterion "rights and review status can block publication and offline caching" is therefore **not met at runtime**; section 6 lists what meeting it would take. Which rule governs release is the owner decision recorded in the release checklist (section 8, decision 1).

## 2. Content classes, source of truth and proposed review

Review "kinds" are required kinds of review, not people. Rights and legal review is a separate track owned by #9 and is never satisfied by an editorial approval.

| Class                                | Source of truth today                       | Proposed required review kinds | Separate approver | Notes                                                                                                      |
| ------------------------------------ | ------------------------------------------- | ------------------------------ | ----------------- | ---------------------------------------------------------------------------------------------------------- |
| Canonical Arabic text                | `data/quran.json`, raw QUL source, checksum | Quranic-scholarly              | Yes               | Immutable in application use (section 5). Reference edition for validation still unapproved (#13, ADR-015) |
| Translation                          | `data/companions.json`, raw source          | Quranic-scholarly, linguistic  | Yes               | Interpretation needs qualified review                                                                      |
| Transliteration                      | `data/companions.json`, raw source          | Quranic-scholarly, linguistic  | Yes               | Source edition currently incompletely identified (provenance audit)                                        |
| Tafsir                               | `data/tafsir-source.json`                   | Quranic-scholarly              | Yes               | Origin of the export unverified                                                                            |
| Word-by-word glosses                 | `data/word-by-word-source.json`             | Linguistic                     | No                | Three known gloss omissions are recorded                                                                   |
| Audio and recitation metadata        | `audio.ts` provider and reciter records     | Recitation-quality             | No                | Provider terms and recording rights unreviewed (#9, #14)                                                   |
| Learning lessons and Arabic examples | Not implemented (#82, #85)                  | Educator, linguistic           | Yes               | Child-facing content also needs #77                                                                        |
| Interface localization               | Not implemented (#84)                       | Linguistic                     | No                |                                                                                                            |
| Public editorial copy                | Page content in `apps/web/src`              | Editorial                      | No                | Review status must never be worded as scholarly endorsement                                                |

## 3. Lifecycle and transitions

States: `imported`, `metadata-incomplete`, `rights-pending`, `editorial-review`, `specialist-review-required`, `approved`, `published`, `suspended`, `superseded`.

| From                         | Allowed next                                                                      |
| ---------------------------- | --------------------------------------------------------------------------------- |
| `imported`                   | `metadata-incomplete`, `rights-pending`, `editorial-review`                       |
| `metadata-incomplete`        | `rights-pending`, `editorial-review`                                              |
| `rights-pending`             | `editorial-review`, `metadata-incomplete`                                         |
| `editorial-review`           | `specialist-review-required`, `approved`, `metadata-incomplete`, `rights-pending` |
| `specialist-review-required` | `approved`, `editorial-review`                                                    |
| `approved`                   | `published`, `editorial-review` (a new version)                                   |
| `published`                  | `suspended`, `superseded`                                                         |
| `suspended`                  | `editorial-review`, `superseded` (never straight back to `published`)             |
| `superseded`                 | none                                                                              |

Rules enforced by `validateTransition` and `publicationBlockers` (tested, not wired):

- `approved` and `published` need **no blockers**: a resource ID, a version, source provider and exact edition, a checksum or immutable reference, a recorded rights review, known attribution, display and redistribution permitted, offline caching permitted (otherwise it must stay out of caches), and a current-version approval for every required review kind.
- **Approvals bind to a version.** A new version has no approvals until it is reviewed again.
- A rejected review blocks. For the separate-approver classes, the proposer cannot be the approver.
- The `rights-unreviewed` blocker is reported as its own code so the owner's release rule (decision 1) can relax rights blockers without touching the review rules.

## 4. Required resource record

| Field group | Required fields                                                                                                                                       | In the data model today                                                     |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Identity    | Stable ID, class, language and script, version                                                                                                        | Source id and edition string; no version or class field                     |
| Provenance  | Provider, creator or translator or reciter, exact edition, source URL, import date, checksum or immutable reference                                   | `source`, `edition`, `url`, `sha256`, `verifiedAt` (creator is not a field) |
| Coverage    | Ayah and word coverage                                                                                                                                | Checked by tests, not recorded per resource                                 |
| Rights      | Rights by use, attribution, evidence, reviewer role and date                                                                                          | `rightsReview` (display, redistribution, offline caching, commercial use)   |
| Editorial   | Lifecycle state, review approvals per kind and version, reviewer, date, decision, evidence link, known limitations, withdrawal and supersession links | **Not present** (`editorial.ts` defines the shape only)                     |

## 5. Corrections and withdrawal

- A report creates a **review item**; it never authorises a text change. Types: metadata correction, display defect, translation or transliteration correction, lesson correction, canonical-text concern.
- **Canonical Arabic text** is never normalised, regenerated, autocorrected or replaced. A concern goes to qualified Quranic review, and a changed source file goes through the update workflow in [QURAN_CORPUS_VALIDATION.md](QURAN_CORPUS_VALIDATION.md): acquire, verify provenance, inspect the diff, import, validate, review samples, update version and checksum. Git history is the immutable record; raw source files are kept.
- **Withdrawal:** a suspended resource must stop new publication and cache fill and show a safe unavailable state. Today that means setting its flag to `false` and redeploying (flags are build-time), and bumping the service-worker cache so stored copies are dropped, in line with `docs/OFFLINE_AND_SYNC.md`. There is no per-resource switch.
- **No response-time commitment** is made. Intake, triage ownership and any SLA belong to #91 and need owner approval.
- Keep learner data out of editorial tooling and analytics.

## 6. What meeting #76 fully would still take

1. Owner approval of section 2's review kinds and separate-approver rule (or replacements).
2. A decision on the rights rule (release checklist decision 1); if rights must block, the removed gate would need restoring for the chosen uses, including `offlineCaching` in the cache path.
3. Persisting version, lifecycle state and approvals alongside each resource in version control, and calling `validateTransition` from the import and release path. This needs a schema decision.
4. A correction-intake process and owner (#91), and a way to withdraw one resource without a full redeploy if the owner wants it.
5. Qualified, named reviewers. None are assumed or recorded.

## 7. Decisions for the owner

1. Approve or change the review kinds and thresholds in section 2.
2. Confirm the rights rule for release (see the finding in section 1). **Decided by the owner in chat, 2026-12-13; not yet reflected in the issue or ADR text.** The owner chose provenance and visible credit (ADR-017), so rights are not a runtime gate and the removed gate is not restored.
3. Decide who may propose, approve, publish and suspend each class (names or roles).
4. Decide whether per-resource withdrawal without a redeploy is required. **Decided by the owner in chat, 2026-12-13; not yet reflected in the issue or ADR text.** Not required for MVP: withdraw by setting the flag to `false`, redeploying and bumping the service-worker cache.
5. Decide where version and state live (data files, or a separate register).
