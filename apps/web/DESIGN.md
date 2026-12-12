---
name: Qiraat Hub
description: A guest-first Quran reading and learning workbook, built from layered materials.
colors:
  brand: "#123d32"
  page: "#f5f2e8"
  paper: "#fbf8ef"
  surface: "#fffefa"
  ink: "#23332c"
  muted: "#53665b"
  accent: "#81672f"
  danger: "#9a3329"
  line: "#ded8c4"
  line-strong: "#b5aa88"
  tint: "#e8eee8"
  selection: "#d8dfcd"
  gold: "#d9c27f"
  gold-hover: "#e8d69e"
  clay: "#efe9d9"
  clay-deep: "#e2dac3"
  clay-light: "#faf6ec"
  rim: "rgb(255 255 255 / 82%)"
  glass: "rgb(251 248 239 / 90%)"
typography:
  display:
    fontFamily: "Barlow Semi Condensed, Arial, Helvetica, sans-serif"
    fontSize: "clamp(2.75rem, 5vw, 4.5rem)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Barlow Semi Condensed, Arial, Helvetica, sans-serif"
    fontSize: "clamp(1.6rem, 3vw, 2.35rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Barlow Semi Condensed, Arial, Helvetica, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 650
    lineHeight: 1.2
  body:
    fontFamily: "Barlow Semi Condensed, Arial, Helvetica, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
  arabic:
    fontFamily: "Noto Naskh Arabic, Amiri, Times New Roman, serif"
    fontSize: "1.875rem"
    lineHeight: 2.15
rounded:
  none: "0px"
  nav: "8px"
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
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "11px 18px"
    height: "46px"
  button-primary-on-green:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.brand}"
    rounded: "{rounded.control}"
    padding: "11px 18px"
    height: "46px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.brand}"
    rounded: "{rounded.control}"
    padding: "9px 14px"
    height: "42px"
  button-learning:
    backgroundColor: "{colors.gold}"
    textColor: "#1b2a22"
    rounded: "{rounded.none}"
    padding: "10px 16px"
    height: "44px"
  site-header:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.brand}"
    padding: "12px 0"
  search-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 14px"
    height: "46px"
---

# Design System: Qiraat Hub

## Overview

**Creative North Star: "The Lamp Room"**

The workbook stays. Qiraat Hub is still a warm ivory, deep-green study book for adults: the same palette, the same condensed Latin type, the same independent Arabic face, the same guest-first promise. What changes is the material. Each surface now belongs to a named physical layer, and each layer has one job. That single rule keeps ten visual languages from turning into noise.

The page reads like a desk in a lamp-lit reading room. The navigation is a thick pane of glass. The hero is a paper sheet in a cloth-covered board. The index beside it is a pad of clay. Fields and active controls are carved into the material. One action is a hard printed plate. Depth is used to say which plane a thing lives on: page, card, or floating control.

**Key Characteristics:**
- Warm ivory and paper surfaces, deep-green working board, muted-gold function accents.
- Ten styles, each in a defined role, never mixed inside one element.
- Unequal bento tiles for browsing; ruled rows for long indexes.
- Layered depth: a page plane, a card plane, and a floating control plane.
- Independent Arabic typography, untouched by any material treatment.

## Materials

Each material below is a rule, not a mood. One element gets one material.

| Material | Style family | Used for | Never used for |
| --- | --- | --- | --- |
| Paper sheet | Skeuomorphism | Hero sheet, mushaf page, ayah cards, notes | Actions |
| Clay pad | Claymorphism | Surah index pad, bento tiles, audio panel | Text areas or scripture |
| Glass pane | Glassmorphism, Liquid Glass | Header, navigation rail, surah navigation bar | Large reading areas |
| Carved field | Neumorphism | Inputs, pressed controls, selected radio cards, fact chips | Primary actions |
| Printed plate | Brutalism | The gold learning action only | Anything else |
| Bare rules | Minimalism | Section headings, long indexes, footnotes | — |
| Dense atlas | Maximalism | The Juz atlas and the hero bento | Body copy |
| Unequal grid | Bento grid | Explore, Learn, Juz | The 114-row Surah index |
| Depth planes | Spatial UI | Ayah cards, floating control bars, focus lift | Decorative float on paper text |

**The One Material Rule.** Never stack two style families inside one element. A clay tile holds a printed plate, not another clay tile.

## Colors

The palette is unchanged and still leads with deep green against ivory paper. Gold is support, never a substitute for scripture.

