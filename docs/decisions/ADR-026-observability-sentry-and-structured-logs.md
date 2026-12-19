# ADR-026: Observability — structured logs, env-gated Sentry, health probe

- Status: Accepted (2026-12-20, Phase 2C of the architecture plan; plan
  decision D3 default adopted: Sentry free tier. Live tracking only after
  the owner creates the Sentry project and sets `SENTRY_DSN`)
- Deciders: Product owner (architecture plan Phase 2)

## Context

Production had one semi-structured log call, error boundaries that reported
nothing, no error tracking, no health endpoint, and release gate G13
(monitoring/uptime) "Not started". Analytics is cookieless Cloudflare Web
Analytics and stays that way; GA4 (#106) needs separate approval.

## Decision

1. **Structured JSON logs** (`lib/observability.ts`): single-line
   `{level,event,version,time,...}` with request IDs minted in the proxy
   (`x-request-id`) and echoed on responses. Never log emails, tokens, or
   message bodies — codes, statuses, routes, counts only. Workers Logs
   enabled at full sampling in `wrangler.jsonc`.
2. **Env-gated Sentry, no SDK.** A minimal envelope client posts server
   errors (`instrumentation.ts` `onRequestError`) and error-boundary reports
   (via rate-limited `/api/client-error`) to Sentry only when the
   server-only `SENTRY_DSN` secret is set; unset means logs only and no
   event leaves the Worker. Release tag = app version. This avoids the
   Sentry Next SDK build plugin under OpenNext; revisit if stack-trace
   symbolication/source maps become necessary.
3. **Health probe** `GET /api/health` returns status + version, deliberately
   dependency-free so a Supabase outage does not make the reader look down.
4. **Alert route:** Sentry issue alerts to the owner once the project
   exists; uptime check against `/api/health` + a reader route. Both are
   owner account setup (docs/DEPLOYMENT.md checklist), not repo state.

## Consequences

- An induced error is visible in Workers Logs today and in Sentry after the
  owner step; the Phase 2 exit check "seen in tracking and alerted" stays
  owner-pending until then and is not claimed done.
