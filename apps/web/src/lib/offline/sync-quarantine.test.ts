import "fake-indexeddb/auto";
import type { PersonalSyncOperation } from "@qiraathub/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clearOwnerOfflineData,
  clearOwnerOfflineDataIfNoPending,
  countOwnerPendingChanges,
  getOwnerBookmarks,
  getOwnerNotes,
  getOwnerOutbox,
  getOwnerQuarantine,
  OFFLINE_DATABASE_NAME,
  quarantineOutboxOperation,
  resetOfflineDatabaseForTests,
  saveLocalBookmark,
  saveLocalNote,
  type OfflineBookmarkRecord,
  type OfflineNoteRecord,
} from "./repository";
import { classifyPermanentRejection } from "./sync-errors";
import { synchronizeWithAdapter, type OfflineSyncAdapter, type RemoteSyncRecord } from "./sync";

/**
 * ADR-020 step 2b: a change the server permanently rejects is moved to the quarantine list. It no longer blocks the
 * changes behind it and it is never dropped.
 */
const OWNER = "00000000-0000-4000-8000-0000000000a1";
const OTHER = "00000000-0000-4000-8000-0000000000b2";
const NOTE = "00000000-0000-4000-8000-0000000000c1";

/** What the fake server holds, shared by every adapter in a test so a later pull sees earlier accepted changes. */
const stored = new Map<string, RemoteSyncRecord>();

beforeEach(async () => {
  stored.clear();
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  await resetOfflineDatabaseForTests();
});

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

type Behavior = (operation: PersonalSyncOperation) => unknown | undefined;

/** A server that accepts everything unless `fail` throws for that operation. `snapshot` is what a pull returns. */
function adapter(fail: Behavior = () => undefined, snapshot: () => RemoteSyncRecord[] = () => [...stored.values()]): OfflineSyncAdapter {
  return {
    getAuthenticatedUserId: async () => OWNER,
    apply: async (operation) => {
      const failure = fail(operation);
      if (failure) throw failure;
      if (operation.type === "progress-upsert") throw new Error("progress not used here");
      const accepted: RemoteSyncRecord =
        operation.type === "note-upsert" || operation.type === "note-delete"
          ? { kind: "note", record: noteRecord(operation) }
          : { kind: "bookmark", record: bookmarkRecord(operation) };
      stored.set(accepted.record.key, accepted);
      return accepted;
    },
    pull: async () => {
      const records = snapshot();
      return {
        bookmarks: records.flatMap((item) => (item.kind === "bookmark" ? [item.record] : [])),
        notes: records.flatMap((item) => (item.kind === "note" ? [item.record] : [])),
        progress: null,
      };
    },
  };
}

const rejectSurah = (surah: number, code = "23514"): Behavior => (operation) =>
  "surahNumber" in operation && operation.surahNumber === surah ? { code, message: "secret user text must not be stored" } : undefined;

describe("classifyPermanentRejection", () => {
  it.each(["42501", "23514", "23502", "23505", "23503", "22001", "22P02"])("treats %s as permanent", (code) => {
    expect(classifyPermanentRejection({ code })).toEqual({ code });
  });

  it.each(["57014", "40001", "40P01", "08006", "53300", "PGRST301", "PGRST202", "42883", "500", "XX000"])(
    "treats %s as temporary",
    (code) => {
      expect(classifyPermanentRejection({ code })).toBeNull();
    },
  );

  it("treats network failures and anything without a database code as temporary", () => {
    expect(classifyPermanentRejection(new TypeError("Failed to fetch"))).toBeNull();
    expect(classifyPermanentRejection({ message: "no code" })).toBeNull();
    expect(classifyPermanentRejection({ code: 23514 })).toBeNull();
    expect(classifyPermanentRejection(null)).toBeNull();
    expect(classifyPermanentRejection(undefined)).toBeNull();
    expect(classifyPermanentRejection("23514")).toBeNull();
  });
});

