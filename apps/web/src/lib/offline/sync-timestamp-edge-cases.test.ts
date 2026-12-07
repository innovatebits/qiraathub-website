import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PersonalSyncOperationSchema } from "@qiraathub/shared";
import {
  getOwnerBookmarks,
  getOwnerOutbox,
  OFFLINE_DATABASE_NAME,
  resetOfflineDatabaseForTests,
  saveLocalBookmark,
} from "./repository";
import { compareRecordVersions, synchronizeWithAdapter, type OfflineSyncAdapter, type RemoteSyncRecord } from "./sync";

const OWNER = "00000000-0000-4000-8000-0000000004a1";

beforeEach(async () => {
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  vi.useRealTimers();
  await resetOfflineDatabaseForTests();
});

const validOperation = {
  operationId: "00000000-0000-4000-8000-000000000001",
  ownerId: OWNER,
  type: "bookmark-upsert" as const,
  surahNumber: 1,
  ayahNumber: 1,
  changedAt: "2026-01-01T00:00:00.000Z",
};

describe("invalid timestamps", () => {
  it.each(["", "yesterday", "2026-13-01T00:00:00Z", "2026-01-01T25:00:00Z", "2026-01-01", "2026-01-01T00:00:00", "2026-01-01T00:00:00+02:00"])(
    "the operation schema refuses changedAt %j",
    (changedAt) => {
      expect(PersonalSyncOperationSchema.safeParse({ ...validOperation, changedAt }).success).toBe(false);
    },
  );

  it("accepts the ISO 8601 UTC form the app produces", () => {
    expect(PersonalSyncOperationSchema.safeParse(validOperation).success).toBe(true);
  });

  /** Replaces the queued operation's timestamp in IndexedDB, standing in for a corrupted local record. */
  async function corruptQueuedTimestamp(changedAt: string) {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(OFFLINE_DATABASE_NAME);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("outbox", "readwrite");
      const store = transaction.objectStore("outbox");
      const all = store.getAll();
      all.onsuccess = () => {
        for (const operation of all.result) store.put({ ...operation, changedAt });
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  }

  it("a corrupted queued timestamp fails the run, sends nothing to the server, and stays queued", async () => {
    await saveLocalBookmark(OWNER, 1, 1);
    await corruptQueuedTimestamp("not-a-date");
    const apply = vi.fn();
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => OWNER,
      apply,
      pull: async () => ({ bookmarks: [], notes: [], progress: null }),
    };

    await expect(synchronizeWithAdapter(OWNER, adapter, true)).rejects.toThrow();

    expect(apply).not.toHaveBeenCalled();
    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
    // The record itself is untouched, so the user still sees it. This also shows a corrupted operation blocks the
    // queue until it is handled (ADR-019, decision 4).
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(1);
  });

  it("compareRecordVersions treats an unparseable timestamp as not newer, never as a win", () => {
    const valid = { clientUpdatedAt: "2026-01-01T00:00:00.000Z", syncOperationId: "a" };
    const broken = { clientUpdatedAt: "not-a-date", syncOperationId: "b" };

    // Neither direction reports "newer", so a broken record can neither overwrite a good one nor be overwritten
    // by it through the merge. Characterization only: such a record cannot come from the server (timestamptz).
    expect(compareRecordVersions(broken, valid) > 0).toBe(false);
    expect(compareRecordVersions(valid, broken) > 0).toBe(false);
  });
});

describe("skewed device clock", () => {
  /** A server that applies the same newest-wins rule as the RPCs and returns what it ends up holding. */
  function serverHolding(held: { clientUpdatedAt: string; syncOperationId: string; isDeleted: boolean }): OfflineSyncAdapter {
    return {
      getAuthenticatedUserId: async () => OWNER,
      apply: async (operation): Promise<RemoteSyncRecord> => {
        const incoming = {
          clientUpdatedAt: operation.changedAt,
          syncOperationId: operation.operationId,
          isDeleted: operation.type === "bookmark-delete",
        };
        if (compareRecordVersions(incoming, held) > 0) Object.assign(held, incoming);
        return {
          kind: "bookmark",
          record: { key: `${OWNER}:1:1`, ownerId: OWNER, surahNumber: 1, ayahNumber: 1, ...held },
        };
      },
      pull: async () => ({
        bookmarks: [{ key: `${OWNER}:1:1`, ownerId: OWNER, surahNumber: 1, ayahNumber: 1, ...held }],
        notes: [],
        progress: null,
      }),
    };
  }

  it("a device whose clock is a day behind loses to the newer server record and adopts it", async () => {
    const held = { clientUpdatedAt: "2026-06-10T12:00:00.000Z", syncOperationId: "00000000-0000-4000-8000-000000000a00", isDeleted: false };
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-06-09T12:00:00.000Z")); // the slow clock, one day behind the server record
    await saveLocalBookmark(OWNER, 1, 1, true); // the user deletes the bookmark

    const result = await synchronizeWithAdapter(OWNER, serverHolding(held), true);

    expect(result.status).toBe("synced");
    const [stored] = await getOwnerBookmarks(OWNER);
    expect(stored).toMatchObject({ isDeleted: false, clientUpdatedAt: "2026-06-10T12:00:00.000Z" });
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
  });

  it("the same device with a correct clock wins and the server takes the delete", async () => {
    const held = { clientUpdatedAt: "2026-06-10T12:00:00.000Z", syncOperationId: "00000000-0000-4000-8000-000000000a00", isDeleted: false };
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-06-10T12:30:00.000Z"));
    await saveLocalBookmark(OWNER, 1, 1, true);

    await synchronizeWithAdapter(OWNER, serverHolding(held), true);

    const [stored] = await getOwnerBookmarks(OWNER);
    expect(stored?.isDeleted).toBe(true);
    expect(held.isDeleted).toBe(true);
  });
});
