---
name: Qiraat Hub
description: A guest-first Quran reading and learning workbook.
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
  glass: "rgb(251 248 239 / 92%)"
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
  nav: "8px"
  control: "9px"
  action: "10px"
  content: "12px"
  panel: "14px"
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
    rounded: "{rounded.action}"
    padding: "11px 18px"
    height: "46px"
  button-primary-on-green:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.brand}"
    rounded: "{rounded.action}"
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
    textColor: "{colors.ink}"
    rounded: "0px"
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

**Creative North Star: "The Grounded Quran Workbook"**

Qiraat Hub presents Quran reading as an immediately usable, adult-facing workbook: warm ivory grounds, deep-green working columns, fine paper rules, and restrained muted-gold marks organize the page without turning scripture into decoration. The homepage is guest-first. The promise, public reading action, and real Surah index establish the task before account or learning features.

The Latin interface uses Barlow Semi Condensed with an attentive, printed-study rhythm. Arabic reading remains a separate high-legibility typographic system. The overall form is structured and open: ruled rows, restrained containers, and one strong green field on the first viewport. The user sees the same working vocabulary in navigation, indexes, recitation, source notes, and the reader.

**Key Characteristics:**
- Warm ivory and paper surfaces with deep-green ink and muted-gold functional accents.
- Guest-first reading action, followed by a real first-three-Surah index and Juz entry.
- Ruled, low-chrome workbook structure; restrained radius and minimal elevation.
- Independent Arabic typography preserved across the Quran reader.

## Colors

The palette is warm and study-oriented, led by deep green against ivory paper with gold reserved for limited emphasis.

### Primary
- **Deep Forest** (`brand`): homepage reading panel, headings, active links, and primary interface marks.

### Secondary
- **Muted Gold** (`accent`): Surah numbers and limited attention states. It is not used as a Quran text substitute.
- **Workbook Gold** (`gold`): optional learning actions and high-priority focus accents.
- **Gold Highlight** (`gold-hover`): hover and focus compensation for the muted-gold learning language.

### Tertiary
- **Deletion Red** (`danger`): destructive account actions only.

### Neutral
- **Warm Page** (`page`): broad canvas.
- **Workbook Paper** (`paper`): the hero index and contained surfaces.
- **Warm Surface** (`surface`): fields and controls.
- **Forest Ink** (`ink`): primary prose and labels.
- **Moss Muted** (`muted`): secondary metadata and supporting copy.
- **Paper Rule** (`line`) and **Strong Paper Rule** (`line-strong`): dividers and borders.
- **Sage Tint** (`tint`) and **Soft Selection** (`selection`): grouped context and selected-state surfaces.
- **Header Glass** (`glass`): translucent sticky navigation only.

**The Guest-First Color Rule.** Deep green is the strong working field and primary navigation color; gold and muted-gold accents assist, never replace, the reading action or scripture.

## Typography

**Display Font:** Barlow Semi Condensed (self-hosted, with Arial/Helvetica fallback)

**Body Font:** Barlow Semi Condensed (with Arial/Helvetica fallback)

**Arabic Font:** Noto Naskh Arabic, Amiri, then a system serif fallback

**Character:** Condensed Latin labels keep the workbook compact and legible. The hierarchy is direct rather than decorative: large promises, medium route heads, compact list names, and measured explanatory copy.

### Hierarchy
- **Display** (600, responsive 2.75–4.5rem, 1.04 line-height): homepage promise and major route statements.
- **Headline** (600, responsive 1.6–2.35rem, 1.15 line-height): section headings.
- **Title** (650, 1.25rem, 1.2 line-height): panel and card headings.
- **Body** (400, 1rem, 1.7 base line-height): interface copy and supporting prose; the hero lead uses 1.0625–1.2rem.
- **Label** (600–650, 0.8125–0.9375rem): navigation, actions, counts, and source metadata.
- **Arabic reading text** (Noto Naskh Arabic / Amiri, 1.875rem comfortable or larger, 2.15 line-height): verified Quran text with independent settings.

**The Two-Script Rule.** Interface typography never sets the Arabic Quran face, size, or language direction.

## Layout

The app uses a centered 80rem workspace with 32px horizontal padding on desktop and 20px on narrow screens. The homepage hero is a ruled two-column composition: the deep-green promise column is 1.15fr and the paper Surah index is 0.85fr. At 900px and below the two columns stack, with the index below the promise and its top rule becoming the divider.

