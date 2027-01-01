# Reading preferences audit (#96)

Current-state audit against main `a69b95a` (2027-01-02), and the slice
shipped from it. The issue's original audit (2026-12-05) predates the
settings drawer; much of what it asked for already exists. This document
records what is actually live, what was broken, and what remains — it is
not a competitor comparison (no live competitor check was run for this
slice, and none is claimed) and it approves no new script, font or
Mushaf edition.

## What already exists

- **Settings drawer** (reader quick controls, `SettingsDrawer.tsx`):
  Arabic / Translation / Word By Word / Reading / Theme tabs, live
  Al-Fatihah preview, reset, native modal dialog with focus trap.
- **Arabic size**: ten-step scale (`reader-display.ts`, device-local),
  consumed by the reader (`--qr-arabic-size`) and other Quran surfaces
  (`QuranText` scale factor). Independent translation and word-by-word
  scales, translation layout (line/text/justified), word hover/below
  options.
- **Theme**: light / dark / match-device, device-local
  (`reader-theme`), applied before first paint, complete dark token
  set with documented contrast ratios. Sepia is deliberately deferred
  in `docs/DESIGN_SYSTEM.md` ("only after reader testing demonstrates
  a distinct benefit") — this slice does not override that decision.
- **Synced preferences** (`ReaderPreferencesSchema`, strict): reading
  mode (continuous / Mushaf-style frame — explicitly not a
  page-accurate Mushaf, #12), translation id, transliteration
  visibility, and the legacy `arabicFontSize` field (below). Guests
  persist locally; sign-in syncs to `profiles.reader_preferences`
  under a DB constraint that still only allows
  `saheeh-international`/`none`, so downloaded translations stay
  device-local by design (extra-translation store).
- **Invalid stored values** fall back safely: synced preferences to
  the whole default object, display settings per field.
- Script options IndoPak/Tajweed are shown disabled and labelled not
  available; no unverified edition is offered.

## Defect found and fixed in this slice

`/settings` was a stale second settings surface that disagreed with
the drawer:

1. Its "Arabic text size" select wrote the synced `arabicFontSize`
   field (`comfortable`/`large`), which **nothing in the reader
   consumes** — the drawer scale does. The control changed nothing
   visible, violating the #96 criterion that every supported
   preference visibly changes the reader. The reader e2e test passed
   vacuously (asserted size > 24px; the default is already 30px).
2. Its translation select offered only Saheeh International / Arabic
   only, hiding the downloaded catalogue the drawer offers, and did
   not reflect a drawer-chosen downloaded translation.
3. It had no theme control and no reset.

Fix: `/settings` now reuses the drawer's own components — full
translation catalogue select, the ten-step Arabic size stepper,
light/dark/match-device theme radios, and reset-to-defaults
(preferences + display + theme). One control, one behaviour, both
surfaces. The e2e size test now asserts the reader font actually
grows versus before and persists after reload, and a theme
persistence test was added.

`arabicFontSize` remains in the shared schema, local storage and the
DB constraint for compatibility with stored/synced values; it is no
longer offered in any UI. Removing it needs a migration widening/
replacing the profile constraint together with schema and sync
changes (same migration family as the translation-id widening owed
under #17) — not done here, and no synced value is silently dropped.

## Preference model (current, explicit)

| Preference                                                      | Surface                              | Storage              | Synced             |
| --------------------------------------------------------------- | ------------------------------------ | -------------------- | ------------------ |
| Reading mode                                                    | drawer + /settings                   | synced prefs         | yes                |
| Translation (Saheeh/none)                                       | drawer + /settings                   | synced prefs         | yes                |
| Downloaded translation                                          | drawer + /settings                   | device-local         | no (DB constraint) |
| Transliteration on/off                                          | drawer + /settings                   | synced prefs         | yes                |
| Arabic/translation/word scale, translation layout, word options | drawer (+ Arabic scale on /settings) | device-local display | no                 |
| Colour theme                                                    | drawer + /settings                   | device-local         | no                 |

Guest reading and local preferences never require sign-in; Supabase
being unavailable degrades to device-only with a status message.

## Remaining #96

- Competitor comparison matrix with dated evidence, and design
  proposals/wireframes (design/research gate in the issue).
- Presets (Classic/Warm/Dark/Focus) and spacing/line-height controls.
- Sepia/warm-paper theme — gated on the design-system decision above.
- Arabic font-family choice and IndoPak/Tajweed scripts — gated on
  verified text/font assets, provenance and rights (#12, #9);
  attribution is not clearance.
- Legacy `arabicFontSize` removal with the profile-constraint
  migration; per-field fallback for synced preferences.
- Manual accessibility/device verification (keyboard, screen reader,
  RTL, zoom, glyph coverage) and the #94 readiness gate before any
  new capability is called Ready. Nothing here promotes a capability
  to Ready, and canonical Quran text is unchanged by every control.
