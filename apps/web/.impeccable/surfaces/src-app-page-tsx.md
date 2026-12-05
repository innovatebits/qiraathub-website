---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/components/home/HomePageContent.tsx","src/components/home/HomeQuickRecitation.tsx","src/lib/features.ts","src/lib/home-content.ts","src/app/globals.css","src/app/layout.tsx","e2e/home.spec.ts"]
---

## Requirements

- R1 — A first-time visitor understands that Qiraat Hub offers direct guest Quran reading and optional guided learning.
- R2 — Keep `/quran`, Surah, Juz and shared navigation entry points working; never require sign-in, Supabase or browser permission for reading.
- R3 — Show recitation, learning, companion resources, personalization and trust content only when the central flags and their approved destinations/resources/data permit them. Do not invent progress, scripture, rights, coverage or released learning.
- R4 — Keep the homepage server-rendered, responsive, keyboard accessible, readable at zoom, and correct in language direction; preserve existing reader behavior and source disclosures.
- R5 — Use the approved #110 visual direction: warm ivory, deep green, restrained muted gold, and an adult-friendly workbook form. No new font, media or client-side dependency.

## Acceptance criteria and results

- AC1 (R1, R2): Given an anonymous first-time visitor opens `/`, when the page loads, then its purpose is clear, the primary “Read the Quran” action opens `/quran`, and no account or permission is required. Result: PASS — Playwright `home.spec.ts` (17/17) verifies the guest CTA and reader route.
- AC2 (R2): Given a visitor browses the homepage, when they choose a Surah, all-Surahs or Juz entry, then the existing reader routes remain reachable. Result: PASS — Playwright `home.spec.ts` (17/17) verifies `/quran`, `/surah/1` and `/juz`.
- AC3 (R3): Given optional feature flags or rights are disabled or unresolved, when the homepage renders, then unavailable audio, learning, companion resources, personalization and trust sections expose no dead links or unsupported claims. Result: PASS — Vitest `HomePageContent.test.tsx` covers default-off, rights-gated audio and flag-plus-destination/resource dependencies; Playwright verifies unavailable sections stay hidden.
- AC4 (R3): Given no valid supported reading position or account data is available, when the homepage renders, then it falls back to normal reading entry points without an empty dashboard or private-data leak. Result: PASS — Vitest `HomePageContent.test.tsx` enables personalization/account/progress flags without a supported position and verifies no continuation or sign-in claim appears.
- AC5 (R3, R4): Given translation or transliteration is available, when meaning support is described, then canonical Arabic, translation and transliteration are clearly distinguished and only available resources are advertised. Result: PASS — Vitest `HomePageContent.test.tsx` verifies resource discovery requires both its flag and an enabled companion resource, and keeps translation and transliteration distinct.
- AC6 (R4, R5): Given mobile, desktop, keyboard, reduced-motion and zoom/reflow use, when the homepage is operated, then content remains legible, ordered, focus-visible and free of horizontal overflow. Result: PARTIAL — Playwright verifies 320px reflow, no horizontal overflow, keyboard focus and reduced motion; desktop/mobile screenshots and palette contrast were reviewed. Native browser zoom and screen-reader acceptance were NOT RUN because the Mac mini test helper was unavailable in this Windows environment.
- AC7 (R4): Given crawlers request the homepage, when metadata is rendered, then title, description, canonical and Open Graph remain accurate and no disabled destination is promoted. Result: PASS — Playwright `home.spec.ts` verifies title, description, Open Graph description and canonical path.

## Testing

- Setup and sanity: From `apps/web`, run `bun run test:e2e -- home.spec.ts`; expected guest CTA, Surah and Juz routes are verified. Result: PASS — 17/17 Playwright tests.
- Functional: AC1–AC5 map to `HomePageContent.test.tsx`, feature/availability tests and `e2e/home.spec.ts`; AC7 maps to metadata assertions. Results: PASS — `bun run test` (40 files, 166 tests), `bun run lint`, `bun run typecheck`, and `bun run test:e2e -- home.spec.ts` (17 tests).
- Nonfunctional: HIGH — AC6 maps to desktop and narrow-mobile browser checks, keyboard focus, reduced-motion, reflow and a contrast review of actual homepage colors. Results: PARTIAL — 320px Playwright checks, desktop/mobile screenshot review, and contrast ratios passed (minimum 5.05:1 for checked normal text; focus gold on green 8.36:1); native browser zoom and screen-reader acceptance NOT RUN (Mac mini test helper unavailable in this Windows environment).
- Cleanup: No reusable or customer data is created.

## Direction contract

THESIS: Give reading the largest, immediate action; let optional learning feel progressive without pretending an unreleased path exists.

OWN-WORLD: An adult-friendly language workbook in warm ivory, deep-green ink and restrained muted-gold rules. Use real Surah metadata as an index, never invented Arabic or decorative scripture.

STORY: Read the Quran without an account now; choose an approved learning entry only when it is available. Surah and Juz browsing remain easy to find.

FIRST VIEWPORT: Under the shared header, a large left-aligned promise and “Read the Quran” action occupy the workbook's broad first column. A ruled index of the first three data-backed Surahs fills the facing column; the Explore section begins below.

FORM: The Language Workbook, Impeccable’s pick and top grounded direction; seed reference: seed:f3079bc11dafcde7 (verified as known and rolled on this machine).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Review disposition

- Code review: Surah links omitted their number from the accessible name; added a screen-reader-only “Surah {number}:” prefix and an exact Playwright accessible-name assertion. The scoped re-review confirmed resolution.
- Finish review: the seed was flagged as unverified; `impeccable concept-seed --check-seed seed:f3079bc11dafcde7` confirmed it is known and was rolled on this machine. No direction change was needed.
- Native browser zoom and screen-reader acceptance remain pending because the Mac mini test helper was unavailable in this Windows environment.
