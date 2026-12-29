# Product Scope

**Direction update (2026-12-13, recorded 2026-12-29):** QiraatHub is a
Quran.com-parity reader on QUL data. The learning-first scope (ADR-007) is
retired; the learning-first issues were closed as not planned. Existing
learning surfaces in code are supporting features, not a product pillar, and
an educator-reviewed beginner pathway is not a commitment unless the owner
reopens it with a new ADR. Guest-first reading, ADR-022 all-on enablement
(enabled is not Ready for release) and recorded, largely unreviewed content
rights are unchanged.

## Product identity

**QiraatHub is a guest-first Quran reader: read, search, listen to and understand the Quran in the browser, free and without an account.**

The primary product journey is reading-first, with translation, transliteration, word-by-word, tafsir and per-ayah audio alongside the Arabic text. It is not a general Islamic utility bundle and not an AI recitation/memorization product.

### Product outcomes

1. Let anyone open the site and read the complete Quran without signing in.
2. Make understanding accessible through clearly attributed translations, transliteration, word-by-word and tafsir resources.
3. Support listening with per-ayah audio and reader preferences that persist on the device.
4. Offer optional account-backed bookmarks, notes and reading progress without gating the reader.
5. Work offline as an installable PWA for resources whose rights permit caching.

### Product boundaries

- **Primary identity:** guest-first Quran reading.
- **Qira'at:** exploratory future specialist module; not a launch pillar.
- **Recitation/audio:** supporting learning tools where resources are rights-cleared; do not imply specialist Qira'at instruction or automated Tajweed assessment.
- **Memorization:** not a launch commitment; Hifz/SM-2 would need its own validated scope.
- **Not a general Islamic utility suite:** prayer times, Qibla, adhkar, hadith browser, social network, subscriptions, ads and broad LMS/classroom functionality remain out of scope unless separately approved.

## Product principles

- **Guest-first access:** complete Quran reading must remain available without sign-in. Accounts do not unlock the Quran.
- **No forced funnel:** onboarding is optional, skippable and changeable. It must never block Quran reading.
- **Content distinctions:** clearly distinguish canonical Arabic Quran text, Arabic learning examples, translations, transliteration, tafsir and explanatory glosses.
- **Canonical integrity:** never generate, paraphrase, silently normalize or automatically correct canonical Quran text.
- **Rights and provenance:** every text, translation, transliteration, tafsir, lesson asset, font and audio resource needs source, edition/version, rights status and attribution evidence before distribution.
- **Feature independence:** optional routes, sections and capabilities must be independently controllable using the existing central feature configuration. Hiding a feature must not leave broken navigation or expose disabled functionality.
- **Free-first delivery:** preserve the current low-cost architecture and avoid paid learning platforms, CMSs or feature-flag services without a demonstrated need.

## Reader entry paths

Visitors arrive to read: continue where they left off on the device, open a
surah or juz, search, or follow a shared ayah link. No assessment, onboarding
or account is required, and nothing blocks the reader.

## Core public experience

The following must work for signed-out visitors:

- Read the complete Quran: 114 surahs and 30 juz.
- Navigate by surah, ayah and juz.
- Switch between supported reading layouts; do not claim page-accurate 604-page Mushaf rendering unless the edition, mapping, rendering and rights have been verified.
- Read available translations with clear edition, translator and rights attribution.
- Search surah names and ayah content where supported by indexed content.
- Listen to licensed recitations with appropriate playback controls and alignment where available.
- Adjust essential reader presentation such as Arabic font size, translation visibility and theme.
- Use the reader on mobile and desktop, with progressive offline support only for resources whose rights permit caching.

## Account-backed personalization and authentication

Require sign-in only for features that are saved to a user's account or synchronized across devices. Authentication remains optional and must never gate the public Quran reader.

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

### Phase 3 — Language, understanding and study depth
Translation catalogue and rights governance (#81), interface localization (#84), word-level support and tafsir where quality and rights permit.

### Phase 4 — Personal continuity
Bookmarks, notes, reading progress and preferences, local-first with optional account synchronization after privacy/RLS review. The synced-entity scope is frozen by ADR-029.

### Phase 5 — Operations and sustainability
Monitoring, backup/restore, support operations and sustainability decisions (#71), each gated on its own evidence.

### Future exploration — Qira'at
Specialist discovery only. No launch dependency or implied delivery date.

Phases may overlap when dependencies allow. Feature flags may hide any optional capability independently, but must not disable core Quran reading or canonical Arabic text.

## Explicitly deferred

Unless separately approved, do not add prayer times, Qibla, duas/adhkar, hadith browser, social/community features, subscriptions, ads, native mobile applications, general LMS/classroom functionality, automated Tajweed grading, AI recitation grading, advanced Hifz/SM-2, or a Qira'at curriculum to the initial scope.

## Acceptance principles

- A fresh visitor can open the site and read the Quran without signing in.
- A visitor can reach the Quran reader directly, with no onboarding in the way.
- Public reading does not depend on a Supabase session.
- Every distributed content resource has evidence-backed rights and attribution.
- Canonical Quran text remains unchanged by learning/search transformations.
- Personal data is never exposed across accounts.
- Mobile reading remains usable with keyboard and screen-reader navigation.


## Roadmap and delivery governance

The complete phase-based product roadmap, capability inventory requirements, existing issue placement, release gates and future exploration boundaries are maintained in [docs/PRODUCT_ROADMAP.md](PRODUCT_ROADMAP.md) and master issue [#64](https://github.com/innovatebits/qiraathub-website/issues/64). Product scope defines what QiraatHub is; the roadmap defines when and under what gates capabilities are delivered.


## MVP release scope

The first release milestone is **MVP**. Its specific ticket set and exit criteria are maintained in [issue #93](https://github.com/innovatebits/qiraathub-website/issues/93), recorded in [docs/MVP_SCOPE.md](MVP_SCOPE.md) and summarized in [docs/PRODUCT_ROADMAP.md](PRODUCT_ROADMAP.md). MVP is the guest-first reader plus the release-critical trust and operations foundations. The site is already live in production, so MVP exit is a release-readiness decision (see #93), with v1.0.0 reserved for it.

## Explicit exclusion: developer tools

QiraatHub is not intended to be a developer-tools or developer-platform product. Do not build or plan public APIs, SDKs, API marketplaces, developer portals, developer consoles, API key management, developer sample applications or third-party developer onboarding. Internal use of third-party APIs may be considered as an implementation detail when it supports the learner-facing product and passes rights, privacy, reliability and cost review.
