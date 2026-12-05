# Product Scope

## Product identity

**QiraatHub is a Quran reading and learning platform, designed to help people progress from learning Arabic letters to reading the Quran with confidence and understanding.**

The primary product journey is learning-first, not a general Islamic utility bundle and not an AI recitation/memorization product. The experience should serve adults and children, beginners and existing readers, without assuming that every visitor already reads Arabic fluently.

### Product outcomes

1. Help a learner identify a suitable starting point without making an assessment mandatory.
2. Build foundational Arabic-script reading skills through a carefully sequenced, educator-reviewed pathway.
3. Help learners transfer those skills into reading the Quran.
4. Support reading fluency and confidence with clear presentation, appropriate audio and repeatable practice.
5. Make understanding accessible through clearly attributed translations and, when appropriately reviewed and licensed, vocabulary and tafsir resources.
6. Encourage sustainable personal learning without pressure, shame, manipulative streaks or unnecessary gamification.

### Product boundaries

- **Primary identity:** Quran reading and learning.
- **Qira'at:** exploratory future specialist module; not a launch pillar or dependency for the beginner pathway.
- **Recitation/audio:** supporting learning tools where resources are rights-cleared; do not imply specialist Qira'at instruction or automated Tajweed assessment.
- **Memorization:** may be explored as a later learning capability after the reading pathway and learner needs are validated. Do not make Hifz/SM-2 a launch commitment.
- **Not a general Islamic utility suite:** prayer times, Qibla, adhkar, hadith browser, social network, subscriptions, ads and broad LMS/classroom functionality remain out of scope unless separately approved.

## Product principles

- **Guest-first access:** complete Quran reading and core public learning content must remain available without sign-in. Accounts do not unlock the Quran.
- **Progressive learning:** beginners can start at the foundations, while existing readers can skip directly to the reader or choose another learning goal.
- **No forced funnel:** onboarding is optional, skippable and changeable. It must never block Quran reading.
- **Educator-reviewed instruction:** Arabic letters, joining forms, harakat, pronunciation examples, lesson sequence and Quranic examples require qualified Arabic/Quran educator review before publication.
- **Respectful learning:** use encouraging, calm and accessible interactions. Avoid shame, pressure, punitive streaks and unvalidated claims of mastery.
- **Content distinctions:** clearly distinguish canonical Arabic Quran text, Arabic learning examples, translations, transliteration, tafsir and explanatory glosses.
- **Canonical integrity:** never generate, paraphrase, silently normalize or automatically correct canonical Quran text.
- **Rights and provenance:** every text, translation, transliteration, tafsir, lesson asset, font and audio resource needs source, edition/version, rights status and attribution evidence before distribution.
- **Feature independence:** optional routes, sections and capabilities must be independently controllable using the existing central feature configuration. Hiding a feature must not leave broken navigation or expose disabled functionality.
- **Free-first delivery:** preserve the current low-cost architecture and avoid paid learning platforms, CMSs or feature-flag services without a demonstrated need.

## Learner entry paths

The first-run experience should offer a small, optional starting choice rather than a long questionnaire:

- I am new to Arabic and want to start with the letters.
- I know the letters but need help joining and reading.
- I can read Arabic and want to improve my Quran reading.
- I want to read the Quran with translation and understand what I read.
- I want to continue reading without a guided pathway.

The exact choices and language should be tested with learners and educators. A visitor can change their path later. The Quran reader remains directly accessible.

## Learning progression

The proposed beginner progression is a curriculum hypothesis to validate with qualified educators, not an approved syllabus:

1. Arabic letter recognition, names and sounds.
2. Letter shapes and joining forms in initial, medial, final and isolated positions.
3. Harakat: fathah, kasrah and dammah; include familiar South Asian terms zabar, zer and pesh where useful.
4. Sukoon, shaddah, tanween and other marks in an educator-approved sequence.
5. Sounding out combinations and reading short units.
6. Reading simple Arabic words and connected text.
7. Transitioning to appropriately selected Quranic examples.
8. Guided Quran reading practice, audio support and gradual fluency building.

Lesson objectives, examples, pronunciation and progression must be reviewed before content is authored or shipped. Transliteration may be an optional bridge but must not be presented as a replacement for learning Arabic script.

## Core public experience

The following must work for signed-out visitors:

- Read the complete Quran: 114 surahs and 30 juz.
- Navigate by surah, ayah and juz.
- Switch between supported reading layouts; do not claim page-accurate 604-page Mushaf rendering unless the edition, mapping, rendering and rights have been verified.
- Read available translations with clear edition, translator and rights attribution.
- Search surah names and ayah content where supported by indexed content.
- Listen to licensed recitations with appropriate playback controls and alignment where available.
- Adjust essential reader presentation such as Arabic font size, translation visibility and theme.
- Access published public learning lessons and practice content without mandatory sign-in once those resources are approved for publication.
- Use the reader on mobile and desktop, with progressive offline support only for resources whose rights permit caching.

## Account-backed personalization and authentication

Require sign-in only for features that are saved to a user's account or synchronized across devices. Authentication remains optional and must never gate the public Quran reader or approved guest learning.

