# Reader parity spec: quran.com/al-fatihah (shell, surah page, home and verse pages built; glyph script blocked on rights)

**Status:** draft. Observations only; no quran.com code or assets are copied. Measured on 2026-12-13 in a 1024 px-wide browser pane. 375 px and 768 px measurements, the settings drawer, navigation drawer, search modal and Reading view are **not yet captured**.

## Decisions (from the product owner)
- Data stays on QUL (Tarteel); no Quran Foundation API at runtime.
- Match layout, UI, typography, interactions and glyph script. Keep QiraatHub's own logo, name and copy.
- Scope: surah page plus global shell.

## Observed: script rendering
- Each word is one private-use character (example `U+FC41` for 1:1:1) with `data-word-location="1:1:1"`, drawn in a per-page font named `p1-v2` (page 1). Computed size 26.88 px, line-height 46.85 px, colour `rgb(0, 22, 61)`.
- Page data per word (QUL totals 83,668 words incl. ayah-end markers, 6,236 verses, 604 pages; pages 1 and 2 have 8 lines, others 15): `codeV2`, `pageNumber`, `lineNumber`, plus `qpcUthmaniHafs` and `textUthmani` for text/search/copy. Verse data: `hizbNumber`, `rubElHizbNumber`, `rukuNumber`, `juzNumber`, `pageNumber`.
- Surah names use a separate icon font (`surahnames`). Other loaded fonts: Figtree (UI).

