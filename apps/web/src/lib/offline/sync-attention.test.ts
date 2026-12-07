import "fake-indexeddb/auto";
import type { PersonalSyncOperation } from "@qiraathub/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearOwnerOfflineData,
  clearOwnerOfflineDataIfNoPending,
  countOwnerPendingChanges,
  discardQuarantinedOperation,
  dismissNotice,
  getOwnerBookmarks,
  getOwnerNotes,
  getOwnerNotices,
  getOwnerOutbox,
  getOwnerQuarantine,
  OFFLINE_DATABASE_NAME,
  resetOfflineDatabaseForTests,
  retryQuarantinedOperation,
  saveLocalBookmark,
  saveLocalNote as saveLocalNoteNow,
  type OfflineBookmarkRecord,
  type OfflineNoteRecord,
} from "./repository";
import { synchronizeWithAdapter, type OfflineSyncAdapter, type RemoteSyncRecord } from "./sync";

/**
 * ADR-020 step 2c: what the user is told, and what they can do about changes the server set aside. The wording is a
 * placeholder and lives in attention-copy.ts; these tests cover the data behind it.
 */
const OWNER = "00000000-0000-4000-8000-0000000000a1";
const OTHER = "00000000-0000-4000-8000-0000000000b2";
const NOTE = "00000000-0000-4000-8000-0000000000c1";

/** What the fake server holds, shared by every adapter in a test. */
const stored = new Map<string, RemoteSyncRecord>();
let rejectCode: string | null = null;

// Saves get strictly later timestamps so newest-wins never ties on one millisecond.
beforeEach(async () => {
  stored.clear();
  rejectCode = null;
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-01T00:00:00.000Z"));
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  vi.useRealTimers();
  await resetOfflineDatabaseForTests();
});

function saveLocalNote(...args: Parameters<typeof saveLocalNoteNow>) {
  vi.setSystemTime(Date.now() + 1_000);
  return saveLocalNoteNow(...args);
}

function bookmarkRecord(operation: PersonalSyncOperation & { surahNumber: number; ayahNumber: number }): OfflineBookmarkRecord {
  return {
    key: `${OWNER}:${operation.surahNumber}:${operation.ayahNumber}`,
    ownerId: OWNER,
    surahNumber: operation.surahNumber,
    ayahNumber: operation.ayahNumber,
    clientUpdatedAt: operation.changedAt,
    syncOperationId: operation.operationId,
    isDeleted: operation.type === "bookmark-delete",
  };
}

function noteRecord(operation: Extract<PersonalSyncOperation, { type: "note-upsert" | "note-delete" }>): OfflineNoteRecord {
  return {
    key: `${OWNER}:${operation.clientId}`,
    ownerId: OWNER,
    clientId: operation.clientId,
    surahNumber: operation.surahNumber,
    ayahNumber: operation.ayahNumber,
    content: operation.type === "note-upsert" ? operation.content : "Deleted note",
    clientUpdatedAt: operation.changedAt,
    syncOperationId: operation.operationId,
    isDeleted: operation.type === "note-delete",
  };
}

/** Accepts everything, applies the conflict rule for notes, and rejects every call while `rejectCode` is set. */
function server(): OfflineSyncAdapter {
  return {
    getAuthenticatedUserId: async () => OWNER,
    apply: async (operation) => {
      if (rejectCode) throw { code: rejectCode, message: "rejected" };
      if (operation.type === "progress-upsert") throw new Error("progress not used here");
      if (operation.type === "note-upsert" || operation.type === "note-delete") {
        const current = stored.get(`${OWNER}:${operation.clientId}`);
        const known = [operation.operationId, operation.baseOperationId, ...(operation.supersedes ?? [])];
        if (operation.baseOperationId && current && !known.includes(current.record.syncOperationId)) return current;
        const accepted: RemoteSyncRecord = { kind: "note", record: noteRecord(operation) };
        stored.set(accepted.record.key, accepted);
        return accepted;
      }
      const accepted: RemoteSyncRecord = { kind: "bookmark", record: bookmarkRecord(operation) };
      stored.set(accepted.record.key, accepted);
      return accepted;
    },
    pull: async () => {
      const records = [...stored.values()];
      return {
        bookmarks: records.flatMap((item) => (item.kind === "bookmark" ? [item.record] : [])),
        notes: records.flatMap((item) => (item.kind === "note" ? [item.record] : [])),
        progress: null,
      };
    },
  };
}

/** Another device saves the note on the server. */
function otherDeviceSaves(content: string, isDeleted = false) {
  const current = stored.get(`${OWNER}:${NOTE}`);
  if (current?.kind !== "note") throw new Error("note is not on the server yet");
  stored.set(`${OWNER}:${NOTE}`, {
    kind: "note",
    record: {
      ...current.record,
      content,
      isDeleted,
      clientUpdatedAt: new Date(Date.now() + 60_000).toISOString(),
      syncOperationId: crypto.randomUUID(),
    },
  });
}

async function syncedNote() {
  await saveLocalNote(OWNER, 1, 1, "v1", NOTE);
  await synchronizeWithAdapter(OWNER, server(), true);
}