If account authentication is enabled for a launch release, the selected methods are email/password, email OTP and magic link, as recorded in [ADR-014](decisions/ADR-014-account-enabled-launch-authentication-methods.md). Google, Microsoft and Facebook OAuth are not selected by default and require separate owner approval, provider configuration and release-readiness evidence. Each method is independently gated under #10/#93/#94.



- Bookmarks and saved ayahs.
- Personal notes.
- Reading and learning progress synchronized across devices.
- Synced preferences and profile settings.
- Optional personal learning plans or goals if separately approved.

Where appropriate, guest progress can be stored locally. A sign-in prompt must explain the benefit, preserve the current context and never interrupt public Quran reading. Personal data must be owner-scoped and protected by RLS.

## Qira'at direction

Qira'at is an **exploratory future specialist module**. During the current product phases:

- Do not add Qira'at studies as a dependency for the beginner Arabic-to-Quran pathway.
- Do not conflate Qira'at, riwayat, reciter selection, recitation playback, Tajweed teaching and memorization.
- Existing reciter/audio selection is a supporting reader capability, not a Qira'at curriculum.
- Any future Qira'at module requires a separate product discovery, qualified specialist review, precise terminology, source/edition/riwayah attribution, content rights review and its own phased scope.
- Keep future modularity possible, but do not build speculative infrastructure for it now.

## Delivery phases

### Phase 0 — Foundation and release integrity
Repository/architecture readiness, design system, CI, content contracts, source/provenance policy, rights register, Quran corpus validation, guest access and operational release checks.

### Phase 1 — Reliable public Quran reader
Verified Arabic content, surah/ayah navigation, supported reading layouts, responsive UI, accessible controls and guest-first operation.

### Phase 2 — Reader essentials and language setup
Rights-cleared translations, optional transliteration, locale-aware suggestions with manual override, search, recitation playback and reader preferences.

### Phase 3 — Learning product definition and beginner pathway
Learner research, personas, educator-reviewed curriculum, lesson objectives, terminology map, prototype validation and a carefully scoped first learning pathway. This phase begins with discovery and review, not unreviewed lesson production.

### Phase 4 — Guided practice and learning continuity
Practice interactions, repeat/listen support, optional local progress and clear feedback. Add account synchronization only where it materially benefits learners and after privacy/RLS review.

### Phase 5 — Deeper study and optional learning extensions
Word-level support, tafsir and deeper study where quality, rights and educational review permit. Evaluate memorization/revision only as a separate validated extension.

### Future exploration — Qira'at
Specialist discovery only after the core learning experience is established. No launch dependency or implied delivery date.

Phases may overlap when dependencies allow. Feature flags may hide any optional capability independently, but must not disable core Quran reading or canonical Arabic text.

## Explicitly deferred

Unless separately approved, do not add prayer times, Qibla, duas/adhkar, hadith browser, social/community features, subscriptions, ads, native mobile applications, general LMS/classroom functionality, automated Tajweed grading, AI recitation grading, advanced Hifz/SM-2, or a Qira'at curriculum to the initial scope.

## Acceptance principles

- A fresh visitor can open the site and read the Quran without signing in.
- A beginner can discover a suitable learning starting point without being forced into onboarding.
- An experienced reader can skip learning setup and reach the Quran reader directly.
- Public reading and published public learning content do not depend on a Supabase session.
- Every published learning sequence and instructional example has documented qualified review.
- Every distributed content resource has evidence-backed rights and attribution.
- Canonical Quran text remains unchanged by learning/search transformations.
- Personal data is never exposed across accounts.
- Mobile reading and learning remain usable with keyboard and screen-reader navigation.


## Roadmap and delivery governance

The complete phase-based product roadmap, capability inventory requirements, existing issue placement, release gates and future exploration boundaries are maintained in [docs/PRODUCT_ROADMAP.md](PRODUCT_ROADMAP.md) and master issue [#64](https://github.com/innovatebits/qiraathub-website/issues/64). Product scope defines what QiraatHub is; the roadmap defines when and under what gates capabilities are delivered.


## MVP release scope

The first release milestone is **MVP**. Its specific ticket set and exit criteria are maintained in [issue #93](https://github.com/innovatebits/qiraathub-website/issues/93), recorded in [docs/MVP_SCOPE.md](MVP_SCOPE.md) and summarized in [docs/PRODUCT_ROADMAP.md](PRODUCT_ROADMAP.md). MVP is a deliberately small first usable release: guest-first Quran reading plus a limited, educator-reviewed beginner Arabic learning pathway. It draws only the release-critical parts of the foundation, reader and beginner-learning phases. It is not the full completion of those phases.

## Explicit exclusion: developer tools

QiraatHub is not intended to be a developer-tools or developer-platform product. Do not build or plan public APIs, SDKs, API marketplaces, developer portals, developer consoles, API key management, developer sample applications or third-party developer onboarding. Internal use of third-party APIs may be considered as an implementation detail when it supports the learner-facing product and passes rights, privacy, reliability and cost review.
