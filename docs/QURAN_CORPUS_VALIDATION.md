# Quran corpus validation standard

**Status:** Approved validation direction; reference-edition selection remains a required implementation prerequisite.
**Decision basis:** Product-owner confirmation on 2026-12-05; ADR-015.
**Owner:** Product owner / repository maintainers.
**Related:** #13 (corpus integrity and CI), #9 (content rights), #76 (editorial review), #73 (capability inventory), #93 (MVP scope), #94 (release gates).

## Purpose

QiraatHub uses strict, independent validation of Quran data against a pinned canonical reference dataset. Files must not validate themselves, and a structurally valid dataset is not automatically scholarly-approved or rights-cleared.

## Reference dataset requirements

Before implementing canonical comparison, record the exact reference edition, script/transmission scope, publisher or authoritative custodian, source URL, immutable release/version, retrieval date, checksum algorithm and checksum, permitted validation use, and qualified reviewer approval. Store a reproducible reference manifest in version control or another immutable, reviewable location. Do not infer the reference from the candidate corpus or select an edition merely because it is already imported.

The product owner and qualified Quran-text reviewer must approve the exact reference identity and scope before the comparison is treated as authoritative. Until then, structural checks may run, but canonical-equivalence status must remain explicitly unverified.

## Validation coverage

### Canonical Arabic text and structure

- All 114 Surahs are present exactly once and in canonical order.
- The reference corpus contains the expected 6,236 Ayahs for the selected canonical edition; per-Surah Ayah counts are compared to a pinned reference manifest, not inferred from the candidate files.
- Every Ayah has a stable, unique canonical identifier and correct Surah/Ayah address.
- No missing, duplicate, orphaned, reordered or empty Ayah records.
- Arabic text is compared exactly under the selected edition's documented representation rules. Do not normalize, strip diacritics, rewrite glyphs, alter pause marks or auto-correct content to make a comparison pass.
- Any known representation differences must be explicit, versioned and approved; no broad normalization is permitted.

### Quran metadata

