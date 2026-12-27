# Search and audio review pack (#14, #9)

Prepared from the code and tests; **nothing here is a rights clearance or a quality sign-off.** Those need the owner (audio source credit and terms, #9) and a human reviewer (search result quality, #14). Neither flag is Ready for release (see `docs/FEATURE_READINESS.md`).

## Audio: what the code does today

| Item | Value (from `packages/quran-data/src/audio.ts`) |
| --- | --- |
| Provider | AlQuran Cloud CDN, documentation `https://alquran.cloud/cdn` |
| Delivery | External stream from `https://cdn.islamic.network`; no audio file is stored or copied in this repository |
| URL pattern | `/quran/audio/{bitrate}/{reciter id}/{global ayah number}.mp3` |
| Provider terms review | `UNKNOWN_QURAN_RIGHTS_REVIEW` (not reviewed) |
| Per-recording performance rights | `UNKNOWN_QURAN_RIGHTS_REVIEW` for every reciter (not reviewed) |

Reciters offered: Mishary Rashid Alafasy (`ar.alafasy`, 128), Mahmoud Khalil Al-Husary (`ar.husary`, 128), Mohamed Siddiq al-Minshawi (`ar.minshawi`, 128), Abdul Rahman Al-Sudais (`ar.abdurrahmaansudais`, 192), Abdul Basit Abdul Samad (`ar.abdulbasitmurattal`, 192), Maher Al Muaiqly (`ar.mahermuaiqly`, 128), Ali Al-Hudhaify (`ar.hudhaify`, 128), Hani Rifai (`ar.hanirifai`, 192), Saood Ash-Shuraym (`ar.saoodshuraym`, 64), Ahmed ibn Ali al-Ajamy (`ar.ahmedajamy`, 128), Muhammad Ayyoub (`ar.muhammadayyoub`, 128), Muhammad Jibreel (`ar.muhammadjibreel`, 128), Abu Bakr Ash-Shaatree (`ar.shaatree`, 128), Abdullah Basfar (`ar.abdullahbasfar`, 192), Ayman Sowaid (`ar.aymanswoaid`, 64), Mahmoud Khalil Al-Husary (Mujawwad) (`ar.husarymujawwad`, 128). All are Murattal except Al-Husary (Mujawwad). Each id/bitrate pair was probed on the CDN; Ibrahim Akhdar and Parhizgar have no files at any bitrate and `ar.abdulsamad` duplicates Abdul Basit, so they are not listed.

Behaviour tested end to end (`apps/web/e2e-reader/search-audio.spec.ts`, CDN intercepted, never contacted): the player shows only with `AUDIO` on; the stream URL matches the pattern above; Al-Baqarah 2:1 maps to global ayah 8; nothing is fetched until the reader presses play; a failed stream and an offline browser each show a message and reading continues; the credit link to the provider is shown; axe finds no violations. The Content Security Policy allows media only from the site itself, `blob:` and the CDN origin (`src/lib/platform/security-headers.ts`).

### Findings for the owner

1. **`AUDIO=true` streams even though every rights record is "unknown".** `isAudioStreamEligible` always returns `true` and the existing test "keeps streaming availability independent of rights metadata" pins that. The flag is the only gate. Decide whether that is acceptable, or whether the flag should also require a recorded clearance.
2. **Credit is minimal.** The page names the provider ("streamed from AlQuran Cloud") and links its documentation. It does not credit the reciters' recordings or state a licence, because none is recorded. What credit wording is required is for the owner to confirm with the provider's terms.
3. **No automatic check of the CDN.** Whether the five reciter files exist and play for every ayah is not tested (a live check would contact a third party). A reviewer should spot-check a few surahs per reciter.

## Search: what the code does today

`searchQuran` (`packages/quran-data/src/reader.ts`) normalizes both sides (NFKC, lower case, marks and tatweel removed, alef/hamza/ya/ta marbuta variants unified, punctuation to spaces), then scores: exact field 4, whole-phrase 3, substring 2, all words present 1. Ties are ordered by Quran position. Limit is clamped to 1 to 100; the page asks for 50. Translation and transliteration text is searched only when those flags are on.

Query set with expected ayahs: `packages/quran-data/src/search-quality.test.ts` (Basmalah with and without marks, Al-Fatihah 1:2, Ayat al-Kursi, Al-Ikhlas, transliteration, English phrase, empty and symbol-only input). Page behaviour: `e2e-reader/search-audio.spec.ts` (results link to the ayah, empty and no-match states, 50-result cap, query text is escaped, repeated `q` parameter, `noindex`, axe).

### Findings for the reviewer

1. **Known gap:** the Uthmani text writes some words with a dagger alef (for example "العلمين"), which is removed as a mark. A reader typing the usual spelling "العالمين" gets no result. A simple fix would break other words (for example "الرحمن"), so it needs a deliberate design (for example an alias list or a second searchable spelling). Pinned by a test so a change is noticed.
2. **Short queries are broad.** A single letter such as "a" returns 100 matches from transliteration and translation text. Consider a minimum length.
3. **No stemming or fuzzy matching.** Different forms of a word are different searches. That may be acceptable; it is a product choice.
4. Result quality beyond the fixed query set (relevance for real user queries) needs a human review with real queries.
