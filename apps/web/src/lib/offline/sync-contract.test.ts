import { PersonalSyncOperationSchema } from "@qiraathub/shared";
import { describe, expect, it } from "vitest";

import {
  OFFLINE_STORE_NAMES,
  ONLINE_ONLY_PERSONAL_DATA,
  SYNCED_ENTITY_TYPES,
  SYNCED_OPERATION_TYPES,
} from "./sync-contract";

/**
 * ADR-029 guard: the synced entity inventory is frozen. Adding a synced entity type
 * (a new operation in the shared schema) must fail here until the simplicity review
 * in ADR-029 has happened and sync-contract.ts is updated deliberately.
 */
describe("offline sync contract (ADR-029)", () => {
  it("pins the operation types in the shared schema to the frozen inventory", () => {
    const schemaOperationTypes = PersonalSyncOperationSchema.options.map(
      (option) => option.shape.type.value,
    );
    expect([...schemaOperationTypes].sort()).toEqual([...SYNCED_OPERATION_TYPES].sort());
  });

  it("derives exactly the three frozen synced entities from the operation types", () => {
    const entities = [...new Set(SYNCED_OPERATION_TYPES.map((type) => type.split("-")[0]))].sort();
    expect(entities).toEqual([...SYNCED_ENTITY_TYPES].sort());
  });

  it("keeps reading history and learning plans online-only, outside the outbox", () => {
    for (const onlineOnly of ONLINE_ONLY_PERSONAL_DATA) {
      expect(SYNCED_OPERATION_TYPES.some((type) => type.startsWith(onlineOnly))).toBe(false);
      expect(SYNCED_ENTITY_TYPES).not.toContain(onlineOnly);
    }
    expect([...ONLINE_ONLY_PERSONAL_DATA]).toEqual(["reading-history", "learning-plans"]);
  });

  it("pins the IndexedDB stores backing the contract", () => {
    expect([...OFFLINE_STORE_NAMES]).toEqual([
      "bookmarks",
      "notes",
      "progress",
      "outbox",
      "quarantine",
      "notices",
    ]);
  });
});
