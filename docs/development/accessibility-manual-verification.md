# Accessibility manual verification (#35)

Automated axe scans (WCAG 2.0/2.1/2.2 A+AA tags) run in CI on key routes and
interactive states, in light and dark themes, plus keyboard skip-link,
single-`h1`/landmark, Arabic `lang`/`dir`, 320px reflow and reduced-motion
checks (`apps/web/e2e-reader-v2/accessibility.spec.ts`). Automated scans find
only part of accessibility defects and are **not** proof of WCAG conformance.
This checklist is the manual remainder; it has **not yet been run**. Record
date, OS, browser, assistive technology and version, route, result and any
finding (with WCAG criterion where confidently mapped) in #35.

## Environments to cover

- [ ] Desktop: NVDA + Firefox or Chrome (Windows), or VoiceOver + Safari (macOS)
- [ ] Mobile: VoiceOver + Safari (iOS) or TalkBack + Chrome (Android)
- [ ] Keyboard only, no pointer, on desktop

## Journeys (guest first; reading must not need sign-in)

- [ ] Home → Quran index → Surah reader → ayah deep link, keyboard only:
      visible focus everywhere, logical tab order, no traps, skip link works
- [ ] Reader settings / preferences dialog: opens by keyboard, focus trapped,
      Escape closes and restores focus to the trigger
- [ ] Search dialog and `/search`: query, results, empty/no-match state
      announced; voice-search control labelled (where supported)
- [ ] Audio player: play/pause/next-ayah names and state, keyboard operable,
      unavailable/error state understandable without audio
- [ ] Sign-in (incl. error and check-email states): labels, error announced,
      one `h1`
- [ ] Sources & Attributions page: headings/list structure navigable
- [ ] Bookmarks/notes/progress (signed in): state not conveyed by colour alone

## Arabic / RTL / mixed direction

- [ ] Ayah text read in correct order by screen reader (`lang="ar"`, `dir="rtl"`)
- [ ] Mixed Arabic/Latin (translation + transliteration on) keeps semantic order
- [ ] Diacritics/pause marks not clipped at large reader font sizes
- [ ] RTL controls (prev/next surah) labelled by destination, not arrow alone

## Visual

- [ ] 200% and 400% browser zoom / 320px reflow: no horizontal scrolling,
      no clipped Quran text or controls
- [ ] Text spacing override (WCAG 1.4.12 values) without loss of content
- [ ] Light and dark themes: text, focus indicator, selected states, errors
      distinguishable without colour alone
- [ ] Reduced motion enabled: no essential motion-only feedback
- [ ] Touch targets usable on a real phone viewport

## Recording results

Paste the completed table into #35. A finding blocks release only per the
#74/#93 gate decision; do not claim WCAG 2.2 AA conformance from this
checklist or from axe alone. An accessibility statement, if published, must
state scope, date, known limitations and a feedback route.
