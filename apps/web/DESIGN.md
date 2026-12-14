---
name: Qiraat Hub
description: A guest-first Quran reading space. The live shell is built from layered materials.
colors:
  brand: "#123d32"
  brand-solid: "#123d32"
  on-brand: "#ffffff"
  page: "#f5f2e8"
  paper: "#fbf8ef"
  surface: "#fffefa"
  ink: "#23332c"
  muted: "#53665b"
  accent: "#81672f"
  accent-ink: "#6b5423"
  danger: "#9a3329"
  line: "#ded8c4"
  line-strong: "#8a8058"
  tint: "#e8eee8"
  selection: "#d8dfcd"
  gold: "#d9c27f"
  gold-hover: "#e8d69e"
  clay: "#efe9d9"
  clay-deep: "#e2dac3"
  clay-light: "#faf6ec"
  rim: "rgb(255 255 255 / 82%)"
  glass: "rgb(251 248 239 / 78%)"
  glass-solid: "#fbf8ef"
  plate-fill: "#d9c27f"
  plate-ink: "#1b2a22"
  dark-page: "#0e1713"
  dark-paper: "#121d18"
  dark-surface: "#16221c"
  dark-ink: "#ece7d8"
  dark-muted: "#b9c4b8"
  dark-accent: "#e0bb7c"
  dark-line-strong: "#6f8377"
  dark-brand-solid: "#2b6b57"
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
  arabic:
    fontFamily: "Noto Naskh Arabic, Amiri, Times New Roman, serif"
    fontSize: "1.875rem"
    lineHeight: 2.15
rounded:
  none: "0px"
  sm: "8px"
  control: "12px"
  panel: "18px"
  surface: "26px"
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
    height: "48px"
  button-plate:
    backgroundColor: "{colors.plate-fill}"
    textColor: "{colors.plate-ink}"
    rounded: "{rounded.none}"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.brand}"
    rounded: "{rounded.control}"
    height: "44px"
  site-header:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
    height: "53px"
  search-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "48px"
---

# Design System: Qiraat Hub

## Overview

**Creative North Star: "The Lamp Room"**

The workbook stays. Qiraat Hub is a warm ivory, deep-green study room for adults, and the material is how the room is built. Each surface belongs to one named physical layer, and each layer has one job. That single rule keeps ten visual languages from turning into noise.

The live interface is the **reader shell**, which `apps/web/src/lib/features.ts` turns on with `readerV2`. It keeps the calm reading geometry: a compact header, a search hero, short index tiles and a wide reading column. It no longer keeps the flat near-white palette. The shell now carries the same materials as the rest of the site, on the workbook palette.

**Scope.** This file describes the live reader shell. The block above `Material layer` in `apps/web/src/app/globals.css` is the pre-v2 layer. It still serves the legal, contact, search and account pages and is described at the end of this file as legacy.

**Key characteristics**
- Warm ivory and paper surfaces, a deep-green working board, muted-gold function accents.
- Ten styles, each in one defined role, never mixed inside one element.
- Bento grids for browsing; ruled rows for long lists.
- Three depth planes: page, card, floating control.
- Independent Arabic typography, free of every material treatment.
- One light theme and one dark theme, both held to WCAG 2.2 AA.

## Materials

Each material is a rule, not a mood. One element gets one material.

| Material | Style family | Used for | Never used for |
| --- | --- | --- | --- |
| Paper sheet | Skeuomorphism | Hero sheet, surah card, verse cards, notes, verse of the day | Actions |
| Clay pad | Claymorphism | Bento tiles, continue-reading pad, audio bar, chips | Quran text |
| Glass pane | Glassmorphism, Liquid Glass | Header, nav and settings drawers, search dialog, reader context bar, index tabs | Long reading areas |
| Carved field | Neumorphism | Search fields, selects, pressed controls, selected options | Primary actions |
| Printed plate | Brutalism | The "Surah List" action: the one hard edge on the home page | Anything else |
| Bare rules | Minimalism | Section labels, long indexes, footnotes | — |
| Dense atlas | Maximalism | The Juz atlas and the bento browse grid | Body copy |
| Unequal grid | Bento grid | Home browse tiles, Quran index, Juz atlas | Long text |
| Depth planes | Spatial UI | Verse cards, floating bars, focus lift | Paper text |

**The One Material Rule.** Never stack two style families inside one element. A clay tile holds a paper note, not another clay tile.

## Colors

Every value below is contrast-tested against `--surface` (`#fffefa`). Ratios are in the comments in `globals.css`.

