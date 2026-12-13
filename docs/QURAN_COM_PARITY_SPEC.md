# Reader parity spec: quran.com/al-fatihah (Phases 0-3 done; glyph script and Reading view pending)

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

## Implementation status (2026-12-13)
Everything below is behind `NEXT_PUBLIC_FEATURE_READER_V2` and does not change the existing design when off.

| Area | State |
| --- | --- |
| Glyph layout importer (`packages/quran-data/src/glyph.ts`) | Done; output git-ignored (rights unconfirmed) |
| Header, navigation drawer, tokens | Done (Phase 2); Figtree font file not yet added |
| Surah page: context bar, surah card, verse rows, copy/share | Done (Phase 3) |
| Checked at 375, 768 and 1024 px | No horizontal overflow; icon buttons are 35 px (matches reference, below the 44 px touch guideline) |
| Glyph (QPC V2) script rendering | Not started: needs rights record and font delivery decision |
| Reading (page) view, per-row bookmark/note, Tafsirs/Lessons/Reflections/Answers tabs, Surah Info, Page/Hizb links, settings drawer, search modal | Not started |

