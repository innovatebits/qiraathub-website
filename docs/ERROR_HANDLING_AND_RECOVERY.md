# Error Handling & Recovery

- **Related issue:** #109
- **Dependencies:** #20 / #95 (central identity), #36 (observability), #93 / #94 (MVP & feature readiness)

## 1. Error Taxonomy & Sanitization

Defined in [apps/web/src/lib/platform/error-recovery.ts](../apps/web/src/lib/platform/error-recovery.ts):

- `not_found`: Missing route or invalid Surah identifier (`not-found.tsx` / `surah/[surahId]/not-found.tsx`, HTTP 404).
- `network_offline`: Detected when `navigator.onLine === false`; explains connectivity is unavailable while noting guest reading and any cached pages remain accessible.
- `quran_resource_unavailable`: Surah/reader segment boundary; never fabricates or substitutes unverified Quran text.
- `access_denied`: Account/bookmarks segment boundary; reminds visitors that guest Quran reading does not require signing in.
- `server_error` / `unexpected`: Generic, reassuring fallback without exposing raw `error.message`, stack traces, SQL errors, provider names, or secrets.

Only validated, opaque Next.js `digest` tokens matching `/^[A-Za-z0-9_-]{4,64}$/` are shown as a support reference.

## 2. Retry-Loop Protection

[ErrorRecovery.tsx](../apps/web/src/components/site/ErrorRecovery.tsx) and [global-error.tsx](../apps/web/src/app/global-error.tsx) cap interactive `reset()` retries at `MAX_RETRY_ATTEMPTS = 3` (`canAttemptRetry`). Once reached, the retry button is hidden and the visitor is directed to `/quran` or `/`.

## 3. App Router Boundary Coverage

| Route / Segment | Boundary | Purpose |
|---|---|---|
| Root layout / app | `apps/web/src/app/global-error.tsx` | Self-contained `<html>`/`<body>` fallback independent of `RootLayout`, Supabase, and analytics. |
| Root segment | `apps/web/src/app/error.tsx`, `not-found.tsx` | Branded segment recovery and 404 with `/quran`, `/juz`, and `/` links. |
| Surah reader | `apps/web/src/app/surah/[surahId]/error.tsx`, `not-found.tsx` | Contextual Surah 404 (1–114) and reader isolation. |
| Search | `apps/web/src/app/search/error.tsx`, `loading.tsx` | Isolates search failures and provides accessible `aria-live="polite"` loading status. |
| Account & Bookmarks | `apps/web/src/app/account/error.tsx`, `bookmarks/error.tsx` | Isolates authenticated feature failures without blocking guest reading. |