describe("notices about note conflicts", () => {
  it("records that both versions were kept, with ids and position but no note text", async () => {
    await syncedNote();
    await saveLocalNote(OWNER, 1, 1, "my private words", NOTE);
    otherDeviceSaves("theirs");

    const result = await synchronizeWithAdapter(OWNER, server(), true);

    expect(result).toMatchObject({ status: "synced", conflicts: 1 });
    const notices = await getOwnerNotices(OWNER);
    expect(notices).toHaveLength(1);
    expect(notices[0]).toMatchObject({ kind: "note-kept-both", noteClientId: NOTE, surahNumber: 1, ayahNumber: 1 });
    expect(notices[0]?.copyClientId).toBeDefined();
    expect(notices[0]).not.toHaveProperty("serverDeleted");
    expect(JSON.stringify(notices)).not.toContain("my private words");
    expect((await getOwnerNotes(OWNER)).find((note) => note.clientId === notices[0]?.copyClientId)?.content).toBe("my private words");
  });

  it("says so when the other device had deleted the note", async () => {
    await syncedNote();
    await saveLocalNote(OWNER, 1, 1, "mine", NOTE);
    otherDeviceSaves("Deleted note", true);

    await synchronizeWithAdapter(OWNER, server(), true);

    expect(await getOwnerNotices(OWNER)).toMatchObject([{ kind: "note-kept-both", serverDeleted: true }]);
  });

  it("records that a delete was not applied", async () => {
    await syncedNote();
    const { deleteLocalNote } = await import("./repository");
    await deleteLocalNote((await getOwnerNotes(OWNER))[0]!);
    otherDeviceSaves("theirs");

    const result = await synchronizeWithAdapter(OWNER, server(), true);

    expect(result).toMatchObject({ conflicts: 1 });
    expect(await getOwnerNotices(OWNER)).toMatchObject([{ kind: "delete-not-applied", noteClientId: NOTE }]);
  });

  it("is not reported, and nothing is recorded, when there was no conflict", async () => {
    await syncedNote();
    await saveLocalNote(OWNER, 1, 1, "second", NOTE);

    const result = await synchronizeWithAdapter(OWNER, server(), true);

    expect(result).toEqual({ status: "synced", synced: 1 });
    expect(await getOwnerNotices(OWNER)).toEqual([]);
  });

  it("is dismissed one at a time, and only for the notice chosen", async () => {
    await syncedNote();
    await saveLocalNote(OWNER, 1, 1, "mine", NOTE);
    otherDeviceSaves("theirs");
    await synchronizeWithAdapter(OWNER, server(), true);
    await saveLocalNote(OWNER, 1, 1, "mine again", NOTE);
    otherDeviceSaves("theirs again");
    await synchronizeWithAdapter(OWNER, server(), true);
    const [first, second] = await getOwnerNotices(OWNER);
    expect(second).toBeDefined();

    await dismissNotice(first!.id);

    expect((await getOwnerNotices(OWNER)).map((notice) => notice.id)).toEqual([second!.id]);
  });

  it("is not a pending change, so it never blocks signing out, and is cleared with the device data", async () => {
    await syncedNote();
    await saveLocalNote(OWNER, 1, 1, "mine", NOTE);
    otherDeviceSaves("theirs");
    await synchronizeWithAdapter(OWNER, server(), true);
    expect(await getOwnerNotices(OWNER)).toHaveLength(1);

    expect(await countOwnerPendingChanges(OWNER)).toBe(0);
    expect(await clearOwnerOfflineDataIfNoPending(OWNER)).toEqual({ cleared: true, pending: 0 });
    expect(await getOwnerNotices(OWNER)).toEqual([]);
  });

  it("is cleared by an explicit clear and belongs to one owner", async () => {
    await syncedNote();
    await saveLocalNote(OWNER, 1, 1, "mine", NOTE);
    otherDeviceSaves("theirs");
    await synchronizeWithAdapter(OWNER, server(), true);

    await clearOwnerOfflineData(OTHER);
    expect(await getOwnerNotices(OWNER)).toHaveLength(1);
    await clearOwnerOfflineData(OWNER);
    expect(await getOwnerNotices(OWNER)).toEqual([]);
  });
});

