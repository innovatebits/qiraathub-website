# ADR-005: Build-time central configuration; runtime flag source deferred

- Status: Proposed in the original decision register; implementation pattern is present on main, but formal acceptance/review is still required
- Related: #20, #29, #94, #95, #112

## Context

Feature flags and identity values were previously at risk of being scattered across environment reads and components. Launch constraints favor a low-cost, version-controlled configuration model and public Quran reading must not depend on Supabase or a runtime flag service.

## Proposal

Keep product identity, navigation and optional feature flags in typed, version-controlled modules such as apps/web/src/lib/site-config.ts and apps/web/src/lib/features.ts, with flags set as booleans in code (`featureConfig`), not environment variables (amended 2026-12-13; secrets and per-environment values remain environment variables).

Core Quran reading, canonical Arabic text, Surah/Juz navigation and required legal pages are protected capabilities, not optional flags. New optional pages/capabilities should default off until their requirements, content rights, tests and release approvals are complete. (Amended by ADR-022: current optional capabilities are enabled by owner decision, and a new flag's starting value is an explicit recorded decision; this proposal's mechanism is unchanged.)

Changing a build-time flag requires a rebuild and redeploy. Flags control product availability, not authorization; server authorization and Supabase RLS remain mandatory.

## Alternatives considered

1. Runtime Supabase table: adds a Supabase dependency to public reading and requires an authenticated administration model.
2. Cloudflare KV override: avoids rebuilds but requires an authorized write path, audit history and safe fallback behavior.
3. Paid feature-flag SaaS: conflicts with the free-first launch constraint.
4. Typed build-time configuration: simple, auditable and compatible with guest-first delivery.

## Rationale

Build-time configuration is the simplest initial pattern that preserves public reader independence and avoids a new service/attack surface.

## Consequences and risks

- No instant runtime kill switch; mitigation is redeploy/rollback.
- Static env variables must be referenced directly so Next.js can inline them.
- Every flag needs a documented default, owner, capability, server-side enforcement and enabled/disabled tests.
- Resource rights/review eligibility must be recorded independently of a broad feature flag. (ADR-022: recorded and credited, not enforced as a runtime gate.)
- A true flag does not prove provider configuration or release readiness.
- Revisit a runtime override only if redeploy latency becomes a demonstrated operational problem.

## Current implementation observation

The current implementation uses typed build-time flags; under ADR-022 (2026-12-19, formalizing the 2026-12-14 owner decision) every optional capability is enabled except social OAuth. Rights status is recorded as provenance with visible credit and is not a runtime gate; unknown status is stated honestly and no clearance is claimed. Account-data export and deletion remain available to signed-in users as privacy safeguards. #112 records the implementation audit. This observation does not change this ADR's Proposed status.
