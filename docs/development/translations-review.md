# Translation and transliteration review pack (#9, #81, #17)

Prepared from the code and tests. **It is not a rights clearance and not a scholarly review.** Both flags stay off in production until the owner records those decisions. Neither flag is Ready for release (`docs/FEATURE_READINESS.md`).

## What ships today

One edition of each, from the Quranic Universal Library (QUL), stored in `packages/quran-data/src/data/companions.json` with the original export kept in `data/source/`:

| Edition | Flag | Source record | Licence recorded | Rights review | Attribution |
| --- | --- | --- | --- | --- | --- |
| Saheeh International (English translation), QUL resource 193 | `TRANSLATIONS` | `https://qul.tarteel.ai/resources/translation/193` | none (`null`) | unreviewed | unknown |
| English Transliteration (Tajweed) | `TRANSLITERATION` | `https://qul.tarteel.ai/resources/transliteration` | none (`null`) | unreviewed | unknown |

The settings page offers only "Saheeh International" or "Arabic only"; there is no second translation.

## Evidence now in the repository

- `packages/quran-data/src/companion-coverage.test.ts`: each edition has an entry for all 6,236 ayahs and no extra keys; no empty, padded, double-spaced or markup-bearing text; every verse equals the recorded source file and that file matches its recorded SHA-256; rights stay recorded as unreviewed and unknown (pinned, so a recorded review has to update the test with its evidence).
- `apps/web/e2e-reader/companions.spec.ts`: on a flag-on build, surahs 1, 2, 36 and 114 show a translation and a transliteration for every ayah; the transliteration is marked `lang="en-Latn"`; the "Content editions and sources" list names both editions with catalogue links.
- Flag-off behaviour (no companion text anywhere) is in `e2e/home.spec.ts` and `feature-availability.test.ts`.

Checked by mutation: breaking a verse, dropping a key, or hiding one ayah's transliteration each fail these tests.

## Open decisions (owner or reviewer)

1. **Rights and credit.** QUL records no licence for either edition. The translation's own publisher terms are what matter; the owner must record a review (rights holder, evidence, permitted uses, attribution text). Until then the sources list links the catalogue record but shows no credit line.
2. **Offline caching.** Offline caching of companion text is also "unknown" in the record; the offline phase must not cache it until that is decided.
3. **Scholarly review.** Nobody has reviewed the translation wording or the transliteration scheme (the tajweed-style scheme is a reading aid, which the settings page already says). That is a human review.
4. **More editions.** The roadmap's wider edition coverage (#81) needs a decision on which editions, then each needs its own source record and review. Not started.