The homepage begins with 20–36px of breathing room above the hero, then moves into the Explore section and optional low-chrome resource areas. Surah and Juz indexes use 1 column on narrow screens, 2 columns from 768px, and 3 columns from 1100px. The mobile layout uses 20px shell padding, 22–26px hero-copy padding, and one-column fact rules.

**The First-View Rule.** The first viewport presents the guest reading promise and real first-three-Surah metadata without requiring account, learning, or browser state.

## Elevation & Depth

The system is flat and ruled by default. A subtle green-tinted hero shadow gives the workbook panel its only broad resting elevation. Actions may lift by 1–2px on hover; fields and scripture surfaces remain on tonal planes without decorative shadow.

### Shadow Vocabulary
- **Workbook lift** (`0 14px 32px rgb(18 61 50 / 10%)`): the home hero's resting panel depth only.
- **Primary rest** (`0 5px 12px rgb(18 61 50 / 14%)`): standard primary action affordance.
- **Primary hover** (`0 7px 14px rgb(18 61 50 / 18%)`): modest action hover lift.
- **Audio press** (`inset 0 1px 3px rgb(28 54 68 / 14%)`): pressed native-style audio controls only.

**The Depth Is Functional Rule.** Elevation communicates an action or contained control; it is not used to make paper areas look theatrical.

## Shapes

The workbook form favors square or nearly square panels, paper rules, and compact rounded controls. The main hero and Juz cards use fine borders; the Surah index uses full-width horizontal rules rather than repeated cards. Controls use 8–10px radii, content surfaces use 12px, and audio panels use 14px.

Learning callouts use square corners at present. Preserve the ruled, low-chrome silhouette instead of replacing it with pill or card-heavy patterns.

## Components

### Buttons
- **Primary:** deep green face on light surfaces, white text, 46px minimum height, 10px radius, 11px by 18px padding.
- **Primary on green:** warm-paper face within the deep-green hero, deep-green text, matching 46px height and soft lift.
- **Secondary:** warm surface, deep-green text, strong-paper border, 9px radius, 42px minimum height.
- **Learning:** workbook gold face with forest-ink text, 44px minimum height, square corners.
- **Hover / Focus:** 140ms ease-out state change, small lift where used, and a 3px gold focus outline with 3px offset.
- **Danger:** oxide red, 46px minimum height, and destructive-account use only.

### Cards / Containers
- **Hero and Juz:** fine strong-rule border, paper or sage-tint background, and direct 22–60px internal padding.
- **Surah index:** ruled rows in the paper column, 58px minimum row height, no row cards.
- **Reader surfaces:** paper or warm white, fine rules, selected ayah tint or accent border. Mushaf mode removes card rounding and uses open ruled lines.
- **Audio:** paper panel, 14px radius, progress treatment, native controls, and source-status copy.

### Inputs / Fields
- **Style:** warm surface or white field, strong-paper border, 9px corners, 42–46px control height.
- **Focus:** 3px muted-gold outline with offset; preserve native semantics and browser zoom.
- **Reader preferences:** selected reading mode changes border and tint, and remains visible through a native control or text state.

### Navigation
- **Desktop:** sticky translucent ivory header with deep-green brand mark and inline destinations.
- **Mobile:** the header remains visible; at 640px and below the shell reflows and the homepage facts become a one-column ruled list.
- **States:** muted navigation by default, sage tint and deep green on active or hover, and 3px gold focus outline.

### Surah Index Row
- **Style:** three-column row for number, transliteration, and ayah count, separated by full-width paper rules.
- **Home state:** exactly the first three Surah records supplied by the Quran-data package on the homepage.
- **Hover:** deep-green name with underline and gold-dominant number remains unchanged.

## Do's and Don'ts

### Do:
- **Do** keep public reading, search, Surah browsing, Juz browsing, and listening available without an account.
- **Do** give the deep-green guest-reading action the strongest immediate position on the homepage.
- **Do** use data-backed Surah names, counts, and routes; keep Arabic scripture independent and source-reviewed.
- **Do** keep the Arabic Naskh/Amiri fallback and comfortable or large reader size independent from Latin interface type.
- **Do** use ruled rows and low-chrome panels to organize indexes and explanations.

### Don't:
- **Don't** fabricate Surah text, Arabic decoration, listening progress, reading history, learning availability, or resource rights.
- **Don't** place account-bound actions above guest reading or imply a learning journey is available when no approved destination exists.
- **Don't** replace the deep-green and warm-ivory palette with the former cool blue-paper system.
- **Don't** introduce hard offset shadows, glass page decoration, or decorative scripture-generated imagery.
- **Don't** change Quran reader behavior or make the reader appearance control Arabic text selection.
