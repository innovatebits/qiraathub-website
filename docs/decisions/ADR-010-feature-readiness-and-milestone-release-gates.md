# ADR-010: Evidence-based feature readiness and milestone-controlled enablement

- Status: Accepted
- Date: 2026-12-05
- Related issue: #94
- Related release scope: #93

## Context

A roadmap can contain many capabilities at different levels of maturity. Code may exist while important sub-flows, tests, rights reviews, educator approvals, accessibility checks, security controls or dependencies remain incomplete. If feature flags and release milestones are not connected to that evidence, partially implemented features can appear in production or features intended for later phases can leak into an earlier release.

Closing an implementation issue is not equivalent to accepting a feature for production.

## Decision

1. Every user-facing capability must have a visible lifecycle status: Not started, In progress, Implemented but not verified, Ready for release, Released, Disabled/rolled back or Deprecated.
2. Only capabilities in **Ready for release** or **Released** may be enabled in production.
3. A feature reaches Ready for release only when its scope, acceptance criteria, tests, specialist approvals (where relevant), operational behavior and evidence are complete.
4. Every production feature must be assigned to the GitHub release milestone that authorizes it, or documented as a compatible dependency already released. Phase-epic membership alone does not authorize release.
5. Incomplete, experimental, unreviewed or unsupported features default to off. Feature flags must cover UI, route and server/data boundaries as applicable; flags are not authorization.
6. Feature enablement requires dependencies to be released or included and verified in the same milestone.
7. The release record must list enabled features, disabled/deferred capabilities, known limitations, go/no-go approval and rollback steps.
8. Core Quran reading remains a protected guest-accessible capability and must never be hidden behind sign-in or an optional flag. Optional features must be independently disableable without breaking the reader.
9. Rights, Quran corpus integrity, educator approval, privacy, child safeguarding, security and accessibility are hard gates where relevant to a feature.
10. If a gate fails after release, disable the affected optional feature or roll back and record the incident.

## Consequences

- Issue #94 defines the operational feature-readiness and release gates.
- Issue #93 remains the authority for MVP scope; only the MVP subset that passes #94 may be enabled in the MVP release.
- Issue #73 must maintain evidence-backed capability status, feature flag, milestone, phase parent, dependencies and verification evidence.
- Issue #74 must include feature enablement review, go/no-go decision and rollback verification.
- The roadmap must distinguish planned, implemented, verified, enabled and released states.
- A milestone is a release boundary, not merely a due-date grouping. Features not assigned to the current release milestone remain disabled unless they are already released dependencies.

## Alternatives considered

- Enable features when implementation issues close: rejected because closure does not prove end-to-end readiness.
- Rely on UI-only feature hiding: rejected because routes and server/data paths may remain accessible.
- Treat phase epics as release milestones: rejected; phases are workstreams and MVP is the first release milestone.

## Related

- ADR-005 — Build-time central configuration and feature flags.
- ADR-008 — Phase-based roadmap and issue governance.
- ADR-009 — MVP-first release milestone and no developer-tools product scope.
- Issues #20, #73, #74, #93 and #94.
- [Feature readiness and enablement record](../FEATURE_READINESS.md).
- docs/PRODUCT_ROADMAP.md
