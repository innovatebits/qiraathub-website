# QUL and companion-resource provenance audit

**Audit date:** 2026-12-05  
**Repository baseline:** `main` at `4b70ed6c51148302682bef459cab4b04e801c1f6`  
**Purpose:** Record what repository evidence establishes about imported Quran and companion resources. This is an engineering provenance inventory, not legal advice, a scholarly certification, or a grant of permission.

## Executive findings

1. The current checked-in datasets identify QUL as the source channel for the Arabic Quran corpus, Saheeh International translation, English transliteration, English word-by-word translation, tafsir export, Surah metadata and Surah-header artwork. Most exact source editions are identified, but source catalogue pages and rights holders are not independently evidenced in this repository audit.
2. **No reviewed QUL resource is marked rights-approved.** The checked-in metadata has `license: null`, `rightsReview.reviewStatus: "unreviewed"`, unknown attribution and unknown permissions for public display, redistribution, offline caching and commercial use. Do not treat public downloadability as permission.
3. The transliteration metadata points to a generic QUL catalogue URL and does not record a stable resource ID or a precise edition/version. This is a provenance gap.
4. The tafsir export is explicitly described by its importer as a user-supplied local export; its exact QUL catalogue entry and original rights holder are not independently verified.
5. The word-by-word dataset records 77,432 word positions, 83,665 entries, 77,429 English glosses and three missing glosses (`2:181:4`, `8:6:5`, `13:37:9`). The importer checks these expected totals; this is structural coverage evidence, not a linguistic accuracy review.
6. The 113 Surah-header SVGs contain creator credits for Naveed Ahmad and Muath Ahmed Ibn-Hassan and a “CC BY 4.0” statement in the SVG files. The importer deliberately keeps the resource's overall rights status unknown because QUL's resource page does not provide copyright information. The embedded notice is evidence to investigate, not a completed rights decision.
7. Juz boundaries have separate provenance: Quran.com Content API v4, cross-checked against Quran411. The file explicitly records its licence as unknown.
8. This inventory is limited to checked-in Quran data and import scripts. It does not establish a complete inventory of runtime audio/recitation URLs, fonts, third-party dependencies, all static assets, CDN-delivered resources or browser network requests. Those require a separate runtime/build-output audit.

## Resource inventory

