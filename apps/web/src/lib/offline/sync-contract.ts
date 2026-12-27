/**
 * The frozen offline-sync contract (ADR-029, Phase 3C).
 *
 * Exactly three personal entity types sync through the IndexedDB outbox: bookmarks,
 * notes and reading progress. No new synced entity type may be added without the
 * simplicity review ADR-029 requires; `sync-contract.test.ts` pins this inventory
 * against the shared operation schema, so adding an operation type fails the guard
 * until the contract and the ADR are updated deliberately.
 *
 * Reading history (`reading_days`) and learning-plan enrolments are intentionally
 * online-only product policy, not an oversight: history is an append-only daily
 * aggregate that is dropped rather than queued when a send fails, and enrolment
 * changes are plain server actions. Neither blocks guest or signed-in reading.
 */
export const SYNCED_ENTITY_TYPES = ["bookmark", "note", "progress"] as const;

export type SyncedEntityType = (typeof SYNCED_ENTITY_TYPES)[number];

/** Every operation type the outbox may carry, grouped by synced entity. */
export const SYNCED_OPERATION_TYPES = [
  "bookmark-upsert",
  "bookmark-delete",
  "note-upsert",
  "note-delete",
  "progress-upsert",
] as const;

/** Personal data that deliberately never enters the outbox (ADR-029). */
export const ONLINE_ONLY_PERSONAL_DATA = ["reading-history", "learning-plans"] as const;

/** IndexedDB stores backing the contract: one per entity, plus outbox machinery. */
export const OFFLINE_STORE_NAMES = [
  "bookmarks",
  "notes",
  "progress",
  "outbox",
  "quarantine",
  "notices",
] as const;