### Light theme
- **Deep Forest** (`brand` `#123d32`): headings, primary actions, active links.
- **Muted Gold** (`accent` `#81672f`): focus ring, large accents. 5.05:1.
- **Gold Ink** (`accent-ink` `#6b5423`): small accent text on clay. 7.13:1 on surface, 5.94:1 on clay.
- **Workbook Gold** (`gold` `#d9c27f`): the plate fill and note spines. **Never text:** 1.65:1.
- **Forest Ink** (`ink` `#23332c`), **Moss Muted** (`muted` `#53665b`): text. Muted is 5.48:1.
- **Paper Rule** (`line` `#ded8c4`), **Strong Paper Rule** (`line-strong` `#8a8058`): dividers and edges. `line-strong` is 3.92:1, so it meets the 3:1 non-text minimum. `line` is decoration only.
- **Clay**, **Clay Deep**, **Clay Light**: padded tiles, pads, carved fields.
- **Rim** (`rim`): the lit top edge of a raised surface.
- **Deletion Red** (`danger` `#9a3329`): destructive account actions only.

### Dark theme
- Page `#0e1713`, paper `#121d18`, surface `#16221c`, ink `#ece7d8`.
- Muted `#b9c4b8` (9.55:1), accent `#e0bb7c`, strong rule `#6f8377` (4.25:1).
- Filled controls use **brand-solid** `#2b6b57` with white text (6.28:1). Never white on `--brand` in the dark theme.

**The Guest-First Color Rule.** Deep green is the working field and the primary action colour. Gold assists the reading action; it never replaces it.

## Typography

**Interface font:** Figtree (self-hosted, woff2, `assets/fonts/figtree`), with Helvetica and Arial fallbacks.

**Arabic font:** Noto Naskh Arabic, Amiri, then a system serif.

**Legacy interface font:** Barlow Semi Condensed (`legacy-interface`) remains the base face of the pre-v2 pages and the document default; the Quran UI (`data-ui="quran"`) overrides it with Figtree. It is retained until those pages migrate, then removed. No new typeface is added by the material layer.

### Hierarchy
- **Display** (600, clamp 2–3rem, 1.08, −0.03em): the home promise on the green board. Carries a 1px dark text-shadow.
- **Headline** (600, 1.5rem, 1.25): page and section headings.
- **Title** (600, 1.0625rem): tile and card headings.
- **Body** (400, 1rem, 1.7).
- **Label** (600–700, 0.75–0.875rem): navigation, actions, counts, metadata. Section labels are uppercase with 0.08em tracking.
- **Arabic reading text** (Noto Naskh Arabic / Amiri, 1.875rem or larger, line-height 1.8–2.15).

**The Two-Script Rule.** No material, shadow, filter or transform is applied to the Arabic Quran face, its size or its direction. `text-shadow`, `filter` and `-webkit-text-stroke` are reset on every Arabic class.

## Layout

Centered content at `min(100% - 40px, 1040px)`, with 20px gutters on narrow screens. The reader keeps an 812px verse column.

**Hero.** A paper sheet with two extra edge rings (6px and 7px) on a desk. Inside, a 1.15fr green working board and a 0.85fr clay pad. Below 900px the two stack, and the pad moves under the board with a top rule.

**Bento.** Browsing areas use a 6-column grid with unequal spans. On the home page, the continue-reading tile spans 4 and the goal tile spans 2; verse of the day and popular links split 3 and 3. A tile that is alone spans the full width. On the Quran index, the first tile is a 2×2 wide tile and the rest are single tiles, so the grid packs with no holes. Below 861px the index drops to 2 columns, then 1.

**Long indexes stay ruled.** The reader keeps a single reading column. A bento grid of 114 verses is a wall, not a page.

**The First-View Rule.** The first viewport shows the search field, the reading entry point and real Surah data without account, learning or browser state.

## Elevation and Depth

Depth is a scale, not a decoration. Each step names a plane:

- **Lift 1** (`0 1px 2px` + `0 1px 1px`): resting controls, index tiles, verse cards.
- **Lift 2** (`0 4px 10px` + `0 1px 2px`): bento tiles, surah card, glass header.
- **Lift 3** (`0 14px 30px` + `0 4px 10px`): hovered tiles, audio bar.
- **Lift 4** (`0 26px 58px` + `0 8px 20px`): hero sheet, open dialogs, drawers.
- **Press** (`inset 0 2px 5px`): carved fields, pressed controls, selected options.
- **Raise** (`inset 0 1px 0 rim` + `inset 0 -2px 4px`): the lit top edge of a raised surface.
- **Plate** (`5px 5px 0` hard offset): the one gold action.
- **Glow** (`0 0 0 3px` accent at 34%): the selected verse ring.
- **Glass** (`backdrop-filter: blur(18px) saturate(160%)`): navigation, drawers, dialogs and the reader bar, with a lit 1px specular line.