### Primary
- **Deep Forest** (`brand`): the hero board, headings, primary actions, active links.

### Secondary
- **Muted Gold** (`accent`): Surah numbers, focus outlines, note spines.
- **Workbook Gold** (`gold`): the printed learning plate and the note spine only.
- **Gold Highlight** (`gold-hover`): hover and focus compensation.

### Material neutrals
- **Clay** (`clay`), **Clay Deep** (`clay-deep`), **Clay Light** (`clay-light`): padded tiles, index pad, carved fields.
- **Rim** (`rim`): the lit top edge of every raised surface.
- **Deletion Red** (`danger`): destructive account actions only.
- **Warm Page**, **Workbook Paper**, **Warm Surface**, **Forest Ink**, **Moss Muted**, **Paper Rule**, **Strong Paper Rule**, **Sage Tint**, **Soft Selection**: as before.
- **Header Glass** (`glass`): translucent navigation only.

**The Guest-First Color Rule.** Deep green is the strong working field and primary navigation color. Gold assists the reading action; it never replaces it.

## Typography

**Display and Body Font:** Barlow Semi Condensed (self-hosted, Arial/Helvetica fallback)

**Arabic Font:** Noto Naskh Arabic, Amiri, then a system serif fallback

No new typeface was added. Distinction comes from treatment: the display line is large, tight and heavy on a cloth-green board, so the promise is the loudest element on the page without a decorative font.

### Hierarchy
- **Display** (600, 2.75–4.5rem, 1.04 line-height, −0.035em): the homepage promise. Carries a 1px dark text-shadow on the green board.
- **Headline** (600, 1.6–2.35rem, 1.15): section headings.
- **Title** (650, 1.25rem): tile and card headings.
- **Body** (400, 1rem, 1.7): interface copy.
- **Label** (600–700, 0.8125–0.9375rem): navigation, actions, counts, metadata.
- **Arabic reading text** (Noto Naskh Arabic / Amiri, 1.875rem or larger, 2.15): verified Quran text.

**The Two-Script Rule.** No material, shadow, or interface style is applied to the Arabic Quran face, its size, or its direction.

## Layout

Centered 80rem workspace, 32px desktop padding, 20px on narrow screens. The hero stays a ruled two-column sheet: 1.15fr green board and 0.85fr clay index pad, stacked at 900px and below.

The hero sheet sits on two extra paper edges (6px and 7px rings), so it reads as a sheet on a desk rather than a card on a page.

**Bento grid.** Browsing sections use a 6-column grid with unequal spans: the Juz tile spans 4, the surah index tile spans 2, the recitation tile spans the full 6. On narrow screens every tile spans the full width. The Juz atlas uses the same 6-column grid: every tenth division becomes a full-width chapter tile, so the grid packs with no holes.

**Long indexes stay ruled.** The 114-row Surah index keeps full-width rows, because a bento grid of 114 cards is a wall, not an index.

**The First-View Rule.** The first viewport presents the guest reading promise and real first-three-Surah metadata without account, learning, or browser state.

## Elevation & Depth

Depth is a scale, not a decoration. Each step names a plane:

- **Lift 1** (`0 1px 2px` + `0 1px 1px`): resting controls and nav links.
- **Lift 2** (`0 4px 10px` + `0 1px 2px`): ayah cards, Juz tiles, hover rows.
- **Lift 3** (`0 14px 30px` + `0 4px 10px`): clay pads, audio panel, mushaf sheet.
- **Lift 4** (`0 26px 58px` + `0 8px 20px`): the hero sheet and a selected ayah.
- **Press** (`inset 0 2px 5px`): carved fields, pressed buttons, selected radio cards.
- **Raise** (`inset 0 1px 0 rim` + `inset 0 -2px 4px`): the lit top edge of a raised surface.
- **Printed plate** (`5px 5px 0` hard offset): the gold learning action only.
- **Glow** (`0 0 0 3px rgb(232 214 158 / 60%)`): the selected ayah ring.

**The Depth Is Functional Rule.** Depth says which plane a thing lives on and answers a person's action. It is never used to make paper text theatrical.

## Shapes

Two shape families, kept apart:
- **Soft shapes** (8–26px, pill): every surface, control and tile.
- **Hard shapes** (0px, 2px border, hard offset): the gold learning plate only. The contrast marks it as a real action.

## Components

