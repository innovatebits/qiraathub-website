# ADR-028: Collapse stub packages; three leaf packages with lint-enforced boundaries

- Status: Accepted (2026-12-25, Phase 3B of the architecture plan; decision D5)
- Deciders: Product owner (architecture plan Phase 3, default D5)

## Context

The monorepo carried five workspace packages, but two were stubs.
`@qiraathub/quran` held five domain-contract types and was imported by
nothing; its `AyahReference` (`{ surah, ayah }`, branded) duplicated and
contradicted the canonical Zod-backed `AyahReference` in
`@qiraathub/shared` (`{ surahNumber, ayahNumber }`). `@qiraathub/ui` held a
single `Button` primitive, also imported by nothing — every screen uses
app-local components. Meanwhile `@qiraathub/database` types were
hand-written and had already drifted: the `contact_reports` table and
several RPCs were missing entirely. Nothing enforced package boundaries,
so the next stub or deep import would land silently.

## Decision

Collapse the stubs; keep three packages, all leaves:

- `@qiraathub/quran` is deleted. Its contracts (`SurahNumber`,
  `AyahNumber`, `ContentProvenance`, `SurahMetadata`) move to
  `packages/shared/src/contracts.ts`, re-exported from `@qiraathub/shared`.
  `AyahReference` is unified on the shared schema definition; the branded
  `{ surah, ayah }` shape is retired.
- `@qiraathub/ui` is deleted. `Button` moves verbatim to
  `apps/web/src/components/ui/Button.tsx` with a characterization test. A
  shared UI package is re-created only when a second client exists
  (Phase 4 trigger), not in anticipation of one.
- `@qiraathub/database` holds generated types in `supabase gen types`
  format (`src/database.types.ts`, covering every table and function in
  the migrations, including `contact_reports`). Regenerate with
  `bun run db:types` against a migrated local stack. The drift guard
  `bun run check:database-types` runs inside `bun run lint` (so CI runs
  it) and fails when a migration declares a table, column or function
  missing from the generated types. It is a name-level guard; shape-level
  truth still comes from regeneration.
- Boundaries are lint-enforced (`no-restricted-imports` in the root and
  web ESLint configs): no package imports another `@qiraathub/*` package;
  `apps/web` and `scripts` import only declared entrypoints, never deep
  `src/` paths, and never the retired stub packages.
- `apps/web/src/lib` feature regrouping (auth/reader/personal/offline/
  site) is deliberately NOT in this batch: at ~118 entries it is its own
  move-only diff, scheduled as Phase 3B2 so this PR stays reviewable.

## Consequences

- Three packages do the work five claimed to; workspace install, turbo
  graph and `transpilePackages` shrink accordingly.
- A migration without regenerated types fails CI by name; a cross-package
  or deep import fails lint with the boundary named.
- No behaviour, feature-flag, rights-enforcement or migration change.
  Version 0.5.1.
