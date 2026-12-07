import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getOwnerBookmarks,
  getOwnerNotes,
  getOwnerOutbox,
  resetOfflineDatabaseForTests,
  saveLocalBookmark,
  saveLocalNote,
} from "./repository";
import { compareRecordVersions, synchronizeWithAdapter, type OfflineSyncAdapter, type RemoteSyncRecord } from "./sync";

const OWNER = "00000000-0000-4000-8000-0000000005a1";

beforeEach(async () => {
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  vi.useRealTimers();
  await resetOfflineDatabaseForTests();
});

interface Held {
  clientUpdatedAt: string;
  syncOperationId: string;
  isDeleted: boolean;
  content?: string;
}

/**
 * A server with the RPCs' rule (newest `(timestamp, operation id)` wins; a repeat changes nothing) that can lose the
 * response: the write is committed, then the call fails, as when the connection drops after the server answered.
 */
function lossyServer(options: { loseResponses: number }) {
  const bookmarks = new Map<string, Held>();
  const notes = new Map<string, Held>();
  let lost = options.loseResponses;
  const calls: string[] = [];

  const adapter: OfflineSyncAdapter = {
    getAuthenticatedUserId: async () => OWNER,
    apply: async (operation): Promise<RemoteSyncRecord> => {
      calls.push(operation.operationId);
      const incoming: Held = {
        clientUpdatedAt: operation.changedAt,
        syncOperationId: operation.operationId,
        isDeleted: operation.type === "bookmark-delete" || operation.type === "note-delete",
        ...("content" in operation ? { content: operation.content } : {}),
      };
      let record: RemoteSyncRecord;
      if (operation.type === "bookmark-upsert" || operation.type === "bookmark-delete") {
        const key = `${operation.surahNumber}:${operation.ayahNumber}`;
        const held = bookmarks.get(key);
        if (!held || compareRecordVersions(incoming, held) > 0) bookmarks.set(key, incoming);
        record = {
          kind: "bookmark",
          record: {
            key: `${OWNER}:${key}`,
            ownerId: OWNER,
            surahNumber: operation.surahNumber,
            ayahNumber: operation.ayahNumber,
            ...(bookmarks.get(key) as Held),
          },
        };
      } else if (operation.type === "note-upsert" || operation.type === "note-delete") {
        const held = notes.get(operation.clientId);
        if (!held || compareRecordVersions(incoming, held) > 0) notes.set(operation.clientId, incoming);
        const stored = notes.get(operation.clientId) as Held;
        record = {
          kind: "note",
          record: {
            key: `${OWNER}:${operation.clientId}`,
            ownerId: OWNER,
            clientId: operation.clientId,
            surahNumber: operation.surahNumber,
            ayahNumber: operation.ayahNumber,
            content: stored.content ?? "",
            clientUpdatedAt: stored.clientUpdatedAt,
            syncOperationId: stored.syncOperationId,
            isDeleted: stored.isDeleted,
          },
        };
      } else {
        throw new Error("Unexpected operation in this test.");
      }
      if (lost > 0) {
        lost -= 1;
        throw new Error("connection lost before the response arrived");
      }
      return record;
    },
    pull: async () => ({
      bookmarks: [...bookmarks.entries()].map(([key, held]) => {
        const [surah, ayah] = key.split(":").map(Number) as [number, number];
        return { key: `${OWNER}:${key}`, ownerId: OWNER, surahNumber: surah, ayahNumber: ayah, ...held };
      }),
      notes: [...notes.entries()].map(([clientId, held]) => ({
        key: `${OWNER}:${clientId}`,
        ownerId: OWNER,
        clientId,
        surahNumber: 1,
        ayahNumber: 1,
        content: held.content ?? "",
        clientUpdatedAt: held.clientUpdatedAt,
        syncOperationId: held.syncOperationId,
        isDeleted: held.isDeleted,
      })),
      progress: null,
    }),
  };
  return { adapter, bookmarks, notes, calls, loseNext: (count: number) => { lost = count; } };
}

describe("a retry after a lost response", () => {
  it("keeps the change queued, then retries the same operation and ends consistent with one server record", async () => {
    await saveLocalBookmark(OWNER, 1, 1);
    const server = lossyServer({ loseResponses: 1 });

    await expect(synchronizeWithAdapter(OWNER, server.adapter, true)).rejects.toThrow("connection lost");
    // The server holds the write, but the device has no proof, so it keeps the operation.
    expect(server.bookmarks.size).toBe(1);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);

    const result = await synchronizeWithAdapter(OWNER, server.adapter, true);

    expect(result).toMatchObject({ status: "synced", synced: 1 });
    expect(new Set(server.calls).size).toBe(1); // the identical operation id was sent both times
    expect(server.bookmarks.size).toBe(1);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
    expect(await getOwnerBookmarks(OWNER)).toHaveLength(1);
  });

  it("survives several lost responses in a row without duplicating or losing the change", async () => {
    await saveLocalBookmark(OWNER, 2, 2);
    const server = lossyServer({ loseResponses: 3 });

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await expect(synchronizeWithAdapter(OWNER, server.adapter, true)).rejects.toThrow("connection lost");
    }
    await synchronizeWithAdapter(OWNER, server.adapter, true);

    expect(server.calls).toHaveLength(4);
    expect(new Set(server.calls).size).toBe(1);
    expect(server.bookmarks.size).toBe(1);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
  });

  it("an edit made after the lost response replaces the queued operation and the newer edit wins on the server", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-06-10T10:00:00.000Z"));
    const noteId = "00000000-0000-4000-8000-0000000005b1";
    await saveLocalNote(OWNER, 1, 1, "first draft", noteId);
    const server = lossyServer({ loseResponses: 1 });
    await expect(synchronizeWithAdapter(OWNER, server.adapter, true)).rejects.toThrow("connection lost");
    expect(server.notes.get(noteId)?.content).toBe("first draft");

    vi.setSystemTime(new Date("2026-06-10T10:05:00.000Z"));
    await saveLocalNote(OWNER, 1, 1, "second draft", noteId);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(1); // coalesced: the old operation is gone

    await synchronizeWithAdapter(OWNER, server.adapter, true);

    expect(server.notes.get(noteId)?.content).toBe("second draft");
    expect((await getOwnerNotes(OWNER)).find((note) => note.clientId === noteId)?.content).toBe("second draft");
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
  });

  it("a delete whose response was lost still ends as deleted on both sides", async () => {
    // Distinct, increasing times: at an equal timestamp the random operation id would decide the winner.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-06-10T10:00:00.000Z"));
    await saveLocalBookmark(OWNER, 3, 3);
    const server = lossyServer({ loseResponses: 0 });
    await synchronizeWithAdapter(OWNER, server.adapter, true);
    vi.setSystemTime(new Date("2026-06-10T10:05:00.000Z"));
    await saveLocalBookmark(OWNER, 3, 3, true);
    server.loseNext(1);

    await expect(synchronizeWithAdapter(OWNER, server.adapter, true)).rejects.toThrow("connection lost");
    expect(server.bookmarks.get("3:3")?.isDeleted).toBe(true); // committed although the device was not told
    await synchronizeWithAdapter(OWNER, server.adapter, true);

    expect((await getOwnerBookmarks(OWNER))[0]?.isDeleted).toBe(true);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
  });
});