describe("a permanently rejected change", () => {
  it("is quarantined and the changes behind it still sync", async () => {
    await saveLocalBookmark(OWNER, 1, 1);
    await saveLocalBookmark(OWNER, 2, 2);

    const result = await synchronizeWithAdapter(OWNER, adapter(rejectSurah(1)), true);

    expect(result).toMatchObject({ status: "synced", synced: 1, quarantined: 1 });
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
    const quarantined = await getOwnerQuarantine(OWNER);
    expect(quarantined).toHaveLength(1);
    expect(quarantined[0]).toMatchObject({ type: "bookmark-upsert", surahNumber: 1, reason: { kind: "rejected", code: "23514" } });
  });

  it("keeps the whole change, so the user's text is still there", async () => {
    await saveLocalNote(OWNER, 3, 4, "my words", NOTE);

    await synchronizeWithAdapter(OWNER, adapter(rejectSurah(3, "22001")), true);

    expect(await getOwnerQuarantine(OWNER)).toMatchObject([
      { type: "note-upsert", clientId: NOTE, content: "my words", reason: { code: "22001" } },
    ]);
    // The note is still on the device as well.
    expect((await getOwnerNotes(OWNER)).map((record) => record.content)).toEqual(["my words"]);
  });

  it("records only the error code, never the server's message", async () => {
    await saveLocalBookmark(OWNER, 1, 1);

    await synchronizeWithAdapter(OWNER, adapter(rejectSurah(1)), true);

    const [item] = await getOwnerQuarantine(OWNER);
    expect(Object.keys(item?.reason ?? {}).sort()).toEqual(["code", "kind"]);
    expect(JSON.stringify(item)).not.toContain("secret user text");
  });

  it("does not stop the run, and a second run has nothing left to reject", async () => {
    await saveLocalBookmark(OWNER, 1, 1);
    const calls: PersonalSyncOperation[] = [];
    const server = adapter((operation) => {
      calls.push(operation);
      return rejectSurah(1)(operation);
    });

    await synchronizeWithAdapter(OWNER, server, true);
    const second = await synchronizeWithAdapter(OWNER, server, true);

    expect(calls).toHaveLength(1);
    expect(second).toEqual({ status: "synced", synced: 0 });
  });

  it("is not reported when nothing was rejected", async () => {
    await saveLocalBookmark(OWNER, 1, 1);

    const result = await synchronizeWithAdapter(OWNER, adapter(), true);

    expect(result).toEqual({ status: "synced", synced: 1 });
  });

  it("is left queued, and the run fails as before, for a temporary error", async () => {
    await saveLocalBookmark(OWNER, 1, 1);

    await expect(
      synchronizeWithAdapter(OWNER, adapter(() => ({ code: "57014", message: "statement timeout" })), true),
    ).rejects.toMatchObject({ code: "57014" });

    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
    expect(await getOwnerQuarantine(OWNER)).toHaveLength(0);
  });

  it("is left queued for a network failure", async () => {
    await saveLocalBookmark(OWNER, 1, 1);

    await expect(synchronizeWithAdapter(OWNER, adapter(() => new TypeError("Failed to fetch")), true)).rejects.toThrow();

    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
    expect(await getOwnerQuarantine(OWNER)).toHaveLength(0);
  });

  it("is not quarantined when the user already replaced it with a newer edit", async () => {
    await saveLocalBookmark(OWNER, 1, 1);
    const [queued] = await getOwnerOutbox(OWNER);
    await saveLocalBookmark(OWNER, 1, 1, true);

    expect(await quarantineOutboxOperation(queued!.operationId, { kind: "rejected", code: "23514" })).toBe(false);

    expect(await getOwnerQuarantine(OWNER)).toHaveLength(0);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
  });
});

describe("a quarantined change is still the user's data", () => {
  async function quarantineABookmark() {
    await saveLocalBookmark(OWNER, 1, 1);
    await synchronizeWithAdapter(OWNER, adapter(rejectSurah(1)), true);
    expect(await getOwnerQuarantine(OWNER)).toHaveLength(1);
  }

  it("keeps its local record when a complete pull does not contain it", async () => {
    await quarantineABookmark();

    await synchronizeWithAdapter(OWNER, adapter(() => undefined, () => []), true);

    expect((await getOwnerBookmarks(OWNER)).map((record) => record.surahNumber)).toEqual([1]);
  });

  it("counts as waiting, so signing out does not clear the device", async () => {
    await quarantineABookmark();

    expect(await countOwnerPendingChanges(OWNER)).toBe(1);
    expect(await clearOwnerOfflineDataIfNoPending(OWNER)).toEqual({ cleared: false, pending: 1 });
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(1);
    expect(await getOwnerQuarantine(OWNER)).toHaveLength(1);
  });

  it("counts queued and quarantined changes together", async () => {
    await quarantineABookmark();
    await saveLocalBookmark(OWNER, 5, 5);

    expect(await countOwnerPendingChanges(OWNER)).toBe(2);
    expect(await clearOwnerOfflineDataIfNoPending(OWNER)).toEqual({ cleared: false, pending: 2 });
  });

  it("is removed with the owner's other local data on an explicit clear", async () => {
    await quarantineABookmark();

    await clearOwnerOfflineData(OWNER);

    expect(await getOwnerQuarantine(OWNER)).toHaveLength(0);
    expect(await countOwnerPendingChanges(OWNER)).toBe(0);
  });

  it("belongs to one owner: another owner's data is not counted or cleared", async () => {
    await quarantineABookmark();
    await saveLocalBookmark(OTHER, 9, 9);

    expect(await countOwnerPendingChanges(OTHER)).toBe(1);
    await clearOwnerOfflineData(OTHER);

    expect(await getOwnerQuarantine(OWNER)).toHaveLength(1);
    expect(await getOwnerQuarantine(OTHER)).toHaveLength(0);
  });
});

