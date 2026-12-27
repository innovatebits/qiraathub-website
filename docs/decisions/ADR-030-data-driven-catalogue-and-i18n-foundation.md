# ADR-030: Data-driven content catalogue and interface-localization foundation

- Status: Accepted (2026-12-27, Phase 3D of the architecture plan)
- Issues: #81 (translation catalogue/rights governance), #84 (interface
  localization); related #9, #17, #93. Neither issue closes with this phase:
  their acceptance criteria (rights-cleared production set, translated UI
  with QA, profile persistence of interface locale) remain open.

## Context

Shipped editions already existed as data (49 translations, 4
transliterations, 4 tafsirs under `apps/web/public/`, with per-edition
rights records in `packages/quran-data/src/data/*-library.json`), but there
was no single queryable catalogue, and the shared reader-preferences schema
hard-coded `translationId` to `saheeh-international | none`, so every new
edition meant a schema change. Interface language had no declared model at
all: English strings inline, no supported-locale list, no resolution rule.

## Decision

1. **Catalogue as data.** `@qiraathub/quran-data/catalogue` exposes every
   shipped edition (kind, id, name, language, source URL) with its rights
   metadata carried verbatim. A guard test pins catalogue ids to the
   content actually shipped under `apps/web/public/` in both directions.
2. **Rights stay honest and non-gating.** Every shipped edition is
   currently `unreviewed` with `unknown` permissions; the catalogue reports
   that, the guard pins it, and ADR-022 is unchanged: no runtime rights
   enforcement, no clearance claimed, #9/#93 gates remain for go-live.
3. **No hard-coded edition ids in schemas.** `translationId` is an edition
   slug (or `none`). The hosted database constraint still limits _synced_
   preferences to `saheeh-international`/`none`; widening it needs a
   migration, which waits for the hosted migration-history baseline.
   Extra editions remain device-local meanwhile (existing behaviour).
4. **i18n foundation, not translation.** `apps/web/src/lib/site/i18n.ts`
   declares supported interface locales (`en` only), resolution precedence
   (explicit saved choice > browser suggestion > default; country never an
   input, per #17/#84), RTL direction, and the message-key registry shape.
   No locale routing, no translated UI, no locale advertised before its
   strings and QA are complete. Interface locale, translation edition and
   learning language stay independent (ADR-016); Arabic Quran text is
   never localized.

## Consequences

- Adding an edition is a data change plus shipped files; the guard fails
  if catalogue and shipped content drift.
- #81/#84 progress is now measurable against the catalogue/foundation, but
  both stay open: rights review/clearance, language/script matrix
  sign-off, quality/correction ownership, translated strings, locale
  routing and profile persistence are future work.