- Validate Surah names/numbers, Ayah counts and available revelation metadata.
- Validate Juz boundaries and coverage, page mappings where present, Hizb/quarter markers, rub/el hizb, sajdah markers and other supplied structural metadata.
- Validate ordering, range bounds, referential integrity and coverage against the pinned reference manifest.
- Do not claim 604-page Mushaf fidelity or page-accurate pagination unless the exact edition and page mapping are separately verified (see #12).

### Companion resources

Validate each translation, transliteration, word-by-word gloss, tafsir record and audio reference independently:

- Stable source/resource identity, edition/version, language, provider/reciter metadata and provenance.
- Valid Surah/Ayah/word references; no orphaned or duplicate identifiers.
- Expected coverage and ordering against that resource's own pinned manifest.
- Required fields, non-empty content where expected, schema validity and deterministic import/output.
- Translation/transliteration alignment to canonical Ayah IDs; word-level alignment to canonical word IDs where available.
- Tafsir references preserve their intended verse/context linkage.
- Audio references have valid identifiers, provider/reciter metadata and well-formed locations; existence/availability checks must be deterministic and must not silently substitute another recording.
- Missing companion resources are reported explicitly; do not invent content or fill gaps automatically.

## Rights and scholarly review are separate gates

Structural and canonical validation does not grant permission to display, redistribute, stream, bundle or cache content. #9 owns resource-specific rights evidence and release eligibility. Qualified Quran-text, translation, transliteration, tafsir and gloss review remains a separate human approval where applicable. Rights-pending resources must remain unavailable for the unapproved use even when their data passes validation.

## CI contract

Required CI checks must:

1. Run the canonical corpus validator on every pull request to main and every push to main.
2. Run companion-resource and metadata validators for all checked-in supported categories, including the categories selected in #13.
3. Validate source manifests and generated artifacts deterministically; fail on drift where generated outputs are committed.
4. Run positive tests against the approved pinned reference and negative fixtures for missing/duplicate/reordered Surahs or Ayahs, altered Arabic text, invalid metadata boundaries, orphaned references, misaligned translation/transliteration, invalid word references, malformed tafsir references and malformed audio metadata.
5. Prove validators are read-only with respect to canonical source data; validation must never rewrite or auto-correct source content.
6. Emit actionable diagnostics identifying resource, stable identifier and invariant without dumping unnecessary protected content.
7. Be a required branch-protection check and a release-gate prerequisite; a skipped, cancelled or absent validator is not a pass.
8. Run independently of Supabase, Cloudflare credentials, network availability and production services. Any remote availability probe must be a separate non-blocking diagnostic unless explicitly approved.
9. Keep content-rights validation distinct from structural validation. Release eligibility must also satisfy #9 and #94.
10. Pin validator/runtime dependencies sufficiently for reproducible results.

## Required test fixtures

Use synthetic/minimal fixtures rather than altering real Quran text. Include valid baseline fixtures and negative cases for each invariant. Tests must demonstrate that a one-character Arabic text change, diacritic/pause-mark change where significant to the chosen representation, missing/duplicate/reordered Ayah, wrong Surah count, invalid Juz/page range, orphaned translation/transliteration/word/tafsir/audio reference and malformed resource manifest all fail as expected.

## Completion evidence

- Approved reference manifest with exact edition/version/checksum and qualified review record.
- Documented invariant matrix for all selected resource categories.
- Unit/fixture tests including negative cases.
- CI workflow showing validator execution on PR and main push.
- Required-check/branch-protection evidence.
- Sample failure output and successful run tied to a commit SHA.
- Evidence that source data is unchanged by validation.
- Rights and scholarly-review status reported separately, with unresolved items still release-blocking as applicable.

## Explicit non-goals

- No automatic correction or normalization of Quran text.
- No inferred license or legal clearance.
- No claim of page-accurate 604-page Mushaf mapping without separate edition evidence.
- No requirement to block unrelated code changes on future, non-MVP datasets that are not shipped; all resources selected for a release must pass their applicable checks.

## Proposed reference candidate under review (2026-12-05)

The product owner authorized evaluation of **Tanzil Quran Text (Uthmani, Version 1.1)** as the independent reference candidate. This is not final canonical-source or scholarly approval.

Publisher documentation:

- Download/terms: https://tanzil.net/pub/download/index.php
- Version history: https://tanzil.net/docs/text_updates
- Download format guidance: https://tanzil.net/docs/download

Tanzil identifies Version 1.1 as released 2021-02-12. Its terms permit verbatim copying/distribution and use in websites/apps with clear Tanzil attribution and a link to tanzil.net; changing the text is prohibited and the copyright notice must be retained in copies/substantial derived files. The selected exact output options and downloaded bytes must be pinned; a version label alone is not a reproducible reference.

Before treating this as authoritative, record the exact artifact and SHA-256, retrieval date, output options, script/transmission/riwayah scope, reviewer identity/approval, and permitted validation use. In particular, do not infer the riwayah solely from “Uthmani”. Do not strip diacritics, pause marks or otherwise normalize the candidate to manufacture a match. Keep rights review under #9 separate from technical and scholarly approval. Until then, canonical equivalence remains unverified.

## Implemented: structure-only cross-check (2026-12-13)

`bun run validate:quran-data` also compares the corpus structure with an independently sourced manifest, [`tanzil-uthmani-1.1-structure.json`](../packages/quran-data/src/data/reference/tanzil-uthmani-1.1-structure.json), using `packages/quran-data/src/structure-reference.ts`.

**What it checks (surah/ayah identity and counts only):** all 114 surahs present once and in ascending order; no surah outside the reference; every ayah `1..n` present exactly once, none out of range, in ascending order; per-surah and total counts (6,236); the hand-maintained `SURAH_AYAH_COUNTS` constants agree with the reference. Identity uses surah and ayah numbers, not array position. Each failure names the invariant and a stable `surah:ayah` identity.

**What it does not do:** it never reads or compares Quran text, and it does not normalize or repair anything. A pass is not evidence of canonical text equivalence, scholarly approval or rights clearance.

**Reference status:** the manifest is marked `candidate-structure-only`. It holds counts, retrieval metadata and the SHA-256 of the Tanzil XML export it was built from, and no Quran text. The export itself is not committed; its storage and redistribution are for #9 to review. Rebuild with `bun run scripts/build-structure-reference.ts <tanzil-uthmani.xml> <retrieved-yyyy-mm-dd>`.

**Text comparison is still open.** On 2026-12-13 the Tanzil plain-text variants (`uthmani`, `uthmani-min`, `simple`, `simple-clean`, `simple-min`, `simple-plain`) were compared exactly with the QUL "Uthmani Simple" corpus (resource 82): 0 to 1 of 6,236 ayahs matched for five variants and 362 for `simple-clean`. They are different orthographic conventions, so Tanzil cannot serve as an exact text oracle for this corpus without an approved, versioned representation mapping or a different reference (ADR-015; owner and qualified reviewer decision). The Tanzil plain-text export has no surah boundaries, so structure comes from its XML export.

## Implemented: companion/metadata alignment validation (2026-12-30)

`bun run validate:quran-data` (already a CI `checks` step) now also runs the
companion/metadata validators in `packages/quran-data/src/corpus-validation.ts`,
orchestrated read-only by `scripts/validate-quran-data.ts`. Diagnostics name
the resource, a stable `surah:ayah` (or `surah:ayah:word`) identifier and the
violated invariant, without dumping resource content. Synthetic negative
fixtures for every invariant class live in
`packages/quran-data/src/corpus-validation.test.ts`; they never read or mutate
corpus files, and validation itself writes nothing.

### Inventory validated on this main

| Category                       | Shipped form                                                                          | Validation now                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arabic corpus                  | `packages/quran-data/src/data/quran.json` + source export                             | Existing schema/counts, structure cross-check, source SHA-256 (unchanged)                                                                                                                                                                                                                                                                                                                       |
| Bundled companions             | Saheeh International, English transliteration (Tajweed) in `companions.json`          | Exact 6,236 verse-key alignment, non-empty text, source-export SHA-256 re-verified                                                                                                                                                                                                                                                                                                              |
| Translations                   | 49 editions × 114 per-surah files in `apps/web/public/translations/`                  | Exact verse-key alignment per surah (missing/duplicate/orphan rejected, duplicates detected in raw file text), non-empty text, manifest ↔ directory agreement, recorded source/edition/URL/SHA-256 presence                                                                                                                                                                                     |
| Transliterations               | 4 editions × 114 files in `apps/web/public/transliterations/`                         | Same as translations                                                                                                                                                                                                                                                                                                                                                                            |
| Tafsir                         | 4 editions × 114 files in `apps/web/public/tafsir/`                                   | Exact verse-key alignment; entries are non-empty text or an integer back-reference to the earlier ayah whose commentary covers it (target must hold text); per-edition back-reference counts pinned (abridged-explanation 20, ibn-kathir 4,334, jalalayn 0, maarif-ul-quran 3,159) so silent coverage changes fail                                                                              |
| Word-by-word                   | `word-by-word-validation.json` + gloss shards in `apps/web/public/_quran-data/surah/` | Per-verse word counts, marker positions, totals (77,432 positions, 77,429 glosses, 6,236 markers); shipped shard keys exactly match recorded positions; the three documented missing glosses `2:181:4`, `8:6:5`, `13:37:9` are pinned known gaps — any other missing gloss fails, and filling a pinned gap fails until a reviewed provenance change updates the pin. Glosses are never invented |
| Juz / Hizb / Rub / page starts | `juz-boundaries.json` (30), `hizb-rub.json` (60/240), `page-starts.json` (604)        | Counts, sequential numbering, canonical range, first boundary 1:1, strictly increasing starts; Juz ranges tile 1:1–114:6 contiguously. Internal consistency only — not edition/page fidelity (#12)                                                                                                                                                                                              |
| Surah metadata/info            | `surah-metadata.json`, `surah-info.json` (114 rows each)                              | Ordering, ayah counts agree with corpus, revelation order is a permutation, place/name presence; surah-metadata source-export SHA-256 re-verified                                                                                                                                                                                                                                               |
| Source exports in repo         | `packages/quran-data/src/data/source/`                                                | Recorded SHA-256 re-verified for the Arabic, Saheeh, transliteration, surah-metadata, word-by-word, abridged-tafsir and surah-header exports                                                                                                                                                                                                                                                    |
| Audio references               | 16 AlQuran Cloud reciter references in `audio.ts`                                     | Identifier shape/uniqueness, supported bitrates, names present. Shape only: availability and rights are not inferred and no network probe runs                                                                                                                                                                                                                                                  |

### Still unverified (explicit gaps)

- **Canonical text equivalence**: no approved independent reference comparison
  exists. The Tanzil Uthmani 1.1 candidate remains approved for review only;
  qualified reviewer + owner final approval and representation rules are
  outstanding (see above). Nothing here compares Arabic text to an oracle.
- **Library-edition source checksums**: the 49/4/4 library editions record
  source SHA-256 values, but their source exports are not in the repo, so the
  hashes are checked for presence/format only, not re-verified against bytes.
  The same applies to the recorded hizb and surah-info hashes. Juz and
  page-start provenance records no checksum at all.
- **Derived shards**: `_quran-data` surah shards are validated for gloss keys
  (above); their ayah text and bundled translation/transliteration copies are
  not yet cross-checked against `quran.json`/`companions.json`, and the
  `_quran-data/tafsir` copy is not cross-checked against the public tafsir
  edition. Regeneration reproducibility is not proven by this slice.
- **Glyph/font assets**: QPC V2 glyph fonts (604 files) and header SVGs are
  inventoried but not integrity-validated here beyond the header source
  export checksum; glyph layout import tests already exist separately.
- **Verse resources**: `verse-resources/*.json` currently ship empty
  (no sources, no verses); nothing to align yet.
- **Rights and scholarly review** remain separate gates (#9, #76): a pass
  here is structural/alignment evidence only, never rights clearance or
  scholarly correctness. Translation listing (52 entries) intentionally
  supersets the shipped library (49); the three listing-only editions ship
  no data and are not validated as editions.
