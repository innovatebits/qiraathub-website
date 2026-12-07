import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  acknowledgeOutboxOperation,
  getOwnerBookmarks,
  getOwnerNotes,
  getOwnerOutbox,
  getOwnerProgress,
  reconcileOwnerRecordsAbsentFromRemote,
  resetOfflineDatabaseForTests,
  saveLocalBookmark,
  saveLocalNote,
  saveLocalProgress,
  storeRemoteBookmark,
  storeRemoteNote,
} from "./repository";
import { synchronizeWithAdapter, type OfflineSyncAdapter, type RemoteSyncSnapshot } from "./sync";

const OWNER = "00000000-0000-4000-8000-0000000000a1";
const OTHER = "00000000-0000-4000-8000-0000000000b2";

beforeEach(async () => {
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  await resetOfflineDatabaseForTests();
});

function bookmark(ownerId: string, surah: number, ayah: number, isDeleted = false) {
  return {
    key: `${ownerId}:${surah}:${ayah}`,
    ownerId,
    surahNumber: surah,
    ayahNumber: ayah,
    clientUpdatedAt: "2026-01-01T00:00:00.000Z",
    syncOperationId: "00000000-0000-4000-8000-000000000001",
    isDeleted,
  };
}

function note(ownerId: string, clientId: string) {
  return {
    key: `${ownerId}:${clientId}`,
    ownerId,
    clientId,
    surahNumber: 2,
    ayahNumber: 3,
    content: "kept",
    clientUpdatedAt: "2026-01-01T00:00:00.000Z",
    syncOperationId: "00000000-0000-4000-8000-000000000002",
    isDeleted: false,
  };
}

/** An adapter whose server holds exactly `snapshot` and applies nothing (the outbox is empty in these tests). */
function adapterFor(snapshot: RemoteSyncSnapshot, userId: () => string | null = () => OWNER): OfflineSyncAdapter {
  return {
    getAuthenticatedUserId: async () => userId(),
    apply: async () => {
      throw new Error("apply should not be called");
    },
    pull: async () => snapshot,
  };
}

const EMPTY: RemoteSyncSnapshot = { bookmarks: [], notes: [], progress: null };

describe("reconcileOwnerRecordsAbsentFromRemote", () => {
  it("removes synced local records the server no longer holds, and keeps the ones it does", async () => {
    await storeRemoteBookmark(bookmark(OWNER, 1, 1));
    await storeRemoteBookmark(bookmark(OWNER, 1, 2));
    await storeRemoteNote(note(OWNER, "n1"));
    await storeRemoteNote(note(OWNER, "n2"));

    const removed = await reconcileOwnerRecordsAbsentFromRemote(
      OWNER,
      new Set([`${OWNER}:1:2`]),
      new Set([`${OWNER}:n2`]),
    );

    expect(removed).toEqual({ bookmarks: 1, notes: 1 });
    expect((await getOwnerBookmarks(OWNER)).map((record) => record.ayahNumber)).toEqual([2]);
    expect((await getOwnerNotes(OWNER)).map((record) => record.clientId)).toEqual(["n2"]);
  });

  it("keeps a record that has a queued change even though the server does not hold it", async () => {
    await saveLocalBookmark(OWNER, 5, 5);
    await saveLocalNote(OWNER, 6, 6, "typed offline");

    const removed = await reconcileOwnerRecordsAbsentFromRemote(OWNER, new Set(), new Set());

    expect(removed).toEqual({ bookmarks: 0, notes: 0 });
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(1);
    expect(await getOwnerNotes(OWNER)).toHaveLength(1);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(2);
  });

  it("removes a record once its queued change is acknowledged and the server no longer holds it", async () => {
    await saveLocalBookmark(OWNER, 5, 5);
    for (const operation of await getOwnerOutbox(OWNER)) await acknowledgeOutboxOperation(operation.operationId);

    const removed = await reconcileOwnerRecordsAbsentFromRemote(OWNER, new Set(), new Set());

    expect(removed.bookmarks).toBe(1);
  });

  it("never touches another owner's records, queue or progress", async () => {
    await storeRemoteBookmark(bookmark(OTHER, 9, 9));
    await saveLocalBookmark(OTHER, 8, 8);
    await saveLocalProgress(OWNER, 3, 4);
    await storeRemoteBookmark(bookmark(OWNER, 1, 1));

    await reconcileOwnerRecordsAbsentFromRemote(OWNER, new Set(), new Set());

    expect(await getOwnerBookmarks(OTHER)).toHaveLength(2);
    expect(await getOwnerOutbox(OTHER)).toHaveLength(1);
    expect(await getOwnerProgress(OWNER)).toBeDefined();
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(0);
  });

  it("keeps a record saved concurrently: either queued when checked or committed afterwards", async () => {
    await storeRemoteBookmark(bookmark(OWNER, 1, 1));

    await Promise.all([
      reconcileOwnerRecordsAbsentFromRemote(OWNER, new Set(), new Set()),
      saveLocalBookmark(OWNER, 50, 50),
    ]);

    const saved = (await getOwnerBookmarks(OWNER)).find((record) => record.surahNumber === 50);
    expect(saved).toBeDefined();
    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
  });
});

