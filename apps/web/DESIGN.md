---
name: Qiraat Hub
description: A guest-first Quran reading space. The live shell is flat: warm ivory, deep forest, hairline edges and one soft shadow per plane.
colors:
  brand: "#123d32"
  brand-solid: "#123d32"
  on-brand: "#ffffff"
  page: "#f7f6f2"
  paper: "#ffffff"
  surface: "#ffffff"
  ink: "#17211c"
  muted: "#5b6a61"
  accent: "#81672f"
  accent-ink: "#6b5423"
  danger: "#9a3329"
  line: "#ded8c4"
  line-strong: "#8a8058"
  tint: "#e8eee8"
  selection: "#d9e3d9"
  gold: "#d9c27f"
  gold-hover: "#e8d69e"
  clay: "#f4f3ee"
  clay-deep: "#eceae2"
  clay-light: "#fafaf7"
  glass: "rgb(255 255 255 / 82%)"
  glass-solid: "#ffffff"
  hero-key: "#f4f1e6"
  dark-page: "#0f1613"
  dark-paper: "#141c18"
  dark-surface: "#151d19"
  dark-ink: "#ece7d8"
  dark-muted: "#b9c4b8"
  dark-accent: "#e0bb7c"
  dark-line-strong: "#6f8377"
  dark-brand-solid: "#2b6b57"
  notice-warning-border-dark: "#b7791f"
  notice-warning-text-dark: "#f6d58f"
  notice-danger-border-dark: "#c2535b"
  notice-danger-text-dark: "#f4a8ad"
