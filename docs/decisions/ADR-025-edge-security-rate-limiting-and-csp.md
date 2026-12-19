# ADR-025: Edge security — layered rate limiting, CSP form-action

- Status: Accepted (2026-12-20, Phase 2B of the architecture plan; closes
  the repo side of #92 — Cloudflare dashboard rules remain owner-pending)
- Deciders: Product owner (architecture plan Phase 2)

## Context

No application or edge rate limiter existed in the repo; throttles were
downstream only (contact database caps, Supabase Auth limits surfaced but
not enforced). CSP had no `form-action`, and `script-src 'unsafe-inline'`
was documented in code but not in an ADR.

## Decision

1. **Layered rate limiting.** App-level fixed-window limits
   (`lib/rate-limit.ts`) brake password auth (10/5 min/IP), email-sending
   auth (5/15 min/IP), contact (5/hour/IP, in front of database caps),
   export (10/hour/user), deletion (3/hour/user), and client-error intake
   (20/5 min/IP). Counters are per-Worker-isolate and reset on cold start —
   an abuse brake, not the authoritative limit.
2. **Cloudflare edge rules are authoritative once configured.** Exact rule
   specifications are in docs/DEPLOYMENT.md (Phase 2 owner checklist);
   configuring them is a dashboard action the repo cannot perform, so they
   are owner-pending and must be verified live before #92 closes.
3. **`form-action 'self'` + Supabase origin.** Every form posts to a server
   action on this origin; the OAuth action's redirect to Supabase Auth is
   the one cross-origin hop a form submission triggers.
4. **`script-src 'unsafe-inline'` accepted with rationale.** Pages are
   statically rendered; per-request nonces would make every page dynamic
   and give up static/ISR caching, and the 2026-12-15 SRI experiment showed
   inline RSC payload hashes differ per page. Revisit if Next adds hash
   support for inline hydration data. Zod runs `jitless` so no
   `'unsafe-eval'` is needed in production.

## Consequences

- Auth/contact abuse costs more before reaching Supabase; legitimate users
  behind one NAT share an IP bucket, so limits are set generously.
- Local dev and CI e2e (no edge IP) skip IP limits by design.