describe("trying a quarantined change again", () => {
  async function quarantineABookmark() {
    await saveLocalBookmark(OWNER, 1, 1);
    rejectCode = "23514";
    await synchronizeWithAdapter(OWNER, server(), true);
    rejectCode = null;
    const [item] = await getOwnerQuarantine(OWNER);
    expect(item).toBeDefined();
    return item!;
  }

  it("puts the change back in the queue, and the next sync delivers it", async () => {
    const item = await quarantineABookmark();

    expect(await retryQuarantinedOperation(item.operationId)).toBe("requeued");
    expect(await getOwnerQuarantine(OWNER)).toEqual([]);
    expect((await getOwnerOutbox(OWNER)).map((operation) => operation.operationId)).toEqual([item.operationId]);
    const result = await synchronizeWithAdapter(OWNER, server(), true);

    expect(result).toEqual({ status: "synced", synced: 1 });
    expect(stored.get(`${OWNER}:1:1`)).toBeDefined();
  });

  it("goes back to the quarantine list if the server rejects it again", async () => {
    const item = await quarantineABookmark();
    await retryQuarantinedOperation(item.operationId);
    rejectCode = "23514";

    const result = await synchronizeWithAdapter(OWNER, server(), true);

    expect(result).toMatchObject({ quarantined: 1 });
    expect((await getOwnerQuarantine(OWNER)).map((entry) => entry.operationId)).toEqual([item.operationId]);
  });

  it("does not undo a newer edit: with one queued, the change stays quarantined", async () => {
    const item = await quarantineABookmark();
    await saveLocalBookmark(OWNER, 1, 1, true);

    expect(await retryQuarantinedOperation(item.operationId)).toBe("newer-edit-exists");

    expect(await getOwnerQuarantine(OWNER)).toHaveLength(1);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
    expect((await getOwnerOutbox(OWNER))[0]?.operationId).not.toBe(item.operationId);
  });

  it("reports a change that is no longer there", async () => {
    expect(await retryQuarantinedOperation("00000000-0000-4000-8000-0000000000ff")).toBe("not-found");
  });
});

describe("discarding a quarantined change", () => {
  async function quarantineABookmark() {
    await saveLocalBookmark(OWNER, 1, 1);
    rejectCode = "23514";
    await synchronizeWithAdapter(OWNER, server(), true);
    rejectCode = null;
    return (await getOwnerQuarantine(OWNER))[0]!;
  }

  it("removes the change and the local record that only it created", async () => {
    const item = await quarantineABookmark();
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(1);

    expect(await discardQuarantinedOperation(item.operationId)).toBe(true);

    expect(await getOwnerQuarantine(OWNER)).toEqual([]);
    expect(await getOwnerBookmarks(OWNER)).toEqual([]);
    expect(await countOwnerPendingChanges(OWNER)).toBe(0);
  });

  it("brings back the server's version of the record on the next sync", async () => {
    const serverVersion = bookmarkRecord({
      type: "bookmark-upsert",
      operationId: crypto.randomUUID(),
      ownerId: OWNER,
      changedAt: "2026-01-01T00:00:00.000Z",
      surahNumber: 1,
      ayahNumber: 1,
    });
    stored.set(serverVersion.key, { kind: "bookmark", record: serverVersion });
    await saveLocalBookmark(OWNER, 1, 1, true);
    rejectCode = "23514";
    await synchronizeWithAdapter(OWNER, server(), true);
    rejectCode = null;
    const item = (await getOwnerQuarantine(OWNER))[0]!;

    await discardQuarantinedOperation(item.operationId);
    await synchronizeWithAdapter(OWNER, server(), true);

    expect(await getOwnerBookmarks(OWNER)).toMatchObject([{ syncOperationId: serverVersion.syncOperationId, isDeleted: false }]);
  });

  it("keeps the local record when the user has edited it since", async () => {
    const item = await quarantineABookmark();
    await saveLocalBookmark(OWNER, 1, 1, true);

    await discardQuarantinedOperation(item.operationId);

    expect(await getOwnerBookmarks(OWNER)).toMatchObject([{ isDeleted: true }]);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
  });

  it("reports a change that is no longer there", async () => {
    expect(await discardQuarantinedOperation("00000000-0000-4000-8000-0000000000ff")).toBe(false);
  });
});

describe("the offline database upgrade", () => {
  it("adds the notices store to a version 3 database without touching the quarantine list", async () => {
    const operation = {
      operationId: "00000000-0000-4000-8000-0000000000e1",
      ownerId: OWNER,
      changedAt: "2026-01-01T00:00:00.000Z",
      type: "bookmark-upsert",
      surahNumber: 1,
      ayahNumber: 1,
      recordKey: `${OWNER}:1:1`,
      quarantinedAt: "2026-01-02T00:00:00.000Z",
      reason: { kind: "rejected", code: "23514" },
    };
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(OFFLINE_DATABASE_NAME, 3);
      request.onupgradeneeded = () => {
        const database = request.result;
        database.createObjectStore("bookmarks", { keyPath: "key" }).createIndex("byOwnerId", "ownerId");
        database.createObjectStore("notes", { keyPath: "key" }).createIndex("byOwnerId", "ownerId");
        database.createObjectStore("progress", { keyPath: "key" });
        const outbox = database.createObjectStore("outbox", { keyPath: "operationId" });
        outbox.createIndex("byOwnerId", "ownerId");
        outbox.createIndex("byRecordKey", "recordKey");
        const quarantine = database.createObjectStore("quarantine", { keyPath: "operationId" });
        quarantine.createIndex("byOwnerId", "ownerId");
        quarantine.createIndex("byRecordKey", "recordKey");
        quarantine.put(operation);
      };
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(request.error);
    });

    expect(await getOwnerQuarantine(OWNER)).toHaveLength(1);
    expect(await getOwnerNotices(OWNER)).toEqual([]);
  });
});
