# ADR-027: Incremental cache stays static read-only until a freshness trigger

- Status: Accepted (2026-12-20, Phase 2E of the architecture plan)
- Deciders: Product owner (architecture plan Phase 2)

## Context

OpenNext uses `staticAssetsIncrementalCache`: prerendered pages are served
from Workers static assets, read-only, with no revalidation between
deploys. Alternatives are R2- or KV-backed incremental cache (writable,
revalidatable) at extra cost and operational surface. Quran content changes
only by re-import + deploy; account/personal pages are `force-dynamic`;
nothing today needs time-based revalidation.

## Decision

Stay on the static read-only incremental cache. Routes that must change
between deploys use `force-dynamic`; content freshness is deploy-driven.

**Freshness trigger that forces revisiting:** the first feature that needs
a page to change between deploys without a redeploy — e.g. an announcement
banner edited in a CMS/admin UI, time-based `revalidate` on a public page,
or on-demand revalidation after a content import that cannot wait for a
deploy. At that point evaluate R2 incremental cache (preferred: no egress
fees, same account) and record the choice in a superseding ADR.

## Consequences

- No cache-invalidation bugs and no extra paid service until a real
  freshness requirement exists.
- Deploy is the content-publishing mechanism; the Phase 1 pipeline is
  therefore on the content critical path, which the approval gate already
  accounts for.