typography:
  legacy-interface:
    fontFamily: "Barlow Semi Condensed, Arial, Helvetica, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  display:
    fontFamily: "Figtree, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "clamp(2rem, 4.2vw, 3rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Figtree, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "Figtree, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Figtree, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
  lead:
    fontFamily: "Figtree, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.6
  control:
    fontFamily: "Figtree, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.4
  label:
    fontFamily: "Figtree, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
  label-small:
    fontFamily: "Figtree, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.4
  caption:
    fontFamily: "Figtree, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.08em"
  arabic:
    fontFamily: "Noto Naskh Arabic, Amiri, Times New Roman, serif"
    fontSize: "1.875rem"
    lineHeight: 2.15
  arabic-card:
    fontFamily: "Noto Naskh Arabic, Amiri, Times New Roman, serif"
    fontSize: "1.25rem"
    lineHeight: 2
  arabic-feature:
    fontFamily: "Noto Naskh Arabic, Amiri, Times New Roman, serif"
    fontSize: "1.75rem"
    lineHeight: 2
rounded:
  none: "0px"
  xs: "4px"
  sm: "8px"
  control: "10px"
  panel: "14px"
  surface: "20px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  target: "44px"
components:
  button-primary:
    backgroundColor: "{colors.brand-solid}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.control}"
    height: "44px"
  button-hero-key:
    backgroundColor: "{colors.hero-key}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "44px"
  site-header:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
    height: "60px"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "44px"
---

# Design System: Qiraat Hub

## Overview

**Creative North Star: "The Lamp Room"**

Qiraat Hub is a warm ivory, deep-green study room for adults. The live interface is flat: one hairline edge, at most one soft shadow per plane, no embossing, and a single accent. Calm geometry does the work that material effects did in the first shell pass, so the Arabic text is never competing with decoration.

The live interface is the **reader shell**, the only interface since Phase 3A removed the `readerV2` flag and the legacy reader/home. It keeps a compact header, a green search hero, short index tiles and a wide reading column.

**Scope.** This file describes the live reader shell (`html[data-ui="quran"]`). The unscoped rules in `apps/web/src/app/globals.css` and the restored block at its end are the pre-v2 layer, described at the end of this file as legacy.

**Key characteristics**

- Warm ivory page, white surfaces, deep-green ink and a flat green hero panel; muted-gold function accents.
- Flat by default: hairline borders, no inset embossing, no layered page gradients.
- Bento tiles for browsing; ruled rows for long lists.
- Three depth planes: page, card, floating control.
- Independent Arabic typography, free of every effect.
- One light theme and one dark theme, both held to WCAG 2.2 AA.

## The Flat Layer

The shell rewrite (`2e71409`) replaced the first shell pass's materials (paper sheet, clay pad, carved field, printed plate, heavy glass) with a flat layer. The block that starts at "Reach, size and grid" in `globals.css` is where it is defined.

| Plane       | Treatment                                      | Used for                        |
| ----------- | ---------------------------------------------- | ------------------------------- |
| Page        | One flat colour (`page`), no gradients         | The background                  |
| Card        | `surface`, 1px `line` edge, no shadow          | Index tiles, Surah cards, chips |
| Reading row | Transparent with a 1px bottom rule             | Verses                          |
| Hero panel  | Flat `brand-solid` green, 20px radius, lift 2  | The home search hero            |
| Floating    | `surface` or `glass`, lift 3–4                 | Drawers, dialogs, the audio bar |
| Bar         | `glass` at 82%, 14px blur, 1px bottom hairline | The header                      |

**The One Plane Rule.** An element sits on one plane and gets that plane's treatment. A card does not also get a lift, and a reading row is never a card.

## Colors

Every value below is contrast-tested against `--surface` (`#ffffff`). Ratios are in the comments in `globals.css`.

### Light theme

- **Deep Forest** (`brand` `#123d32`): headings, primary actions, active links.
- **Muted Gold** (`accent` `#81672f`): focus ring, large accents. 5.05:1.
- **Gold Ink** (`accent-ink` `#6b5423`): small accent text on clay. 7.13:1 on surface, 5.94:1 on clay.
- **Workbook Gold** (`gold` `#d9c27f`): small accents. **Never text:** 1.65:1.
- **Forest Ink** (`ink` `#23332c`), **Moss Muted** (`muted` `#53665b`): text. Muted is 5.48:1.
- **Paper Rule** (`line` `#ded8c4`), **Strong Paper Rule** (`line-strong` `#8a8058`): dividers and edges. `line-strong` is 3.92:1, so it meets the 3:1 non-text minimum. `line` is decoration only.
- **Clay**, **Clay Deep**, **Clay Light** (`#f4f3ee`, `#eceae2`, `#fafaf7`): quiet tinted panels. The rim is transparent in the flat layer.
- **Hero Key** (`hero-key` `#f4f1e6`): the pill actions on the green hero panel.
- **Deletion Red** (`danger` `#9a3329`): destructive account actions only.

### Dark theme

- Page `#0f1613`, paper `#141c18`, surface `#151d19`, ink `#ece7d8`.
- Muted `#b9c4b8` (9.55:1), accent `#e0bb7c`, strong rule `#6f8377` (4.25:1).
- Notices: dark-theme warning and danger notices use `#b7791f` / `#c2535b` borders with `#f6d58f` / `#f4a8ad` text.
- Filled controls use **brand-solid** `#2b6b57` with white text (6.28:1). Never white on `--brand` in the dark theme.

**The Guest-First Color Rule.** Deep green is the working field and the primary action colour. Gold assists the reading action; it never replaces it.

## Typography

**Interface font:** Figtree (self-hosted, woff2, `assets/fonts/figtree`), with Helvetica and Arial fallbacks.

**Arabic font:** Noto Naskh Arabic, Amiri, then a system serif.

**Legacy interface font:** Barlow Semi Condensed (`legacy-interface`) remains the base face of the pre-v2 pages and the document default; the Quran UI (`data-ui="quran"`) overrides it with Figtree. It is retained until those pages migrate, then removed. No new typeface is added by the flat layer.

### Hierarchy

- **Display** (600, clamp 2–3rem, 1.08, −0.03em): the home promise on the green board. Carries a 1px dark text-shadow.
- **Headline** (600, 1.5rem, 1.25): page and section headings.
- **Title** (600, 1.0625rem): tile and card headings.
- **Body** (400, 1rem, 1.7).
- **Lead** (400, 1.125rem, 1.6): introductory copy and larger metadata.
- **Control** (600, 0.9375rem): buttons, tabs, navigation links.
- **Label** (600, 0.875rem): counts, metadata, field labels.
- **Label small** (600, 0.8125rem): dense metadata and secondary counts.
- **Caption** (600, 0.75rem, 0.08em tracking, uppercase): section labels.
- **Arabic on cards** (1.25rem on index cards, 1.5rem on continue reading, 1.75rem on the verse of the day; line-height 2): the Arabic Naskh/Amiri face at tile scale.
- **Arabic reading text** (Noto Naskh Arabic / Amiri, 1.875rem or larger, line-height 1.8–2.15).

**The Two-Script Rule.** No shadow, filter or transform is applied to the Arabic Quran face, its size or its direction. `text-shadow`, `filter` and `-webkit-text-stroke` are reset on every Arabic class.

## Layout

Page content and the header share one column: `min(100% - 32px, 1180px)`, widening to 1360px at 1280px and 1520px at 1680px. The reader keeps an 812px verse column. The header bar is 60px tall.

**Hero.** A flat green panel with a 1.3fr working board and a 0.7fr facing column. Below 900px the two stack, with a hairline between them.

**Bento.** Browsing areas use a 6-column grid with unequal spans. On the home page, the continue-reading tile spans 4 and the goal tile spans 2; verse of the day and popular links split 3 and 3. On the Quran index, the first tile is 2×2 and the rest are single tiles. Below 861px the index drops to 2 columns, then 1.

**Long indexes stay ruled.** The reader keeps a single reading column. A bento grid of 114 verses is a wall, not a page.

**The First-View Rule.** The first viewport shows the search field, the reading entry point and real Surah data without account, learning or browser state.

## Elevation and Depth

Depth is a short scale of soft shadows, used only to say a thing floats. Cards and rows carry none.

- **Lift 1** (`0 1px 2px`): resting controls.
- **Lift 2** (`0 2px 8px`): the hero panel.
- **Lift 3** (`0 8px 24px`): floating bars.
- **Lift 4** (`0 16px 40px`): drawers and the Surah switcher.
- **Glow** (`0 0 0 3px` accent at 34%): the selected verse ring.
- **Glass** (`backdrop-filter: blur(14px) saturate(140%)`): the header only.

`--press` and `--raise` are defined as no-ops so older rules that reference them render flat.

**The Depth Is Functional Rule.** Depth says which plane a thing lives on and answers a person's action. It never makes text theatrical.

## Shapes

- **Soft** (4–20px, pill): controls 10px, panels 14px, the hero and large surfaces 20px (14px on narrow screens), chips and hero keys fully round.
- No hard-edged or offset shapes remain in the live shell.

## Standards

**Targets.** Controls have a 44px minimum height (`--target: 44px`). Header icon buttons are 44×44. Reader icon buttons are 40px wide and still 44px tall.

**Focus.** One ring: 3px, offset 3px, colour `--focus-ring` (5.05:1 light, 9.49:1 dark). The shell no longer uses a 2px ring anywhere.

**Non-text contrast.** Field, card and control edges use `--line-strong` at 3:1 or more. `--line` is for decoration between text blocks only.

**Transparency.** Glass falls back to an opaque sheet when `backdrop-filter` is missing, and under `prefers-reduced-transparency: reduce`.

**Contrast preference.** Under `prefers-contrast: more`, borders go to ink, shadows drop, and glass turns opaque.

**Forced colours.** Under `forced-colors: active`, every filled surface gets a `CanvasText` border on `Canvas`, filled controls use `ButtonFace`/`ButtonText`, and focus uses `Highlight`.

**Motion.** State change is 160ms `cubic-bezier(0.22, 0.61, 0.36, 1)`. Movement is press and hover feedback only. Nothing animates on load or on scroll. Under `prefers-reduced-motion: reduce`, animations are cut to near-instant, movement is removed, and colour, border and opacity transitions stay at 120ms so state changes remain visible.

**Reflow.** No horizontal scrolling at 320px. `scroll-margin-top: 140px` keeps anchors clear of the sticky header and context bar.

## Components

### Buttons

- **Primary:** solid `brand-solid`, `on-brand` text, 44px minimum height, no border.
- **On the green hero:** the hero key, a pill in warm paper (`hero-key`) with ink text, 48px.
- **Secondary:** `surface` with a 1px `line-strong` edge and ink text.
- **Danger:** `danger` red, destructive account actions only.

### Navigation

- Header: 60px glass bar, 1px bottom hairline, no shadow. The Explore menu is a disclosure that holds Quran, Juz and Revelation Order; a menu button opens the drawer below 901px.
- Drawers: right-hand panes with a left hairline and lift 4, platform focus trap.
- Index tabs: a flat rail with an active tab.

### Cards and containers

- **Hero:** flat green panel, lift 2.
- **Bento tile and index tile:** `surface`, 1px `line`, no shadow; the first Quran index tile is 2×2.
- **Verse of the day and continue reading:** cards in the bento grid, Arabic at 28px and 24px.
- **Verse row:** transparent, 1px bottom rule. Selected verse: gold glow ring.
- **Audio bar:** `surface` with a 1px edge and a soft upward shade.

### Chips and fields

- **Chip:** `surface`, 1px `line`, pill; hover moves the edge to `line-strong` and fills `tint`.
- **Search field:** light field inside the green hero, 12px radius.

## Legacy layer (pre-v2)

The shell above is what users see; there is no flag-off interface. Some older `.panel` and `.field` classes still render on pages that have not moved to the shell; their rules sit at the end of `globals.css`. They must not be styled from this document.

## Do's and Don'ts

### Do

- Keep public reading, search, Surah browsing, Juz browsing and listening available without an account.
- Give the guest reading action the strongest position in the hero.
- Use data-backed Surah names, counts and routes.
- Give each element one plane from the Flat Layer table.
- Keep every raise and press paired with a visible 3px focus ring.
- Keep the Arabic Naskh/Amiri face, its size and direction free of effects.
- Test both themes, 320px reflow and reduced motion for every change.

### Don't

- Fabricate Surah text, Arabic decoration, listening progress, reading history, learning availability or rights.
- Put account-bound actions above guest reading.
- Replace the ivory and forest palette with a cool blue-paper system.
- Add shadows, inset embossing or gradients to cards, rows or the page background.
- Put a lift on an element that already has a hairline edge.
- Turn a long reading column into a card wall.
- Animate page load, scroll or every card hover.
- Use gold as text colour, or `--line` as a control edge.
- Change reader behaviour, or let an appearance control change Arabic text selection.
