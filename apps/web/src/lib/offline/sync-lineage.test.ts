import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_SUPERSEDED_OPERATIONS, PersonalSyncOperationSchema } from "@qiraathub/shared";
import {
  deleteLocalNote,
  getOwnerNotes,
  getOwnerOutbox,
  OFFLINE_DATABASE_NAME,
  resetOfflineDatabaseForTests,
  saveLocalBookmark,
  saveLocalNote,
  saveLocalProgress,
  storeRemoteBookmark,
  storeRemoteNote,
} from "./repository";
import { resetAllSyncBackoffForTests } from "./sync-backoff";
import { resetLineageSupportForTests, synchronizeOfflineData, synchronizeWithAdapter, type OfflineSyncAdapter } from "./sync";

const OWNER = "00000000-0000-4000-8000-0000000006a1";
const SERVER_VERSION = "00000000-0000-4000-8000-00000000f001";

beforeEach(async () => {
  vi.stubGlobal("navigator", { onLine: true });
  resetAllSyncBackoffForTests();
  resetLineageSupportForTests();
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  await resetOfflineDatabaseForTests();
});

function serverBookmark(surah: number, ayah: number, syncOperationId = SERVER_VERSION) {
  return {
    key: `${OWNER}:${surah}:${ayah}`,
    ownerId: OWNER,
    surahNumber: surah,
    ayahNumber: ayah,
    clientUpdatedAt: "2026-01-01T00:00:00.000Z",
    syncOperationId,
    isDeleted: false,
  };
}

function serverNote(clientId: string, syncOperationId = SERVER_VERSION) {
  return {
    key: `${OWNER}:${clientId}`,
    ownerId: OWNER,
    clientId,
    surahNumber: 2,
    ayahNumber: 3,
    content: "on the server",
    clientUpdatedAt: "2026-01-01T00:00:00.000Z",
    syncOperationId,
    isDeleted: false,
  };
}

async function onlyOperation() {
  const outbox = await getOwnerOutbox(OWNER);
  expect(outbox).toHaveLength(1);
  return outbox[0] as (typeof outbox)[number] & { baseOperationId?: string; supersedes?: string[] };
}

describe("lineage of queued edits (ADR-020, step 1)", () => {
  it("a create has no base and supersedes nothing", async () => {
    await saveLocalBookmark(OWNER, 1, 1);

    const operation = await onlyOperation();

    expect(operation.baseOperationId).toBeUndefined();
    expect(operation.supersedes).toBeUndefined();
  });

  it("an edit of a record the server holds is based on that server version", async () => {
    await storeRemoteBookmark(serverBookmark(1, 1));

    await saveLocalBookmark(OWNER, 1, 1, true);

    const operation = await onlyOperation();
    expect(operation.baseOperationId).toBe(SERVER_VERSION);
    expect(operation.supersedes).toBeUndefined();
  });

  it("a second edit replaces the queued one, keeps the oldest base and records what it replaced", async () => {
    const clientId = "00000000-0000-4000-8000-0000000006b1";
    await storeRemoteNote(serverNote(clientId));
    await saveLocalNote(OWNER, 2, 3, "first edit", clientId);
    const first = await onlyOperation();

    await saveLocalNote(OWNER, 2, 3, "second edit", clientId);

    const second = await onlyOperation();
    expect(second.operationId).not.toBe(first.operationId);
    expect(second.baseOperationId).toBe(SERVER_VERSION);
    expect(second.supersedes).toEqual([first.operationId]);
  });

  it("a chain of edits accumulates the replaced ids in order and still has one base", async () => {
    await storeRemoteBookmark(serverBookmark(3, 3));
    const ids: string[] = [];
    for (let edit = 0; edit < 3; edit += 1) {
      await saveLocalBookmark(OWNER, 3, 3, edit % 2 === 0);
      ids.push((await onlyOperation()).operationId);
    }

    const last = await onlyOperation();

    expect(last.baseOperationId).toBe(SERVER_VERSION);
    expect(last.supersedes).toEqual([ids[0], ids[1]]);
  });

  it("an edit of a record that was only ever created offline has no base but still records what it replaced", async () => {
    await saveLocalBookmark(OWNER, 4, 4);
    const created = await onlyOperation();

    await saveLocalBookmark(OWNER, 4, 4, true);

    const edited = await onlyOperation();
    expect(edited.baseOperationId).toBeUndefined();
    expect(edited.supersedes).toEqual([created.operationId]);
  });

  it("deleting a note the server holds is based on the server version", async () => {
    const clientId = "00000000-0000-4000-8000-0000000006b2";
    await storeRemoteNote(serverNote(clientId));
    const [record] = await getOwnerNotes(OWNER);

    await deleteLocalNote(record as NonNullable<typeof record>);

    expect((await onlyOperation()).baseOperationId).toBe(SERVER_VERSION);
  });

  it("caps the replaced ids at the most recent ones, never losing the base", async () => {
    await storeRemoteBookmark(serverBookmark(5, 5));
    for (let edit = 0; edit < MAX_SUPERSEDED_OPERATIONS + 10; edit += 1) await saveLocalBookmark(OWNER, 5, 5, edit % 2 === 0);

    const last = await onlyOperation();

    expect(last.baseOperationId).toBe(SERVER_VERSION);
    expect(last.supersedes).toHaveLength(MAX_SUPERSEDED_OPERATIONS);
    expect(PersonalSyncOperationSchema.safeParse(Object.fromEntries(Object.entries(last).filter(([key]) => key !== "recordKey"))).success).toBe(true);
  });

  it("an operation queued before lineage existed stays without a base when edited again", async () => {
    await storeRemoteBookmark(serverBookmark(6, 6));
    await saveLocalBookmark(OWNER, 6, 6, true);
    const legacy = await onlyOperation();
    await stripLineage();

    await saveLocalBookmark(OWNER, 6, 6);

    const edited = await onlyOperation();
    expect(edited.baseOperationId).toBeUndefined();
    expect(edited.supersedes).toEqual([legacy.operationId]);
  });

  it("two saves racing keep one operation and one base", async () => {
    await storeRemoteBookmark(serverBookmark(7, 7));

    await Promise.all([saveLocalBookmark(OWNER, 7, 7, true), saveLocalBookmark(OWNER, 7, 7, false)]);

    const operation = await onlyOperation();
    expect(operation.baseOperationId).toBe(SERVER_VERSION);
    expect(operation.supersedes).toHaveLength(1);
  });

  it("reading progress carries no lineage", async () => {
    await saveLocalProgress(OWNER, 1, 1);
    await saveLocalProgress(OWNER, 2, 2);

    const operation = await onlyOperation();

    expect(operation).not.toHaveProperty("baseOperationId");
    expect(operation).not.toHaveProperty("supersedes");
  });

  it("after the server acknowledges an edit, the next edit is based on the version the server returned", async () => {
    await saveLocalBookmark(OWNER, 8, 8);
    const acknowledgedId = "00000000-0000-4000-8000-00000000f002";
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => OWNER,
      apply: async (operation) => {
        if (operation.type !== "bookmark-upsert") throw new Error("unexpected");
        return { kind: "bookmark", record: serverBookmark(8, 8, acknowledgedId) };
      },
      pull: async () => ({ bookmarks: [serverBookmark(8, 8, acknowledgedId)], notes: [], progress: null }),
    };
    await synchronizeWithAdapter(OWNER, adapter, true);

    await saveLocalBookmark(OWNER, 8, 8, true);

    expect((await onlyOperation()).baseOperationId).toBe(acknowledgedId);
  });
});

