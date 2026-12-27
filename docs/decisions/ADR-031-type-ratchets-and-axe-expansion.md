# ADR-031: Type ratchets to strict-plus and expanded axe coverage

- Status: Accepted (2026-12-27, Phase 3E of the architecture plan)
- Issues: #35 (accessibility audit and automated checks — stays open:
  manual keyboard/screen-reader/RTL/contrast review remains). Phase 3D
  issues #81/#84 unchanged by this phase.

## Context

The base tsconfig was `strict` but not strict-plus: indexed access could
silently yield `undefined` (`noUncheckedIndexedAccess` off) and optional
properties accepted explicit `undefined` inconsistently
(`exactOptionalPropertyTypes` off). Trial counts before adoption:
shared/database clean under both; quran-data 5 indexed-access errors;
web 30 exact-optional errors, 0 indexed-access. Web coverage floors
(53/47/47/54) sat well below measured coverage (~57/52/51/59). Axe
scanned 11 flag-off pages; settings, reset-password, search results and
the interactive overlays (reader settings drawer, search dialog) were
unscanned.

## Decision

1. **Both flags on, everywhere.** `noUncheckedIndexedAccess` and
   `exactOptionalPropertyTypes` are set in `tsconfig.base.json`, so every
   package (web, shared, database, quran-data) inherits them. Errors were
   fixed at the declaration or call site — optional properties that
   legitimately receive `undefined` declare `| undefined`; the one
   external prop type that cannot (Next `Link` `onClick`) uses a
   conditional spread. No suppressions, no per-package opt-outs, so the
   ratchet cannot silently regress: CI typecheck enforces it.
2. **Coverage floors raised to measured.** Web thresholds move to
   statements 57 / branches 51 / functions 51 / lines 58 (just under the
   Phase 3D measured 57.33/51.85/51.26/58.56). Floors only rise.
3. **Axe scans states, not only pages.** Flag-off page scans gain
   `/settings`, `/reset-password` and `/search?q=mercy` (results state).
   Interactive scans live in the reader config (where READER_PREFERENCES
   and SEARCH are on): reader settings drawer open and search dialog
   open. Rules are unchanged (WCAG 2.0/2.1 A+AA); no rule was weakened
   and no violations were found, so nothing is deferred from this
   expansion. Automated scans still do not replace the manual review
   tracked in #35.

## Consequences

- New code must handle possibly-undefined indexed access and be explicit
  about optional-vs-undefined; the compiler, not review, enforces both.
- Coverage regressions below the raised floors fail CI.
- Overlay a11y regressions (focus, labelling, contrast in drawer/dialog)
  fail the reader e2e job in CI.
- No feature-flag, rights or migration changes.