describe("the base of an edit made after a rejection", () => {

  /** A note that is on the server at SERVER_VERSION and on this device with nothing queued. */
  async function syncedNote() {
    await saveLocalNote(OWNER, 1, 1, "v1", NOTE);
    await synchronizeWithAdapter(OWNER, adapter(), true);
    const [local] = await getOwnerNotes(OWNER);
    return local!;
  }

  it("is the base the rejected edit had, not the rejected edit's own never-acknowledged id", async () => {
    const synced = await syncedNote();
    await saveLocalNote(OWNER, 1, 1, "rejected", NOTE);
    const [rejectedOperation] = await getOwnerOutbox(OWNER);
    await synchronizeWithAdapter(OWNER, adapter(() => ({ code: "23514" })), true);
    expect(await getOwnerQuarantine(OWNER)).toHaveLength(1);

    await saveLocalNote(OWNER, 1, 1, "fixed", NOTE);

    const [next] = await getOwnerOutbox(OWNER);
    expect(next).toMatchObject({ baseOperationId: synced.syncOperationId });
    expect(next).not.toMatchObject({ baseOperationId: rejectedOperation!.operationId });
  });

  it("is no base at all when the rejected change was a create", async () => {
    await saveLocalNote(OWNER, 1, 1, "first", NOTE);
    await synchronizeWithAdapter(OWNER, adapter(() => ({ code: "23514" })), true);

    await saveLocalNote(OWNER, 1, 1, "second", NOTE);

    const [next] = await getOwnerOutbox(OWNER);
    expect(next).not.toHaveProperty("baseOperationId");
  });

  it("goes back to the server version once a newer edit has been accepted", async () => {
    await saveLocalNote(OWNER, 1, 1, "first", NOTE);
    await synchronizeWithAdapter(OWNER, adapter(() => ({ code: "23514" })), true);
    await saveLocalNote(OWNER, 1, 1, "second", NOTE);
    await synchronizeWithAdapter(OWNER, adapter(), true);
    const [accepted] = await getOwnerNotes(OWNER);

    await saveLocalNote(OWNER, 1, 1, "third", NOTE);

    const [next] = await getOwnerOutbox(OWNER);
    expect(next).toMatchObject({ baseOperationId: accepted!.syncOperationId });
  });
});

describe("the offline database upgrade", () => {
  it("adds the quarantine list to a version 2 database without touching queued changes", async () => {
    const operation = {
      operationId: "00000000-0000-4000-8000-0000000000e1",
      ownerId: OWNER,
      changedAt: "2026-01-01T00:00:00.000Z",
      type: "bookmark-upsert",
      surahNumber: 1,
      ayahNumber: 1,
      recordKey: `${OWNER}:1:1`,
    };
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(OFFLINE_DATABASE_NAME, 2);
      request.onupgradeneeded = () => {
        const database = request.result;
        database.createObjectStore("bookmarks", { keyPath: "key" }).createIndex("byOwnerId", "ownerId");
        database.createObjectStore("notes", { keyPath: "key" }).createIndex("byOwnerId", "ownerId");
        database.createObjectStore("progress", { keyPath: "key" });
        const outbox = database.createObjectStore("outbox", { keyPath: "operationId" });
        outbox.createIndex("byOwnerId", "ownerId");
        outbox.createIndex("byRecordKey", "recordKey");
      };
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction("outbox", "readwrite");
        transaction.objectStore("outbox").put(operation);
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onerror = () => reject(transaction.error);
      };
      request.onerror = () => reject(request.error);
    });

    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
    expect(await getOwnerQuarantine(OWNER)).toEqual([]);
    expect(await countOwnerPendingChanges(OWNER)).toBe(1);
  });
});
