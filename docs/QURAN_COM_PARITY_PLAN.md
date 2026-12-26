# quran.com parity: gap analysis and phased plan

**Status:** plan, written 2026-12-13 after PRs #185 and #186. Observations of quran.com were made in a browser pane on the same day; nothing is copied from quran.com (no code, copy or assets). Everything ships behind `readerV2` and leaves the legacy design untouched when it is off. Rights statements here are assumptions to verify, not clearances.

## What is already built (surah page and shell)
Header, navigation drawer, footer, theme (light/dark/device), settings drawer, search dialog, surah page with per-verse actions, surah Info page, development-only Reading view. See `docs/QURAN_COM_PARITY_SPEC.md`.

## Gaps found

Buildable now (no new content source or rights decision):

| # | Gap | quran.com | Ours today |
| --- | --- | --- | --- |
| G1 | Surah index `/quran` | Tabs Surah / Juz / Revelation Order, card grid with number, names, ayah count | Legacy list inside the old design, no tabs |
| G2 | Juz index `/juz` | Same tabbed index | Legacy card grid in the old design |
| G3 | Home page | Search hero, Continue Reading, surah list, popular links, verse of the day | Legacy hero and three sample cards |
| G4 | Single-verse page | `/{surah}/{verse}` with the verse, translation and actions | Only `#ayah-N` anchors |
| G5 | Verse "More" menu | Copy link, open verse, and similar | Copy and Share only |
| G6 | Audio bar | Sticky player bar | Inline `AyahAudioPlayer`, not restyled |
| G7 | Word-by-word | Hover/tap popovers | Flag exists, not restyled |
| G8 | Account pages | "My Quran" for bookmarks, sign-in, settings | Legacy design |
| G9 | 404 and error pages | Styled recovery pages | Legacy design |

Blocked (need a decision, content or data):

| # | Gap | Blocker |
| --- | --- | --- |
| B1 | Glyph (QPC V2) script on the public surah page, production Reading view | QUL licence unconfirmed (`#9`); font delivery (~95 MB) undecided |
| B2 | Page and Hizb in the context bar, `/page/N`, `/hizb/N` | Data comes from the rights-blocked layout data |
| B3 | Tafsirs, Lessons, Reflections, Answers, Hadith links | No content sources |
| B4 | Translated surah names and card descriptions | Not in the corpus; descriptive copy needs editorial review |
| B5 | Language switcher | No i18n scope |
| B6 | Figtree font file | Needs download approval (OFL) |
| B7 | Newsletter, donate, reading goals, learning plans, voice search | Features do not exist |
| B8 | Default translation Dr. Mustafa Khattab | Content and rights choice |

## Phases

Each phase is its own branch-sized change: code, tests, browser check, commit. No phase changes the legacy design.

- **Phase A: index pages (G1, G2).** One shared tabbed index component (Surah, Juz, Revelation Order) used by `/quran` and `/juz`. Tabs are links, so each works without JavaScript. Data from the corpus (`getSurahIndex`, `getJuzIndex`, per-surah revelation order).
- **Phase B: home page (G3). Built.** (Verse of the day uses a curated pool of 32 single ayat chosen by an engineer. **Approved by the project owner on 2026-12-13; no scholarly or editorial review is recorded**; cycling through every ayah was rejected because it can surface verses that need context.)
  Original scope: Search hero, Continue Reading from a device-local last position, tabbed index, popular links, verse of the day chosen deterministically from the corpus by date. All copy is QiraatHub's own.
- **Phase C: verse page and More menu (G4, G5). Built.** `/surah/[surahId]/[verse]` plus a menu with copy link and open verse.
- **Phase D: audio bar and word-by-word restyle (G6, G7).** Needs the audio and word-by-word flags to verify.
  Built: compact fixed audio bar (prev/next, native controls, reciter/speed/repeat under "Playback options"), play buttons autoplay and advance to the next ayah, and a themed word-by-word panel. Not done: per-word highlight while playing (no word timing data) and the hover word-by-word view in the Arabic text (needs word positions in the reader data).
- **Phase E: account, 404 and error pages (G8, G9).**
  Built (smaller than planned): the 404, error, account, sign-in, bookmarks, contact and legal pages already inherit the readerV2 tokens, so the one real defect was fixed: their hard-coded light warning/error colours glared in dark mode and are now re-toned. Not built: a "My Quran" hub (bookmarks, notes and history on one page) and a rebuilt 404/error layout; both are new features and need a product decision.
