import "fake-indexeddb/auto";
import type { PersonalSyncOperation } from "@qiraathub/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getOwnerNotes,
  getOwnerOutbox,
  resetOfflineDatabaseForTests,
  resolveNoteConflict,
  saveLocalNote as saveLocalNoteNow,
  deleteLocalNote as deleteLocalNoteNow,
  type NoteOperation,
  type OfflineNoteRecord,
} from "./repository";
import { isNoteConflict, synchronizeWithAdapter, type OfflineSyncAdapter } from "./sync";

/**
 * ADR-020 step 2: a note edit the server did not apply because another device changed the note is settled by keeping
 * both versions. The fake server below applies the same rule as `sync_note` in
 * supabase/migrations/20261210000000_sync_note_conflict.sql (pgTAP covers the SQL itself), so the client is tested
 * against the contract rather than against canned answers.
 */
const OWNER = "00000000-0000-4000-8000-0000000000a1";
const NOTE = "00000000-0000-4000-8000-0000000000c1";

// Every save gets a later timestamp than the one before. With the real clock two saves in the same millisecond tie and
// the server's newest-wins rule then picks by random operation id, which made the lost-reply test fail now and then.
beforeEach(async () => {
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

function deleteLocalNote(...args: Parameters<typeof deleteLocalNoteNow>) {
  vi.setSystemTime(Date.now() + 1_000);
  return deleteLocalNoteNow(...args);
}

class FakeServer {
  notes = new Map<string, OfflineNoteRecord>();
  applied: PersonalSyncOperation[] = [];
  /** Runs once while an operation is being applied, to model the user editing during a sync. */
  duringApply: (() => Promise<unknown>) | undefined;

  adapter(): OfflineSyncAdapter {
    return {
      getAuthenticatedUserId: async () => OWNER,
      apply: async (operation) => {
        this.applied.push(operation);
        if (operation.type !== "note-upsert" && operation.type !== "note-delete") throw new Error("notes only");
        const hook = this.duringApply;
        this.duringApply = undefined;
        if (hook) await hook();
        return { kind: "note", record: this.applyNote(operation) };
      },
      pull: async () => ({ bookmarks: [], notes: [...this.notes.values()], progress: null }),
    };
  }

  private applyNote(operation: NoteOperation): OfflineNoteRecord {
    const current = this.notes.get(operation.clientId);
    const known = [operation.operationId, operation.baseOperationId, ...(operation.supersedes ?? [])];
    if (operation.baseOperationId && current && !known.includes(current.syncOperationId)) return current;
    const incoming: OfflineNoteRecord = {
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
    if (current && !(`${current.clientUpdatedAt}${current.syncOperationId}` < `${incoming.clientUpdatedAt}${incoming.syncOperationId}`)) {
      return current;
    }
    this.notes.set(operation.clientId, incoming);
    return incoming;
  }

  /** Another device saves the note: a new version that the first device has not seen. */
  otherDeviceSaves(content: string, isDeleted = false) {
    const current = this.notes.get(NOTE);
    if (!current) throw new Error("note is not on the server yet");
    const next: OfflineNoteRecord = {
      ...current,
      content,
      isDeleted,
      clientUpdatedAt: new Date(Date.now() + 60_000).toISOString(),
      syncOperationId: crypto.randomUUID(),
    };
    this.notes.set(NOTE, next);
    return next;
  }
}

async function syncedNote(server: FakeServer, content = "v1") {
  await saveLocalNote(OWNER, 1, 1, content, NOTE);
  await synchronizeWithAdapter(OWNER, server.adapter(), true);
  expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
}

const byContent = (notes: OfflineNoteRecord[]) => Object.fromEntries(notes.map((record) => [record.content, record]));

describe("a conflicting note edit keeps both versions", () => {
  it("keeps the other device's version under the original id and the device's text as a new synced note", async () => {
    const server = new FakeServer();
    await syncedNote(server);
    await saveLocalNote(OWNER, 1, 1, "mine", NOTE);
    server.otherDeviceSaves("theirs");

    await synchronizeWithAdapter(OWNER, server.adapter(), true);

    const local = byContent(await getOwnerNotes(OWNER));
    expect(Object.keys(local).sort()).toEqual(["mine", "theirs"]);
    expect(local.theirs?.clientId).toBe(NOTE);
    expect(local.mine?.clientId).not.toBe(NOTE);
    expect(local.mine?.surahNumber).toBe(1);
    expect(local.mine?.ayahNumber).toBe(1);

    // The copy reached the server as an ordinary create and nothing is left queued.
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
    expect(server.notes.get(NOTE)?.content).toBe("theirs");
    expect(server.notes.get(local.mine!.clientId)?.content).toBe("mine");
    const copyOperation = server.applied.at(-1);
    expect(copyOperation).toMatchObject({ type: "note-upsert", content: "mine" });
    expect(copyOperation).not.toHaveProperty("baseOperationId");
  });

  it("keeps the other device's version when it is a deletion, and still saves the device's text", async () => {
    const server = new FakeServer();
    await syncedNote(server);
    await saveLocalNote(OWNER, 1, 1, "mine", NOTE);
    server.otherDeviceSaves("Deleted note", true);

    await synchronizeWithAdapter(OWNER, server.adapter(), true);

    const notes = await getOwnerNotes(OWNER);
    expect(notes.find((record) => record.clientId === NOTE)?.isDeleted).toBe(true);
    expect(notes.find((record) => record.content === "mine" && !record.isDeleted)).toBeDefined();
  });

  it("does not apply a delete over another device's edit: the server version stays and nothing is copied", async () => {
    const server = new FakeServer();
    await syncedNote(server);
    await deleteLocalNote((await getOwnerNotes(OWNER))[0]!);
    server.otherDeviceSaves("theirs");

    await synchronizeWithAdapter(OWNER, server.adapter(), true);

    const notes = await getOwnerNotes(OWNER);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ clientId: NOTE, content: "theirs", isDeleted: false });
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
  });

  it("is not a conflict when only this device changed the note, even over several edits", async () => {
    const server = new FakeServer();
    await syncedNote(server);
    await saveLocalNote(OWNER, 1, 1, "second", NOTE);
    await saveLocalNote(OWNER, 1, 1, "third", NOTE);

    await synchronizeWithAdapter(OWNER, server.adapter(), true);

    const notes = await getOwnerNotes(OWNER);
    expect(notes).toHaveLength(1);
    expect(notes[0]?.content).toBe("third");
    expect(server.notes.get(NOTE)?.content).toBe("third");
  });

  it("is not a conflict when an earlier operation of this device was applied but its reply was lost", async () => {
    const server = new FakeServer();
    await syncedNote(server);
    await saveLocalNote(OWNER, 1, 1, "second", NOTE);
    const firstOperation = (await getOwnerOutbox(OWNER))[0]!;
    // The server applied the first edit, the device never heard back, and the device then edited again.
    await synchronizeWithAdapter(
      OWNER,
      {
        ...server.adapter(),
        apply: async (operation) => {
          await server.adapter().apply(operation);
          throw new Error("response lost");
        },
      },
      true,
    ).catch(() => undefined);
    expect(server.notes.get(NOTE)?.syncOperationId).toBe(firstOperation.operationId);
    await saveLocalNote(OWNER, 1, 1, "third", NOTE);

    await synchronizeWithAdapter(OWNER, server.adapter(), true);

    expect((await getOwnerNotes(OWNER)).map((record) => record.content)).toEqual(["third"]);
    expect(server.notes.get(NOTE)?.content).toBe("third");
  });

  it("settles a conflict that arises after several offline edits, keeping the last text", async () => {
    const server = new FakeServer();
    await syncedNote(server);
    await saveLocalNote(OWNER, 1, 1, "second", NOTE);
    await saveLocalNote(OWNER, 1, 1, "third", NOTE);
    server.otherDeviceSaves("theirs");

    await synchronizeWithAdapter(OWNER, server.adapter(), true);

    expect(Object.keys(byContent(await getOwnerNotes(OWNER))).sort()).toEqual(["theirs", "third"]);
  });

  it("keeps the edit as a new note when the other device deleted the note", async () => {
    const server = new FakeServer();
    await syncedNote(server);
    await saveLocalNote(OWNER, 1, 1, "mine", NOTE);
    server.otherDeviceSaves("Deleted note", true);

    await synchronizeWithAdapter(OWNER, server.adapter(), true);

    const visible = (await getOwnerNotes(OWNER)).filter((record) => !record.isDeleted);
    expect(visible.map((record) => record.content)).toEqual(["mine"]);
    expect(visible[0]?.clientId).not.toBe(NOTE);
  });

  it("does nothing for a note that was never synced (no base), keeping today's newest-wins behavior", async () => {
    const server = new FakeServer();
    server.notes.set(NOTE, {
      key: `${OWNER}:${NOTE}`,
      ownerId: OWNER,
      clientId: NOTE,
      surahNumber: 1,
      ayahNumber: 1,
      content: "elsewhere",
      clientUpdatedAt: "2000-01-01T00:00:00.000Z",
      syncOperationId: crypto.randomUUID(),
      isDeleted: false,
    });
    await saveLocalNote(OWNER, 1, 1, "created offline", NOTE);

    await synchronizeWithAdapter(OWNER, server.adapter(), true);

    expect((await getOwnerNotes(OWNER)).map((record) => record.content)).toEqual(["created offline"]);
  });

  it("leaves an operation alone when the user edited the note again while it was being applied", async () => {
    const server = new FakeServer();
    await syncedNote(server);
    await saveLocalNote(OWNER, 1, 1, "mine", NOTE);
    server.otherDeviceSaves("theirs");
    server.duringApply = () => saveLocalNote(OWNER, 1, 1, "mine, edited again", NOTE);

    await synchronizeWithAdapter(OWNER, server.adapter(), true);

    // The in-flight answer was for a replaced operation: the newer edit is the one that conflicts, once, and is kept.
    const contents = (await getOwnerNotes(OWNER)).map((record) => record.content).sort();
    expect(contents).toEqual(["mine, edited again", "theirs"]);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
  });
});

describe("resolveNoteConflict", () => {
  it("reports that nothing was done when the operation is no longer queued", async () => {
    const server = new FakeServer();
    await syncedNote(server);
    await saveLocalNote(OWNER, 1, 1, "mine", NOTE);
    const stale = (await getOwnerOutbox(OWNER))[0] as unknown as NoteOperation;
    await saveLocalNote(OWNER, 1, 1, "newer", NOTE);
    const theirs = server.otherDeviceSaves("theirs");

    const result = await resolveNoteConflict(stale, theirs);

    expect(result).toEqual({ outcome: "already-replaced" });
    expect((await getOwnerNotes(OWNER)).map((record) => record.content)).toEqual(["newer"]);
  });
});

describe("isNoteConflict", () => {
  const base = crypto.randomUUID();
  const earlier = crypto.randomUUID();
  const operation = {
    type: "note-upsert",
    operationId: crypto.randomUUID(),
    ownerId: OWNER,
    changedAt: "2026-01-01T00:00:00.000Z",
    clientId: NOTE,
    surahNumber: 1,
    ayahNumber: 1,
    content: "x",
    baseOperationId: base,
    supersedes: [earlier],
  } satisfies PersonalSyncOperation;

  it("is false for the edit itself, its base and the operations it replaced", () => {
    expect(isNoteConflict(operation, { syncOperationId: operation.operationId })).toBe(false);
    expect(isNoteConflict(operation, { syncOperationId: base })).toBe(false);
    expect(isNoteConflict(operation, { syncOperationId: earlier })).toBe(false);
  });

  it("is true for any other version", () => {
    expect(isNoteConflict(operation, { syncOperationId: crypto.randomUUID() })).toBe(true);
  });

  it("is false without a base, and for bookmarks and progress", () => {
    const withoutBase = Object.fromEntries(Object.entries(operation).filter(([key]) => key !== "baseOperationId")) as PersonalSyncOperation;
    expect(isNoteConflict(withoutBase, { syncOperationId: crypto.randomUUID() })).toBe(false);
    expect(
      isNoteConflict(
        { type: "bookmark-upsert", operationId: crypto.randomUUID(), ownerId: OWNER, changedAt: operation.changedAt, surahNumber: 1, ayahNumber: 1, baseOperationId: base },
        { syncOperationId: crypto.randomUUID() },
      ),
    ).toBe(false);
  });
});
