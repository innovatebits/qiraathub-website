# Optional feature flags and availability

This inventory documents the code-level controls in `featureConfig` in `apps/web/src/lib/features.ts`. Every optional capability is **off by default**. A flag is only a request to expose a feature; it is not proof of readiness or authorization. Source provenance and website attribution are recorded separately and licence/re-distribution review is not an automatic feature-enablement gate under the current product policy. Production enablement still requires a **Ready for release** record in [FEATURE_READINESS.md](FEATURE_READINESS.md) under #94 and inclusion in the authorizing release milestone.

**Current state (2026-12-06):** no optional capability is Ready for release, so any capability enabled in code is an owner decision, not a readiness verdict. By explicit owner decision on 2026-12-13 these are `true`: `pageAbout`, `pageHelp`, `pageContact`, `readerV2`, `readerPreferences`, `search`, `audio`, `translations`, `transliteration`, `wordByWord`, `mushafLayout` and `surahHeaders`; every other optional value stays `false`. The contact form still fails closed without the Turnstile keys. The defaults below are the safe state. Flags are set in code, so the values at a given commit are the values that deploy.

## Content and reader

| Flag (`featureConfig` key)                  | Capability                                                | Additional availability checks                                                                                                                                                                                                                         |
| ------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `translations`    | Saheeh International translation in the reader and search | Uses the recorded Saheeh International/QUL source and edition; Arabic reading remains available independently.                                                                                                    |
| `mushafLayout`   | Mushaf-style reader layout                                | Surah-header artwork is separately gated; enabling layout alone does not expose header files.                                                                                                                                                          |
| `surahHeaders`   | QUL Surah-header artwork                                  | Requires the layout flag and must show the recorded artwork creator/source credit. Cloudflare routes these paths Worker-first.                                                            |
| `transliteration` | English transliteration in the reader and search          | Uses the recorded transliteration edition/source; source credit is preserved.                                                                                                                                              |
| `tafsir`          | Tafsir study material                                     | Uses the recorded tafsir source; the study API independently checks the flag and returns no-cache responses.                                                                                |
| `wordByWord`    | Word-by-word study material                               | Uses the recorded word-by-word source; the study API independently checks the flag and returns no-cache responses.                                                                                |
| `search`          | Quran search page and controls                            | Arabic is the core indexed field; companion text is searchable when its own flag is enabled.                                                                                                                                          |
| `audio`           | Ayah recitation player                                    | Uses the recorded AlQuran Cloud provider and reciter names; source details are credited beside the player.                                                                                                    |
| `offline`         | Public reader service-worker caching                      | Uses the normal feature flag and preserves the public source inventory; cache lifecycle still follows the PWA rules. |

## Interface

| Flag (`featureConfig` key)                  | Capability                                                | Additional availability checks                                                                                                                                                                                                                         |
| ------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `readerV2`       | Redesigned shell and reader (quran.com-style layout, tokens, compact header, navigation drawer) | Visual only; sets `data-ui="quran"` on `<html>`. Does not enable any content capability. Glyph fonts/data are rights-unconfirmed and are not part of this flag until recorded. |

## Personal data and authentication