| Resource | Repository evidence | Provenance quality | Rights state in repository | Validation currently evidenced |
|---|---|---|---|---|
| Arabic Quran corpus | `data/quran.json`; raw `source/uthmani-simple.json`; QUL resource 82; edition string “Uthmani Simple (Ayah by Ayah, Hafs, Me-Quran)” | QUL resource ID and edition string recorded; upstream artifact version/retrieval settings not fully recorded as a reproducible source manifest | Unreviewed; licence null; all permissions unknown | Importer builds schema-validated corpus; structural validator checks 114 Surahs, 6,236 Ayahs, counts/order and source checksum. Independent canonical comparison is not implemented |
| Saheeh International translation | `data/companions.json`; raw `source/saheeh-international-simple.json`; QUL translation resource 193 | Named translation and QUL resource ID recorded | Unreviewed; licence null; permissions unknown | Companion importer and bundle schema; 6,236 verse keys recorded |
| English transliteration (Tajweed) | `data/companions.json`; raw `source/english-transliteration-tajweed-simple.json`; generic QUL transliteration URL | **Incomplete:** no stable QUL resource ID, publisher/author, detailed transliteration convention or edition/version recorded | Unreviewed; licence null; permissions unknown | Companion importer and bundle schema; 6,236 verse keys recorded. No phonetic/teaching accuracy review evidenced |
| English word-by-word translation | `data/word-by-word-source.json`; raw `source/english-wbw-translation.json`; QUL translation resource 92 | Resource ID recorded; three gloss omissions explicitly documented | Unreviewed; licence null; permissions unknown | Importer validates 6,236 verse markers, 77,432 word positions, 83,665 entries, 77,429 glosses and exact missing-gloss keys |
| Abridged Explanation of the Quran (tafsir) | `data/tafsir-source.json`; raw `source/abridged-explanation-of-the-quran.json` | **Incomplete:** importer says user-supplied local export; exact QUL catalogue entry and original rights holder not independently verified | Unreviewed; licence null; permissions unknown | Importer builds 6,236-ayah index; no scholarly review/tafsir edition verification evidenced |
| Surah metadata | `data/surah-metadata.json`; raw `source/quran-metadata-surah-name.json`; QUL resource 70 | QUL resource ID recorded | Unreviewed; licence null; permissions unknown | Importer builds metadata; current file contains 114 Surahs and names/revelation metadata |
| Surah-header SVGs | `data/surah-header-source.json`; raw `source/surah-name-header-svg.zip`; QUL resource 592; 113 files for Surahs 2–114 | QUL resource ID and file count recorded; SVGs carry creator credits and CC BY 4.0 text | Metadata deliberately remains unreviewed; licence field null; permissions unknown pending confirmation | Importer checks exact file set, SVG structure, creator credit/licence notice and rejects script/foreignObject/event handlers/external href patterns |
| Juz boundaries | `data/juz-boundaries.json` | Quran.com Content API v4 URL and Quran411 verification URL; retrieval date 2026-11-25; edition says endpoint default configuration | Explicitly unknown | Current structural validator checks Juz index contiguity; no independent scholarly review of boundary mapping evidenced |
| Audio / recitation | No audio source manifest or audio file appears in the audited `packages/quran-data/src/data` inventory | Not established by this data-package audit; runtime audio provider/URLs still need tracing | Unknown until runtime/provider inventory and terms review | No audio-specific provenance or rights validator identified in this audit |
| Fonts, icons, illustrations, other static assets | Not covered by the Quran data inventory above | Requires separate public asset, dependency, build output and runtime inventory | Not assessed here | Not assessed here |

## Import and provenance behavior

- `scripts/import-qul-quran-data.ts` computes SHA-256 over the local source bytes, records a verification timestamp, preserves previous rights metadata and builds the Quran corpus.
- `scripts/import-qul-companions.ts` imports Saheeh International and English transliteration, computes source hashes and preserves prior rights review state.
- `scripts/import-qul-study.ts` imports tafsir and word-by-word data, computes hashes, records source metadata and enforces the expected word/gloss counts and three missing-gloss keys.
- `scripts/import-qul-surah-metadata.ts` imports QUL Surah metadata and records a checksum.
- `scripts/import-qul-surah-headers.ts` validates the 113 SVG entries and embedded notices, computes an archive checksum and writes public SVGs.
- `preserveQuranSourceRights` is used by importers to preserve existing review decisions; the current metadata nevertheless remains unreviewed.
- The SHA-256 values in metadata establish integrity of the checked-in local source bytes against the recorded digest. They do not independently prove the source publisher, upstream version, download date/settings or legal rights.

## Gaps and required follow-up

### P0 — rights and publication gate (#9)

- Obtain authoritative terms/permission evidence for every exact resource and intended use: public display, reproduction/hosting, redistribution, offline/PWA caching, modification, streaming and commercial use.
- Confirm rights holder, exact attribution, notice placement and any conditions. Have a qualified legal reviewer/authorized owner record the decision.
- Keep each resource unavailable for production distribution when the intended use is not explicitly cleared. A UI feature flag alone is not sufficient if the resource remains bundled or cached.
- For the SVG collection, investigate the file-level CC BY 4.0 notices and confirm that the named creators/licensor had authority and that the notice applies to all 113 files and the intended uses.
- Resolve the tafsir export's exact edition, catalogue record, publisher and rights holder before distribution.

### P0 — source identity and content verification (#13)