## Observed: tokens and layout (1024 px)
| Item | Value |
| --- | --- |
| Body font | Figtree, "Helvetica Neue", Helvetica, Arial; 16 px / 21.66 px |
| Text colour | `#00163d` |
| Background | `#fff`; hairline border `#ebeef0` |
| Accent (success-medium) | `#2ca4ab` |
| Navbar | height 53 px, background `rgb(230, 236, 243)` |
| Announcement bar | above the navbar (QiraatHub's own copy only) |
| Surah heading | h1 24 px / 600; translated name h2 24 px / 500, colour `#666` |
| View tabs (Verse by Verse / Reading) | pill, radius 15 px, background `rgb(244, 245, 246)`, 27 px high |
| Verse row | verse link `1:1`, then play / bookmark / copy / share / note / more; translation below; row actions Tafsirs, Lessons, Reflections, Answers |

## QUL resources needed (verified on qul.tarteel.ai, 2026-12-13)
| Need | QUL resource | Notes |
| --- | --- | --- |
| Per-page glyph fonts | QPC V2 Font (`/resources/font/qpc-v2-font`) | 604 files, woff2 total 93.3 MB (avg about 155 KB per page); download needs a free QUL account |
| Word codes | "QPC V2 Glyph - Word by Word" (Quran script) | listed as needed by the font page |
| Page and line layout | "KFGQPC V2 layout (1421H print)" (Mushaf layout) | provides page and line mapping |
| Surah name font | Surah name font v1/v2 | replaces or complements current header SVGs |

**Licence: "Not yet confirmed" on every page checked; QUL says to treat it as all rights reserved until confirmed.** Do not commit fonts or word data until the publisher's terms (King Fahd Complex / KFGQPC) are recorded in `docs/CONTENT_RIGHTS_REGISTER.md`. This is an assumption to verify with legal review, not a clearance.

## Open items
1. Someone with a QUL account must download the QPC V2 woff2 files, word-by-word script and layout JSON (account download; I did not sign in or download).
2. Capture the remaining viewports and components listed above.
3. Decide font delivery: 93 MB is too large to bundle in the Worker; plan object storage/CDN with per-page lazy loading, and an offline strategy in `public/sw.js`.

## Implementation status (2026-12-13, after parity phases A to F)
Everything below is behind `NEXT_PUBLIC_FEATURE_READER_V2` and does not change the existing design when off. Some buttons and sections also depend on their own flags (audio, bookmarks, notes, word-by-word, search, transliteration, surah headers). Nothing is cleared for production; see "Release blockers" in `QURAN_COM_PARITY_PLAN.md`.

| Area | State |
| --- | --- |
| Glyph layout importer (`packages/quran-data/src/glyph.ts`) | Done; output is git-ignored (rights unconfirmed) |
| Header, navigation drawer, tokens | Done |
| Figtree font | Done: self-hosted Latin variable WOFF2 (OFL); file provenance not yet verified against upstream |
| Header search dialog (`GET /api/search`, live results, no-JS link to `/search`) | Done |
| Footer | Done |
| Light/dark/match-device theme (device-local, set before first paint) | Done |
| Reader settings drawer (Arabic, Translation, Reading, Theme tabs) | Done |
| Surah page: context bar, surah card, verse rows, copy/share | Done |
| Surah card header artwork (surahs 2 to 114) | Done behind `surahHeaders` and `mushafLayout`, with creator credit; artwork rights unverified |
| Per-verse bookmark, note and reading-position buttons | Done, each behind its own flag |
| Per-verse More menu (Open verse page, Copy link) | Done |
| Single-verse page `/surah/[surahId]/[verse]` | Done: Arabic, translation, neighbours across surahs, copy; rendered on first request then cached |
| Surah Info page `/surah/[surahId]/info` | Done: facts from corpus metadata only |
| Quran index with Surah / Juz / Revelation-order tabs (`/quran`, `/juz`) | Done |
| Home page | Done: search hero (when search is on), Continue reading, Verse of the day, Popular links, index |
| Continue reading and daily reading goal | Done: device-local only (`reader-last-position`, `reader-goal`); counts ayahs opened, not time read |
| Audio bar | Done: fixed compact bar, play and next-ayah advance, reciter/speed/repeat; no per-word highlight (no word timing data) |
| Word-by-word and tafsir panel | Restyled to the theme tokens; content depends on the study API and its flags |
| Notice colours in dark theme | Done for account, sign-in, bookmarks, contact, legal, 404 and error pages |
| Reading (page) view `/mushaf/[page]` | Development only; needs local git-ignored QUL data; never served in production |
| Checked at 375, 768 and 1024 px (surah page) | No horizontal overflow; icon buttons are 35 px (matches reference, below the 44 px touch guideline) |
| Glyph (QPC V2) script rendering | Not started: needs rights record and font delivery decision |
| Page/Hizb links | Not started: data comes from the rights-blocked layout data |

## Known differences from quran.com (surah page)
| Area | quran.com | Ours | Blocker |
| --- | --- | --- | --- |
| Arabic text | Page-accurate glyph script with ayah-end markers | Unicode Uthmani, no end markers | Font licence unconfirmed; font delivery undecided |
| Surah card | Calligraphy surah name, translated name, description paragraph | Header artwork when enabled, title, Arabic name, place and ayah count | No translated name or description in the corpus; descriptive copy needs editorial review |
| Context bar | Surah dropdown, settings gear, Page / Juz / Hizb | Surah link and Juz chip | Page and Hizb data come from the rights-blocked layout data |
| Reading tab | Opens the page-based Reading view | Selects the in-page flowing layout | Depends on the glyph data above |
| Row links | Tafsirs, Lessons, Reflections, Answers, Hadith, Related Content | Tafsir and word-by-word only | No content source for the rest |
| Header | Announcement bar, Sign in, language button | Logo, search, settings, menu | The announcement banner exists behind its own flag but ships empty (no announcement written); language switcher held until UI strings are translated |
| Default translation | Dr. Mustafa Khattab | Saheeh International | Content choice |
| Word-by-word | Per-word view over the Arabic text, highlighted during audio | Gloss list in a panel under each verse | Needs per-word positions in the reader data and word timing data |
| Newsletter, donate | Present in the footer | Absent | Out of scope for now; needs a provider and consent decision, or a URL and wording |

## Remaining work
1. Record the QPC V2 and layout licence terms in `docs/CONTENT_RIGHTS_REGISTER.md`, then download the QPC V2 woff2, word-by-word script and layout JSON with a QUL account, and decide font delivery (see Open items).
2. Compare the settings drawer, navigation drawer, search dialog and Reading view against quran.com; their measurements were never captured.
3. Decide scope for the remaining row links and the surah card's translated name and description.
4. Verify the Figtree file against the upstream release, and clear the other items in the plan's release blockers table.