| Flag (`featureConfig` key)                      | Capability                              | Additional availability checks                                                                                                                                    |
| ----------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bookmarks`           | Save and manage bookmarks               | Supabase authentication and row-level authorization remain enforced.                                                                                              |
| `notes`               | Save and manage personal notes          | Supabase authentication and row-level authorization remain enforced.                                                                                              |
| `readingProgress`    | Save reading position/progress          | Supabase authentication and row-level authorization remain enforced.                                                                                              |
| `readerPreferences`  | Reader layout and display preferences   | Device-local reading remains separate from optional account synchronization.                                                                                      |
| `accountProfile`     | Optional profile-preference form        | Requires at least one explicitly enabled sign-in method. Signed-in users retain their account-data export and deletion controls regardless of this optional flag. |
| `authEmailPassword` | Email/password sign-in and registration | Requires approved Supabase provider configuration, email delivery, templates and redirect configuration.                                                          |
| `authPasswordReset` | Password recovery and password update   | Also requires `authEmailPassword` and verified recovery delivery/configuration.                                                             |
| `authEmailOtp`      | Email one-time-code sign-in             | Requires approved Supabase email provider and delivery configuration.                                                                                             |
| `authMagicLink`     | Email magic-link sign-in                | Requires approved Supabase email provider, templates and redirect configuration.                                                                                  |
| `authGoogle`         | Google OAuth                            | Off unless separately approved and provider/redirect configuration is verified.                                                                                   |
| `authMicrosoft`      | Microsoft OAuth                         | Off unless separately approved and provider/redirect configuration is verified.                                                                                   |
| `authFacebook`       | Facebook OAuth                          | Off unless separately approved and provider/redirect configuration is verified.                                                                                   |

The requested account-enabled launch methods are email/password, email OTP and magic link, each independently gated and still off until its readiness evidence is complete. Social OAuth is not part of that selection; it must stay off unless separately approved. None of these methods gates guest Quran reading.

## Public pages and site services

| Flag (`featureConfig` key)                      | Capability                          | Additional availability checks                                                                                   |
| ----------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `pageAbout`          | About page                          | Build-time page flag; off until page content is approved.                                                        |
| `pageFaq`            | FAQ page                            | Build-time page flag; feature-dependent answers are filtered by effective availability.                          |
| `pageHelp`           | Help page                           | Build-time page flag; topics are filtered by effective feature availability; off until the page is enabled.      |
| `pageContact`        | Contact/report form                 | Also requires the public Turnstile site key and a server-only `TURNSTILE_SECRET_KEY`; verification fails closed. |
| `pageSponsor`        | Sponsor page                        | Build-time page flag; off until page content and claims are approved.                                            |
| `pageCareers`        | Careers page                        | Build-time page flag; off until page content and claims are approved.                                            |
| `pageInternships`    | Internships page                    | Build-time page flag; off until page content and claims are approved.                                            |
| `pageChangelog`      | Changelog page                      | Build-time page flag; off until the page is enabled.                                                             |
| `announcementBanner` | Site-wide announcement banner       | Also requires a current announcement in `apps/web/src/lib/announcement-config.ts`.                               |
| `homeLearningPaths` | Homepage learning section and action | Also requires an approved learning destination in `apps/web/src/lib/home-content.ts`; hidden while no reviewed journey exists (#61, #82, #85, #94). |
| `homeResourceDiscovery` | Homepage translation/transliteration discovery | Also requires effective `translations` or `transliteration` availability and recorded source credit. |
| `homePersonalization` | Homepage account prompt            | Also requires an enabled sign-in method, `accountProfile`, and at least one enabled account feature; guest reading is never gated. |
| `homeTrustContent`  | Homepage approach/trust section     | Copy must remain factual about what is currently available.                                                     |
| `analytics`           | Cookieless Cloudflare Web Analytics | Also requires a valid public `NEXT_PUBLIC_CF_ANALYTICS_TOKEN`; privacy opt-outs remain honored.                  |

Legal pages, the Arabic Quran reader, Arabic text, and surah/juz navigation are protected capabilities and are not feature flags. Disabling every optional flag must not remove guest access to the core reader.

## Build and deployment behavior

- Flags are plain booleans in the `featureConfig` table in `apps/web/src/lib/features.ts`. **They are not environment variables.** To enable a capability, set its entry to `true` once it is fully functional and approved (see [FEATURE_READINESS.md](FEATURE_READINESS.md)); keep it `false` otherwise. The change goes through normal code review and ships with the next build and deploy. To roll back, set it to `false` or redeploy the previous commit.
- Flags are compiled into the build, so there is no live toggle and Cloudflare runtime variables have no effect on them.
- Environment variables remain for secrets and per-environment configuration only: the Supabase URL and publishable key, `NEXT_PUBLIC_APP_URL`, the Turnstile keys, `CONTACT_HASH_SALT` and the analytics token. `.env.example` documents them. `NEXT_PUBLIC_*` values must be present in the environment that runs `bun run cf:build`. Never put secrets in `NEXT_PUBLIC_*`; Turnstile secrets remain server-only and the Cloudflare analytics token is a public identifier, not a secret.
- Test-only hook: `NEXT_PUBLIC_TEST_FEATURES` (comma-separated flag names; `audio` turns one on, `-audio` turns it off) lets vitest and the Playwright configs flip flags without editing code. `next.config.ts` forwards it only into Playwright builds (when `PLAYWRIGHT_NEXT_DIST_DIR` is set), so deployments ignore it. Do not use it to manage real deployments.
- Flags control product availability, not user authorization. Supabase RLS, authenticated server actions and API checks remain in force. Source provenance and attribution remain recorded independently of flag and authorization behavior.

Next.js Proxy runs before its public/static filesystem routes, but Cloudflare Workers serves matching static assets before the Worker by default. `apps/web/wrangler.jsonc` sets `assets.run_worker_first` only for Surah headers and `/_next/image`, so those requests pass through the Proxy when the relevant layout/header flags are enabled without routing unrelated assets through the Worker. OpenNext requires both `html_handling` and `not_found_handling` to be `none` when these paths are Worker-first; `bun run cf:build` verifies the configuration. See the [Next.js Proxy documentation](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) and [Cloudflare's `run_worker_first` documentation](https://developers.cloudflare.com/workers/static-assets/binding/#run_worker_first), checked 2026-12-05.

The source of truth is the feature registry plus the resource rights metadata in `packages/quran-data`. Review this inventory alongside the [capability matrix](CAPABILITY_MATRIX.md), [feature readiness record](FEATURE_READINESS.md), [#73 capability audit](https://github.com/innovatebits/qiraathub-website/issues/73), [#94 feature readiness](https://github.com/innovatebits/qiraathub-website/issues/94), and the [content rights review](CONTENT_RIGHTS_REVIEW.md) before changing any deployment value.