- **Phase F: blocked items** are revisited when their decisions are made.
  Done: Figtree self-hosted (OFL, recorded in the rights register, not yet checked against the upstream release); device-local daily reading goal on the home page (counts different ayahs opened, not time or scrolling; streak of days the goal was met; no server data) with Privacy and Cookies copy updated.
  Held by decision: language switcher (waits for translated UI strings). Still blocked: newsletter and donate (provider, URL, consent), glyph/QPC V2 script and production Reading view (QUL rights), page/Hizb links, tafsirs/lessons/reflections/answers/hadith, translated surah names, default translation.
  Follow-up: surah header artwork now shows in the readerV2 surah card (surahs 2 to 114) when both `mushafLayout` and `surahHeaders` are on, with the creator credit; artwork rights remain unverified. Flags regrouped so `readerV2` has its own Interface group in docs and env files.

- **Phase G: search and navigation follow-up (2026-12-14). Built.** Popular links and the surah list now also show in the search dialog and on `/search` when the box is empty (shared `lib/reader/popular.ts`); typed surah names, numbers and `surah:ayah` references add a "Go to" result above ayah matches (`lib/reader/surah-search.ts`); the reader has a Surah/Juz side panel (`SurahSwitcher`); voice search is a mic button behind the new `searchVoice` flag (default off), using the browser Web Speech API, so the browser vendor may process the audio. Not done: voice search is unit-tested only for its helpers and has not been tried on real devices; Privacy page wording for voice is not written; recitation matching (identify an ayah from recited audio) is not built.

- **Phase H: surah page parity pass (2026-12-14). Built, not committed.** Context bar now matches the reference (surah dropdown, "Page N  Juz J / Hizb H" that follows the selected verse, icon tabs, settings gear); surah card has a calligraphy/header column, optional translated name and description, and Listen/Info/Translation pills; verse toolbar puts the reference, play and bookmark on the left. New flags, all default off: `verseResources` (Tafsirs, Lessons, Reflections, Answers, Hadith, Related Content tabs; a kind with no imported file says it has not been added yet), `surahDescriptions`, `glyphScript` (QPC V2 per-page glyph script from the git-ignored `.staging/` data, development only; production builds fall back to Unicode). Importers exist for hizb/rub (`import:quran-hizb`), surah info (`import:quran-surah-info`) and verse resources (`import:verse-resources`); they were exercised only with synthetic files, because the real QUL downloads have not been fetched and their exact field names are unverified. Hizb shows nothing until that file is imported. Not done: Clear Quran (Khattab) translation and footnotes (file format unknown), per-word highlighting, a production glyph delivery plan, and any source for Lessons, Reflections, Answers or Hadith (none on QUL). Playwright suites were not run.

## Risks and rollback
- Phases touch pages that tests and e2e suites assert on; run the unit suite every phase and flag that Playwright has not been run.
- Rollback: leave `readerV2` off, or revert the phase's commit.
- Verse of the day and Continue Reading must not store anything off-device or send reading data anywhere.

## Release blockers (status as of 2026-12-13)
Nothing here is cleared for production. Flags stay off unless a release decision says otherwise.

| Item | State | Needed to clear |
| --- | --- | --- |
| Verse of the day pool (32 ayat, `lib/reader/verse-of-the-day.ts`) | Approved by the project owner; no scholarly or editorial review recorded | A named reviewer's sign-off, or a recorded decision that owner approval is enough |
| Figtree font (`apps/web/assets/fonts/figtree/`) | OFL 1.1 text bundled; file fetched via the `@fontsource-variable/figtree` package on jsDelivr | Compare the file with the upstream release; record the result in `CONTENT_RIGHTS_REGISTER.md` |
| Privacy and Cookies wording for theme, last position and daily goal | Draft | Legal review |
| Surah header artwork (`public/surah-headers/`) | Shown in readerV2 behind `surahHeaders`; rights recorded as unknown | Confirm the QUL licence and attribution terms |
| QUL data and fonts (glyph script, production Reading view, page and Hizb links) | Blocked; dev-only local data | Confirm the QUL licence; decide on about 95 MB of fonts |
| Tafsirs, lessons, reflections, answers, hadith, translated surah names | No content sources | Choose sources and record their rights |
| Language switcher | Held | Translated UI strings |
| Newsletter and donate | Out of scope for now | Provider and consent decision, or a URL and wording |
| Production flag values | Unknown; set in the Cloudflare build settings | Release decision per capability (#94) |
| Test coverage | CI runs unit tests and `account-e2e`; `bun run build` passes locally | Run the full Playwright suites in `e2e/` and `e2e-reader/` |