**The Depth Is Functional Rule.** Depth says which plane a thing lives on and answers a person's action. It never makes paper text theatrical.

## Shapes

- **Soft** (8–26px, pill): every surface, control and tile.
- **Hard** (0px, 2px border, hard offset): the gold plate only. The contrast marks it as a real action.

## Standards

**Targets.** Every control is at least 44×44 CSS pixels: header and verse icon buttons, chips, tabs, drawer rows, pills and stepper buttons. `--target: 44px` holds the value.

**Focus.** One ring: 3px, offset 3px, colour `--focus-ring` (5.05:1 light, 9.49:1 dark). The shell no longer uses a 2px ring anywhere.

**Non-text contrast.** Field, card and control edges use `--line-strong` at 3:1 or more. `--line` is for decoration between text blocks only.

**Transparency.** Glass falls back to an opaque sheet when `backdrop-filter` is missing, and under `prefers-reduced-transparency: reduce`.

**Contrast preference.** Under `prefers-contrast: more`, borders go to ink, shadows drop, and glass turns opaque.

**Forced colours.** Under `forced-colors: active`, every material surface gets a `CanvasText` border on `Canvas`, filled controls use `ButtonFace`/`ButtonText`, and focus uses `Highlight`.

**Motion.** All state change is 160ms `cubic-bezier(0.22, 0.61, 0.36, 1)`. Movement is press and hover feedback only: 1–2px lift, 2px plate travel. Nothing animates on load or on scroll. Under `prefers-reduced-motion: reduce`, transforms are removed and transitions fall to 0.01ms.

**Reflow.** No horizontal scrolling at 320px. `scroll-margin-top: 140px` keeps anchors clear of the sticky header and context bar.

## Components

### Buttons
- **Primary:** solid `brand-solid`, 48px, 12px radius, raised rim, 1px hover lift.
- **On the green board:** warm-paper face with a paper rim, so it reads as a raised key.
- **Secondary:** clay-raised surface, strong-paper border, 44px.
- **Plate:** gold face, 2px ink border, square corners, 5px hard offset. Hover travels up-left; press travels down-right and drops the shadow. One per page.
- **Danger:** oxide red, same depth as primary. Destructive account use only.

### Navigation
- Header: 53px glass pane with a specular top line and a soft drop shadow. The rail wraps on small screens; the header stays sticky.
- Drawers: right-hand 384px panes with a lit inner edge, platform focus trap.
- Index tabs: a glass rail with a raised active tab.

### Cards and containers
- **Hero:** paper sheet with two edge rings; green board on the left, clay pad on the right.
- **Bento tile:** clay gradient, 18px radius, lit rim, inner bottom shade.
- **Continue reading:** clay pad with a raised surface and a 2px hover lift.
- **Verse of the day:** paper note with a 3px gold spine.
- **Index tile:** paper face, lit rim, 64px minimum height. The first tile is 2×2 and 44px number disc.
- **Surah card:** clay sheet with a calligraphic name column.
- **Verse card:** paper sheet, lift 1, 1px hover rise. Selected verse: gold rim, glow ring, lift 3.
- **Audio bar:** clay device panel with a carved groove and raised controls.

### Fields
- Carved: surface background strong-paper border, 12px radius, inset press shadow. The home search sits inside the green board and uses a light carved face.

### Notes
- `study-aid`, result notes and rights disclosures read as paper notes with a gold spine.

## Legacy layer (pre-v2)

`featureFlags.readerV2` is `true`, so the classes above that block describe what users see. With the flag off, the older `.home-hero`, `.surah-index`, `.mushaf-page`, `.panel` and `.field` classes still render. They are kept for the tests that pin every flag off and for the pages that have not moved to the shell. They must not be styled from this document.

## Do's and Don'ts

### Do
- Keep public reading, search, Surah browsing, Juz browsing and listening available without an account.
- Give the guest reading action the strongest position in the hero.
- Use data-backed Surah names, counts and routes.
- Give each element one material from the Materials table.
- Keep every raise and press paired with a visible 3px focus ring.
- Keep the Arabic Naskh/Amiri face, its size and direction free of material effects.
- Test both themes, 320px reflow and reduced motion for every change.

### Don't
- Fabricate Surah text, Arabic decoration, listening progress, reading history, learning availability or rights.
- Put account-bound actions above guest reading.
- Replace the ivory and forest palette with a cool blue-paper system.
- Use the plate for more than one action per page.
- Put more than one style family inside one element.
- Turn a long reading column into a card wall.
- Animate page load, scroll or every card hover.
- Use gold as text colour, or `--line` as a control edge.
- Change reader behaviour, or let an appearance control change Arabic text selection.
