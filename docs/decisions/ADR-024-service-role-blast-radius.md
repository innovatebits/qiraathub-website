# ADR-024: Service-role key blast radius — one sanctioned operation

- Status: Accepted (2026-12-20, Phase 2A of the architecture plan)
- Deciders: Product owner (architecture plan Phase 2)

## Context

The Worker holds `SUPABASE_SERVICE_ROLE_KEY`, which bypasses RLS on every
table. Before Phase 2 its only caller was the contact action, but it handed
callers the raw client, `server-only` guards were convention only, and three
docs still claimed no service-role key was used in app code. A leaked Worker
secret would silently mean full database access; a new use could be added
without any decision record. The alternative — a dedicated RPC callable by
anon with caps — already exists in part (`submit_contact_report` has atomic
database caps), but migration `20261220000000` revokes anon execute so
submissions can only come from this server after Turnstile; re-opening anon
execute would undo that. A new migration is also blocked on the hosted
migration-history baseline (docs/DEPLOYMENT.md), so code-level narrowing is
the available move now.

## Decision

1. **One operation, not a client.** `lib/supabase/contact-service.ts`
   exposes only `submitContactReportViaServiceRole(...)`; the raw client in
   `lib/supabase/service.ts` is internal to that wrapper. Any new
   service-role use requires a new ADR and a new named wrapper.
2. **`server-only` guards** on `service.ts`, `contact-service.ts`,
   `supabase/server.ts`, and `quran-store.ts`, so a client-component import
   fails the build instead of bundling server code.
3. **Accepted blast radius, stated plainly:** if the Worker secret leaks,
   the holder has full RLS-bypassing database access until the key is
   rotated in the Supabase dashboard. Mitigations are secrecy (Worker
   secret only, never `NEXT_PUBLIC_`, never committed), the single-operation
   wrapper, Turnstile + database caps in front of the one operation, and
   rotation as the incident response (docs/INCIDENT_RUNBOOK.md).
4. **Ordering:** set the Worker secret before applying the revoke migration
   hosted; until then the contact action falls back to the public client so
   the form keeps working.

## Consequences

- Contact submission is unchanged for visitors.
- Future service-role needs (e.g. admin tooling) must not reuse the wrapper;
  they need their own decision, and preferably a capped RPC instead.