describe("synchronizeWithAdapter reconciliation", () => {
  it("drops a stale local record after a complete pull that no longer contains it", async () => {
    await storeRemoteBookmark(bookmark(OWNER, 1, 1));
    await storeRemoteNote(note(OWNER, "gone"));

    const result = await synchronizeWithAdapter(OWNER, adapterFor(EMPTY), true);

    expect(result.status).toBe("synced");
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(0);
    expect(await getOwnerNotes(OWNER)).toHaveLength(0);
  });

  it("keeps what the server holds, including its tombstones", async () => {
    await storeRemoteBookmark(bookmark(OWNER, 1, 1));
    const snapshot: RemoteSyncSnapshot = {
      bookmarks: [bookmark(OWNER, 1, 1), bookmark(OWNER, 2, 2, true)],
      notes: [],
      progress: null,
    };

    await synchronizeWithAdapter(OWNER, adapterFor(snapshot), true);

    const stored = await getOwnerBookmarks(OWNER);
    expect(stored.map((record) => [record.surahNumber, record.isDeleted])).toEqual([
      [1, false],
      [2, true],
    ]);
  });

  it("removes nothing when the session no longer belongs to the owner after the pull", async () => {
    await storeRemoteBookmark(bookmark(OWNER, 1, 1));
    // Valid at the start of the run, gone by the time the pull has returned (an expired session reads as no rows).
    let calls = 0;
    const adapter = adapterFor(EMPTY, () => (++calls === 1 ? OWNER : null));

    await synchronizeWithAdapter(OWNER, adapter, true);

    expect(calls).toBe(2);
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(1);
  });

  it("removes nothing when the pull fails", async () => {
    await storeRemoteBookmark(bookmark(OWNER, 1, 1));
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => OWNER,
      apply: async () => {
        throw new Error("unused");
      },
      pull: async () => {
        throw new Error("network down");
      },
    };

    await expect(synchronizeWithAdapter(OWNER, adapter, true)).rejects.toThrow("network down");
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(1);
  });

  it("removes nothing while offline", async () => {
    await storeRemoteBookmark(bookmark(OWNER, 1, 1));

    const result = await synchronizeWithAdapter(OWNER, adapterFor(EMPTY), false);

    expect(result.status).toBe("offline");
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(1);
  });

  it("keeps a queued change that the server has not received yet", async () => {
    await saveLocalBookmark(OWNER, 7, 7);
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => OWNER,
      // The change is rejected this run, so it stays queued and the server snapshot lacks it.
      apply: async () => {
        throw new Error("server rejected");
      },
      pull: async () => EMPTY,
    };

    await expect(synchronizeWithAdapter(OWNER, adapter, true)).rejects.toThrow("server rejected");

    expect(await getOwnerBookmarks(OWNER)).toHaveLength(1);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
  });
});
