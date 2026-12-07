import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  acknowledgeOutboxOperation,
  clearOwnerOfflineData,
  clearOwnerOfflineDataIfNoPending,
  countOwnerPendingChanges,
  getOwnerBookmarks,
  getOwnerNotes,
  getOwnerOutbox,
  getOwnerProgress,
  resetOfflineDatabaseForTests,
  saveLocalBookmark,
  saveLocalNote,
  saveLocalProgress,
} from "./repository";

const OWNER_A = "00000000-0000-4000-8000-0000000000a1";
const OWNER_B = "00000000-0000-4000-8000-0000000000b2";

beforeEach(async () => {
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  await resetOfflineDatabaseForTests();
});

async function seedOwner(ownerId: string) {
  await saveLocalBookmark(ownerId, 1, 1);
  await saveLocalNote(ownerId, 2, 5, "a note");
  await saveLocalProgress(ownerId, 3, 4);
}

async function acknowledgeAll(ownerId: string) {
  for (const operation of await getOwnerOutbox(ownerId)) await acknowledgeOutboxOperation(operation.operationId);
}

async function localCounts(ownerId: string) {
  return {
    bookmarks: (await getOwnerBookmarks(ownerId)).length,
    notes: (await getOwnerNotes(ownerId)).length,
    progress: (await getOwnerProgress(ownerId)) ? 1 : 0,
    outbox: (await getOwnerOutbox(ownerId)).length,
  };
}

describe("countOwnerPendingChanges", () => {
  it("counts only this owner's queued changes", async () => {
    await seedOwner(OWNER_A);
    await saveLocalBookmark(OWNER_B, 9, 9);

    expect(await countOwnerPendingChanges(OWNER_A)).toBe(3);
    expect(await countOwnerPendingChanges(OWNER_B)).toBe(1);
  });

  it("is zero for an owner with nothing queued", async () => {
    expect(await countOwnerPendingChanges(OWNER_A)).toBe(0);
  });
});

describe("clearOwnerOfflineDataIfNoPending", () => {
  it("clears nothing and reports the count while changes are queued", async () => {
    await seedOwner(OWNER_A);

    const result = await clearOwnerOfflineDataIfNoPending(OWNER_A);

    expect(result).toEqual({ cleared: false, pending: 3 });
    expect(await localCounts(OWNER_A)).toEqual({ bookmarks: 1, notes: 1, progress: 1, outbox: 3 });
  });

  it("clears the owner's bookmarks, notes and progress once everything is acknowledged", async () => {
    await seedOwner(OWNER_A);
    await acknowledgeAll(OWNER_A);

    const result = await clearOwnerOfflineDataIfNoPending(OWNER_A);

    expect(result).toEqual({ cleared: true, pending: 0 });
    expect(await localCounts(OWNER_A)).toEqual({ bookmarks: 0, notes: 0, progress: 0, outbox: 0 });
  });

  it("never touches another owner's records or queue", async () => {
    await seedOwner(OWNER_A);
    await acknowledgeAll(OWNER_A);
    await seedOwner(OWNER_B);

    await clearOwnerOfflineDataIfNoPending(OWNER_A);

    expect(await localCounts(OWNER_B)).toEqual({ bookmarks: 1, notes: 1, progress: 1, outbox: 3 });
  });

  it("does not clear owner A because owner B has queued changes", async () => {
    await seedOwner(OWNER_A);
    await acknowledgeAll(OWNER_A);
    await saveLocalBookmark(OWNER_B, 7, 7);

    const result = await clearOwnerOfflineDataIfNoPending(OWNER_A);

    expect(result.cleared).toBe(true);
    expect(await countOwnerPendingChanges(OWNER_B)).toBe(1);
  });

  it("keeps records and queue consistent when a save races the clear", async () => {
    await seedOwner(OWNER_A);
    await acknowledgeAll(OWNER_A);

    const [result] = await Promise.all([
      clearOwnerOfflineDataIfNoPending(OWNER_A),
      saveLocalBookmark(OWNER_A, 50, 50),
    ]);

    const counts = await localCounts(OWNER_A);
    if (result.cleared) {
      // The save came after the clear: the new edit must survive as a record plus its queued change, never as one without the other.
      expect(counts).toEqual({ bookmarks: 1, notes: 0, progress: 0, outbox: 1 });
    } else {
      // The save came first: nothing was cleared, and the user is asked.
      expect(result.pending).toBe(1);
      expect(counts).toEqual({ bookmarks: 2, notes: 1, progress: 1, outbox: 1 });
    }
  });
});

describe("discarding", () => {
  it("clearOwnerOfflineData removes the queue too, leaving other owners alone", async () => {
    await seedOwner(OWNER_A);
    await seedOwner(OWNER_B);

    await clearOwnerOfflineData(OWNER_A);

    expect(await localCounts(OWNER_A)).toEqual({ bookmarks: 0, notes: 0, progress: 0, outbox: 0 });
    expect(await localCounts(OWNER_B)).toEqual({ bookmarks: 1, notes: 1, progress: 1, outbox: 3 });
  });
});
