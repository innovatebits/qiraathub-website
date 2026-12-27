# ADR-029: Offline sync scope freeze; reading history and learning plans stay online-only

- Status: Accepted (2026-12-27, Phase 3C of the architecture plan)
- Deciders: Product owner (architecture plan Phase 3C)

## Context

Personal-data sync (IndexedDB plus an outbox, signed-in owner only) is the most
complex client subsystem in the app: lineage (`baseOperationId`/`supersedes`),
note conflict keep-both, quarantine of permanently rejected operations, sync
notices, per-owner locking and backoff, paged pull and snapshot reconciliation
(ADR-019, ADR-020; `docs/OFFLINE_AND_SYNC.md`). That machinery exists for three
entity types — bookmarks, notes and reading progress — and its cost is justified
only while the surface stays that small. Meanwhile reading history
(`reading_days`) and learning-plan enrolments are online-only, which read as an
inconsistency rather than a decision.

## Decision

Freeze the sync contract as a stable surface:

- Exactly three synced entity types: **bookmark, note, progress**, carried by
  five operation types (`bookmark-upsert`, `bookmark-delete`, `note-upsert`,
  `note-delete`, `progress-upsert`) in the shared `PersonalSyncOperationSchema`.
  The inventory is declared in `apps/web/src/lib/offline/sync-contract.ts` and
  pinned by `sync-contract.test.ts` against the schema, so a new operation type
  fails CI until this ADR and the contract are updated deliberately.
- Conflict policy is part of the frozen surface: client-recorded timestamp
  decides, ties break by operation ID, server clamps far-future timestamps
  (ADR-019), lineage detects note conflicts and keeps both versions, rejected
  operations are quarantined rather than dropped (ADR-020).
- **Reading history and learning plans are online-only as product policy.**
  History is an append-only daily aggregate, batched and dropped on send
  failure; queueing it would buy exactness nobody can see at the cost of a
  fourth synced entity. Enrolment changes are plain server actions with no
  offline editing story. Neither blocks guest or signed-in reading, and both
  are removed with the account (`ON DELETE CASCADE`).
- No new synced entity type without a simplicity review that answers, in a
  superseding ADR: what user-visible loss does online-only cause, why can the
  existing three-entity machinery not carry it unchanged, what is the conflict
  and deletion story, and what tests prove account isolation for it.

## Consequences

- Sync work is maintenance of a known surface, not a growing platform; the
  guard test makes scope growth an explicit decision instead of a schema edit.
- `offline/repository.ts` is split by entity under `offline/repository/`
  (database infrastructure, bookmarks, notes, progress, outbox, owner-data)
  behind the same barrel exports, so each entity's storage rules are readable
  in isolation. Behaviour is unchanged.
- If a future feature genuinely needs offline history or plans, the simplicity
  review above is the entry point; until then the online-only behaviour is
  documented in `docs/OFFLINE_AND_SYNC.md` as policy, not a gap.