- Add immutable source manifests for each import: exact upstream URL/resource ID, edition/version, retrieval timestamp, original archive filename, archive SHA-256, extracted-file SHA-256, export options, source language/script/convention, transformation steps and reviewer.
- Correct the transliteration record with a stable resource identifier and precise convention/edition, or mark it as a locally supplied export with the uncertainty stated.
- Obtain qualified review of Arabic script/transmission identity. Do not infer equivalence from labels such as “Uthmani”; do not normalize, strip diacritics or alter source text to force comparison.
- Add independent validation for translation/transliteration verse coverage and content-level anomalies, while keeping structural checks distinct from scholarly approval.
- For word-by-word content, retain explicit missing-gloss records; do not invent the three glosses. Add word-token alignment and language-quality review.
- For tafsir, verify exact source/edition and require qualified scholarly/editorial review; structural 6,236-key coverage is not correctness.
- Review Surah metadata and Juz boundaries against an independently approved reference, with explicit policy for differences.
- Complete a runtime/build inventory for audio providers, fonts, assets, external APIs and service-worker caches.

### Release gate (#74, #93, #94)

- Reconcile this inventory with the exact MVP content list. Do not assume every checked-in resource is MVP-approved.
- Record source, edition and attribution information for each resource.
- Confirm source credits remain visible and source inventory is preserved across runtime and offline builds.
- Do not mark corpus validation or legal release gates complete based only on hashes, schema checks or CI passing.

## Evidence limits

This report is based on the checked-in default-branch files and import scripts named above. It did not download QUL source archives, independently verify live catalogue contents, inspect private permissions, perform a legal review, compare the Quran text against an approved independent reference, run import scripts, inspect deployed network traffic or certify recitation/transliteration/tafsir correctness. No source data was modified as part of this audit.


## Product-owner source acceptance — 2026-12-05

The product owner explicitly confirmed that the project should **treat every resource in this audit as accepted for QiraatHub MVP project use and proceed on that basis**. The scope includes all audited QUL-derived resources and the separately sourced Quran.com/Quran411 Juz-boundary data: Arabic Quran text, Saheeh International translation, English transliteration, word-by-word content (including the three explicitly missing glosses), tafsir export, Surah metadata, Surah-header SVGs and Juz boundaries.

This is a project-scope and source-selection decision by the product owner. It is **not** independent legal advice, third-party licence verification, confirmation that every intended redistribution/display/cache/commercial use is permitted, scholarly certification, or content-accuracy approval. It does not change the underlying resource metadata: QUL-derived entries with `license: null` and `rightsReview.reviewStatus: "unreviewed"` remain unchanged; the Juz-boundary licence remains unknown.

Operational consequences:
- The team may continue MVP engineering and integration work using these selected source datasets, while preserving their provenance and source notices.
- Do not describe any resource as legally cleared or licence-verified solely because of this owner decision.
- Preserve source provenance and attribution in public and offline delivery. Licence and redistribution questions are tracked separately and are not automatic resource-enablement blockers under the current product policy.
- Keep content correctness, canonical comparison, transliteration/translation/tafsir review and structural validation separate from this source acceptance.
- The approval does not extend to audio providers, fonts, icons, illustrations, runtime-loaded assets or other resources not inventoried in this audit. Those remain outside the confirmed source-acceptance scope until inventoried and decided.

Related decision: ADR-017. Related release and governance issues: #9, #13, #74, #93 and #94.


## User-facing provenance and attribution presentation policy — 2026-12-05

Per [ADR-018](../decisions/ADR-018-user-facing-provenance-and-attribution-presentation.md), internal values such as `license: null`, `rightsReview.reviewStatus: "unreviewed"`, "unknown" and "unverified" are governance metadata, not ordinary learner-facing labels. Do not automatically render these values as warnings, badges or selector copy in the Quran reader, translation/transliteration selectors or learning UI.

This is a presentation and provenance decision. It does not claim that licence or redistribution terms were reviewed. Keep source and edition records in the internal audit and provide readable source/provider credit in the appropriate user-facing location. Licence and redistribution questions are not automatic runtime or feature-enablement blockers under the current product policy. No resource metadata or application code was changed by this policy update.