/** Removes the lineage fields from every queued operation, standing in for an operation queued by an older build. */
async function stripLineage() {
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
      for (const operation of all.result) {
        store.put(
          Object.fromEntries(Object.entries(operation).filter(([key]) => key !== "baseOperationId" && key !== "supersedes")),
        );
      }
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

describe("sending lineage to the RPCs", () => {
  const bookmarkRow = (operationId: string) => ({
    surah_number: 1,
    ayah_number: 1,
    client_updated_at: "2026-06-01T00:00:00.000Z",
    sync_operation_id: operationId,
    is_deleted: true,
  });

  function fakeClient(rpc: ReturnType<typeof vi.fn>) {
    const from = () => {
      const api = {
        select: () => api,
        eq: () => api,
        order: () => api,
        limit: () => api,
        gt: () => api,
        maybeSingle: () => Promise.resolve({ data: null, error: null }),
        then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve),
      };
      return api;
    };
    return { auth: { getUser: async () => ({ data: { user: { id: OWNER } }, error: null }) }, from, rpc } as never;
  }

  async function queueServerBookmarkEdit() {
    await storeRemoteBookmark(serverBookmark(1, 1));
    await saveLocalBookmark(OWNER, 1, 1, true);
    return (await onlyOperation()).operationId;
  }

  it("names the base and the replaced operations in the call", async () => {
    const operationId = await queueServerBookmarkEdit();
    await saveLocalBookmark(OWNER, 1, 1);
    const rpc = vi.fn(async (_name: string, args: Record<string, unknown>) => ({
      data: bookmarkRow(args.p_sync_operation_id as string),
      error: null,
    }));

    await synchronizeOfflineData(fakeClient(rpc), OWNER);

    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls[0]?.[1]).toMatchObject({ p_base_operation_id: SERVER_VERSION, p_supersedes: [operationId] });
  });

  it("falls back to the old call once when the database does not know the new parameters, then stops sending them", async () => {
    await queueServerBookmarkEdit();
    const rpc = vi.fn(async (_name: string, args: Record<string, unknown>) =>
      "p_base_operation_id" in args
        ? { data: null, error: { code: "PGRST202", message: "Could not find the function" } }
        : { data: bookmarkRow(args.p_sync_operation_id as string), error: null },
    );

    await synchronizeOfflineData(fakeClient(rpc), OWNER);

    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[1]?.[1]).not.toHaveProperty("p_base_operation_id");
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);

    await storeRemoteBookmark(serverBookmark(1, 1));
    await saveLocalBookmark(OWNER, 1, 1, false);
    rpc.mockClear();
    await synchronizeOfflineData(fakeClient(rpc), OWNER);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls[0]?.[1]).not.toHaveProperty("p_base_operation_id");
  });

  it("does not fall back on any other error", async () => {
    await queueServerBookmarkEdit();
    const rpc = vi.fn(async () => ({ data: null, error: { code: "57014", message: "canceling statement due to statement timeout" } }));

    await expect(synchronizeOfflineData(fakeClient(rpc), OWNER)).rejects.toMatchObject({ code: "57014" });

    expect(rpc).toHaveBeenCalledTimes(1);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(1);
  });

  it("sends no lineage parameters for a create", async () => {
    await saveLocalBookmark(OWNER, 1, 1);
    const rpc = vi.fn(async (_name: string, args: Record<string, unknown>) => ({
      data: bookmarkRow(args.p_sync_operation_id as string),
      error: null,
    }));

    await synchronizeOfflineData(fakeClient(rpc), OWNER);

    expect(rpc.mock.calls[0]?.[1]).not.toHaveProperty("p_base_operation_id");
    expect(rpc.mock.calls[0]?.[1]).not.toHaveProperty("p_supersedes");
  });
});