### Buttons
- **Primary:** deep-green gradient face, lit top rim, dark bottom rim, 12px radius, 46px height, lift 5px. Hover raises 2px; press inverts to an inset shadow.
- **Primary on green:** warm-paper face with a paper rim and a deep bottom shade, so it reads as a raised key on the green board.
- **Secondary:** clay-raised surface, strong-paper border, 12px radius, 42px height.
- **Learning:** brutalist gold plate, 2px ink border, square corners, 5px hard offset shadow. Hover moves it up-left; press moves it down-right and removes the shadow.
- **Danger:** oxide-red gradient, same depth as primary, destructive-account use only.
- **Focus:** 3px muted-gold outline, 3px offset, on every control.

### Navigation
- Glass pane: 22px backdrop blur with 165% saturation, a lit 1px specular line across the top edge, and a soft drop shadow.
- Links sit in a glass rail: 4px padding, 18px radius on small screens, pill above 768px. Hover lifts to a warm surface; press carves inward.
- Falls back to opaque paper when `backdrop-filter` is unsupported.
- Mobile: the rail wraps; the header stays sticky.

### Cards and containers
- **Hero:** paper sheet with two edge rings, 26px radius, and a cloth-green board on the left with an inset spine line where board meets paper.
- **Surah index pad:** clay gradient, lit top edge, an inset shade along the bottom, and a 3px gold-grey rule under the top edge.
- **Surah rows:** ruled, 62px minimum, with a punched clay number disc. Hover lifts the row and shifts it 3px; press carves it.
- **Bento tiles:** 26px radius, clay tint, lit rim, inset bottom shade, 208px minimum height.
- **Juz tiles:** paper cards with lift 2; every tenth one becomes a wide sage chapter tile.
- **Ayah cards:** white-to-paper gradient, lift 2, hover rise of 2px. Selected ayah: gold rim, glow ring, lift 4.
- **Mushaf page:** bound sheet with a spine shade on both sides, 18px radius, lift 3.
- **Audio:** clay device panel with a carved progress groove, raised buttons, and a gold-to-accent progress fill.

### Inputs and fields
- Carved field: warm surface, strong-paper border, 12px radius, inset press shadow.
- Focus keeps the 3px gold outline.
- Reader preference cards: clay-raised; the checked card becomes carved with a 1px brand inner ring.

### Shared page classes
- `panel` (18px radius, lift 2) and `panel-tight` (12px radius, lift 1): the paper card used on account, sign-in, bookmarks, settings, contact and the sponsor page.
- `field`: the carved input, select and textarea surface. Every field inside `main` also gets this treatment without the class.
- `about`, `contact`, `careers`, `internships`, `sponsor` and `changelog` are flag-gated. When a flag is off the route returns 404 by design.
- `public/offline.html` is a static page that must load with no network. It repeats the tokens, the paper card, the note and the two action buttons inline, so it needs no stylesheet.

### Notes
- `future-release-note`, `search-result` and `source-note` read as paper notes with a 3px gold spine.

## Motion

All state change is 160ms `cubic-bezier(0.22, 0.61, 0.36, 1)`. Movement is limited to press and hover feedback: 1–2px lift, 3px row shift, 2px plate travel. Nothing animates on scroll or on load.

Under `prefers-reduced-motion: reduce`, all transforms are removed and transitions fall to 0.01ms.

## Do's and Don'ts

### Do:
- **Do** keep public reading, search, Surah browsing, Juz browsing, and listening available without an account.
- **Do** give the deep-green guest-reading action the strongest position on the homepage.
- **Do** use data-backed Surah names, counts, and routes.
- **Do** give each element one material from the Materials table.
- **Do** keep the Arabic Naskh/Amiri face, its size and its direction free of material effects.
- **Do** keep every raise and press paired with a visible focus outline.
- **Do** fall back to opaque paper when `backdrop-filter` or `forced-colors` requires it.

### Don't:
- **Don't** fabricate Surah text, Arabic decoration, listening progress, reading history, learning availability, or resource rights.
- **Don't** place account-bound actions above guest reading, or imply a learning journey exists when no approved destination is set.
- **Don't** replace the deep-green and warm-ivory palette with a cool blue-paper system.
- **Don't** use the brutalist plate for more than the one learning action.
- **Don't** put more than one style family inside a single element.
- **Don't** turn the 114-row Surah index into a card wall.
- **Don't** animate page load, scroll, or every card hover.
- **Don't** change Quran reader behavior, or let an appearance control change Arabic text selection.
