# Search and recitation audit (#14)

Reviewed on main `6e70e9d` (2027-01-02). Assessment slice; rights status is
unchanged throughout: attribution is not clearance (#9).

## Search: implemented

- Entry points: header `SearchDialog` (quick results via `GET /api/search`,
  limit 8, query capped at 100 chars, 404 when the `search` flag is off) and
  the full `/search` page. Voice search exists (`voice-search.ts`,
  `VoiceSearchButton/Form`); automated coverage is unit-level only.
- Engine: shard-backed `store.ts` in production, legacy in-bundle
  `reader.ts` kept behaviour-identical (`shards.test.ts`). Fields indexed per
  ayah: Arabic text, Saheeh International translation and English
  transliteration, the companion fields searched only when their flags are
  enabled. Other catalogue editions are not search-indexed.
- Normalization (`search-normalize.ts`, matching-only): NFKC, lowercase,
  marks/tatweel stripped, alef variants folded to bare alef, hamza carriers
  folded, teh marbuta to heh, punctuation to spaces. Displayed and canonical
  text are never rewritten.
- Ranking: exact field 4, whole-word phrase 3, substring 2, all-tokens 1;
  ties by corpus position. Results carry stable surah:ayah identity and link
  to the ayah anchor. Surah-name matches (`surah-search.ts`) are returned
  separately by the API.
- Query set: `packages/quran-data/src/search-quality.test.ts` pins expected
  ayahs and top-N bounds for Arabic with/without marks, transliteration,
  translation phrase, empty/no-match, flag gating, limit clamping, dedupe.

## Search: fixed in this slice

- Known gap closed: the standard full-alef spelling of a word the Uthmani
  text writes without that alef (last word of 1:2) returned no results. The
  index now also carries an alef-stripped variant; alef-stripped matches are
  capped below exact phrase matches so exact spellings still rank first
  (pinned by test). Both spellings now rank 1:2 first.

## Search: remaining

- Only one translation/transliteration edition is indexed; locale-aware
  search scope (#17/#81) is not implemented.
- No matched-resource label per result beyond the fields returned; study and
  verse-resources ship empty (matrix G4), so nothing there is searchable.
- Voice search has no browser/device verification; manual a11y/RTL review
  remains (#35). Performance on low-powered devices is unmeasured; the index
  is built in memory from the search asset on first use.

## Recitation: implemented / unverified

- `AyahAudioPlayer.tsx` with 16 reciters credited on the attributions page
  (provider AlQuran Cloud, distinct from reciters). Per-ayah external audio
  references; no fabricated timestamps or alignment highlighting.
- Rights: reciter/provider attribution is recorded; streaming/redistribution
  permission is not cleared (#9). No new reciter or provider may be added
  without that review.
- Unverified: playback state machine under rapid navigation/unmount,
  slow-network/offline behaviour, and real-device listening are not covered
  by automated tests beyond component/unit level; manual checklist remains.
- Out of scope by design: Qira'at curriculum, pronunciation/Tajweed grading,
  repeat/speed/background enhancements until separately decided.

## Priorities

1. Manual device/a11y verification of voice search and playback (#35/#94).
2. Matched-resource labelling and locale-aware scope with #17/#81.
3. Playback failure/retry tests before any player enhancement.
