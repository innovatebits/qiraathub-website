# ADR-021 — Material language for the reader shell

**Status:** Accepted — implementation in this change
**Decision date:** 2026-12-13
**Owner:** Product owner (design direction requested in the current task thread)
**Supersedes:** the visual direction only of the "Lamp Room" notes in `apps/web/DESIGN.md`; it does not change ADR-007 (learning-first) or ADR-001 (public reading without an account).

## Context

The web app carried two visual systems.

1. The pre-v2 workbook layer ("The Lamp Room") in the first half of `apps/web/src/app/globals.css`, with ten material styles on the ivory and forest palette.
2. The reader shell (`readerV2`), a near-white, teal, flat surface measured from a quran.com reference. `featureFlags.readerV2` is `true`, so the shell is what users see.

The token block `html[data-ui="quran"]` flattened the material tokens (`--lift-1: none`, `--press: none`, `--raise: none`, `--rim` transparent) and disabled the header blur. The result was a live interface with no material language, a palette that `apps/web/DESIGN.md` forbids, and a design contract that described the interface users could not see.

Independent audit findings, measured in the current tree:

- `--line-strong` `#cdd4da` on white was about 1.6:1. WCAG 2.2 SC 1.4.11 requires 3:1 for control and card edges.
- Gold `#d9c27f` as text on paper was 1.65:1.
- Muted gold `#81672f` on clay was 4.43:1, below 4.5:1 for small text.
- Header icon buttons were 32px; chips and tabs were 32–36px.
- The shell overrode the 3px focus ring with 2px in several places.
- No Playwright config enabled `READER_V2`, so the axe suite scanned only the pre-v2 interface.

## Decision

1. **One visual system.** The live shell adopts the workbook palette and the ten materials, each with one role. The near-white and teal shell palette is retired. Structure, routes, copy and behaviour of the shell stay as they were.
2. **One material per element.** Bento, paper, clay, glass, carved field and one brutalist plate are assigned per surface, as listed in `apps/web/DESIGN.md`.
3. **Tokens are the contract.** Material tokens (`--lift-1..4`, `--press`, `--raise`, `--rim`, `--glow`, `--glass-*`, `--plate-*`, `--target`, `--focus-ring`) are defined for light and dark themes and are not flattened for the shell.
4. **Contrast-tested palette.** `--line-strong` is `#8a8058` (3.92:1 light) and `#6f8377` (4.25:1 dark). `--accent-ink` `#6b5423` carries small accent text. Gold is a fill and spine colour only.
5. **One standard for controls.** 44×44 targets, one 3px focus ring, 3:1 edges, fallbacks for missing `backdrop-filter`, `prefers-reduced-transparency`, `prefers-contrast` and `forced-colors`, and `scroll-margin-top` for sticky bars.
6. **The live shell gets its own axe run.** `apps/web/playwright.reader-v2.config.ts` builds with `READER_V2` on and scans the home, index, reader, search, settings and 404 pages in both themes.

## Alternatives considered

- **Keep the white and teal shell and add materials on top.** Rejected: it keeps two palettes and contradicts `DESIGN.md`, and the shell gains no shared token contract.
- **Delete the pre-v2 CSS block.** Rejected in this change: the legal, contact, search and account pages and the flag-off test runs still use those classes. Removal is a separate change with its own verification.
- **Apply materials to every surface, including Quran text and long verse lists.** Rejected: `DESIGN.md` forbids material treatment on Quran text, and a card per verse in a long surah hurts reading.
- **Decorative glass and shadow everywhere.** Rejected: depth stays functional, and glass keeps an opaque fallback.

## Consequences

- The app has one palette and one material vocabulary across the shell and the older pages.
- Every new material value must be contrast-checked against both themes before it is used.
- The design documents (`apps/web/DESIGN.md`, `docs/DESIGN_SYSTEM.md`) now describe the live interface; the pre-v2 layer is documented as legacy.
- The axe suite now covers the shipped interface. A change to the shell that breaks AA fails `test:e2e:reader-v2`.
- The brutalist plate is limited to one action per page, which constrains future call-to-action additions.

## Safeguards

- No change to routes, feature flags, guest reading, Quran text, or content.
- Arabic text has `text-shadow`, `filter` and `-webkit-text-stroke` reset, and keeps its `dir` and `lang`.
- Glass falls back to an opaque sheet without `backdrop-filter` and under reduced transparency.
- The flag-off test run and its pinned expectations are untouched.

## Related

- ADR-001 — public Quran access and account boundaries.
- ADR-007 — learning-first product direction.
- ADR-018 — provenance and attribution presentation.
- `apps/web/DESIGN.md`, `docs/DESIGN_SYSTEM.md`.

## Evidence

- `apps/web/src/app/globals.css` — token blocks and the `Material layer` section.
- `apps/web/src/components/home/HomeV2.tsx` — hero board, clay pad and bento wrappers.
- `apps/web/playwright.reader-v2.config.ts`, `apps/web/e2e-reader-v2/` — axe and material checks.
