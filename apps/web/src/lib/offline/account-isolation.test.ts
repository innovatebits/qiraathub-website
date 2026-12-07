import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@qiraathub/database";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  clearOwnerOfflineData,
  getOwnerBookmarks,
  getOwnerOfflineData,
  getOwnerOutbox,
  resetOfflineDatabaseForTests,
  saveLocalBookmark,
  saveLocalNote,
  saveLocalProgress,
} from "./repository";
import { resetAllSyncBackoffForTests } from "./sync-backoff";
import { synchronizeOfflineData } from "./sync";

const USER_A = "00000000-0000-4000-8000-0000000000a1";
const USER_B = "00000000-0000-4000-8000-0000000000b1";

let uuidCounter = 0;

beforeEach(async () => {
  uuidCounter = 0;
  // Backoff state is module-level; without this a failure in one test would delay the next.
  resetAllSyncBackoffForTests();
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("crypto", {
    randomUUID: () => `00000000-0000-4000-8000-${String(++uuidCounter).padStart(12, "0")}`,
  });
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  await resetOfflineDatabaseForTests();
  vi.unstubAllGlobals();
});

function bookmarkRow(ownerId: string, surah: number, ayah: number, operationId: string) {
  return {
    user_id: ownerId,
    surah_number: surah,
    ayah_number: ayah,
    client_updated_at: new Date().toISOString(),
    sync_operation_id: operationId,
    is_deleted: false,
  };
}

/** A fake Supabase client for the "currently signed-in" session. */
function fakeClient(session: { userId: string | null; getUserError?: unknown }) {
  const rpc = vi.fn(async (name: string, args: { p_owner_id: string; p_sync_operation_id: string; p_surah_number?: number; p_ayah_number?: number }) => {
    if (name === "sync_bookmark") {
      return { data: bookmarkRow(args.p_owner_id, args.p_surah_number ?? 0, args.p_ayah_number ?? 0, args.p_sync_operation_id), error: null };
    }
    return { data: null, error: { message: "unexpected rpc" } };
  });
  const empty = { eq: () => empty, order: () => empty, limit: async () => ({ data: [], error: null }), maybeSingle: async () => ({ data: null, error: null }) };
  const client = {
    auth: {
      getUser: vi.fn(async () =>
        session.getUserError
          ? { data: { user: null }, error: session.getUserError }
          : { data: { user: session.userId ? { id: session.userId } : null }, error: null },
      ),
    },
    rpc,
    from: vi.fn(() => ({ select: () => empty })),
  };
  return { client: client as unknown as SupabaseClient<Database>, rpc, getUser: client.auth.getUser };
}

describe("offline account isolation", () => {
  it("partitions IndexedDB records and outbox entries by owner", async () => {
    await saveLocalBookmark(USER_A, 1, 1);
    await saveLocalNote(USER_A, 1, 1, "Synthetic note A");
    await saveLocalProgress(USER_A, 1, 2);
    await saveLocalBookmark(USER_B, 2, 1);

    const a = await getOwnerOfflineData(USER_A);
    const b = await getOwnerOfflineData(USER_B);

    expect(a.bookmarks.every((record) => record.ownerId === USER_A)).toBe(true);
    expect(b.bookmarks.map((record) => record.surahNumber)).toEqual([2]);
    expect(b.notes).toHaveLength(0);
    expect(b.progress ?? null).toBeNull();
    expect((await getOwnerOutbox(USER_B)).every((operation) => operation.ownerId === USER_B)).toBe(true);
    expect((await getOwnerOutbox(USER_A)).some((operation) => operation.ownerId === USER_B)).toBe(false);
  });

  it("clears only the requested owner's private state", async () => {
    await saveLocalBookmark(USER_A, 1, 1);
    await saveLocalBookmark(USER_B, 2, 1);

    await clearOwnerOfflineData(USER_A);

    expect(await getOwnerBookmarks(USER_A)).toHaveLength(0);
    expect(await getOwnerOutbox(USER_A)).toHaveLength(0);
    expect(await getOwnerBookmarks(USER_B)).toHaveLength(1);
    expect(await getOwnerOutbox(USER_B)).toHaveLength(1);
  });

  it("does not replay user A's queue after user B signs in on the same device", async () => {
    await saveLocalBookmark(USER_A, 1, 1);
    const { client, rpc } = fakeClient({ userId: USER_B });

    expect(await synchronizeOfflineData(client, USER_A)).toMatchObject({ status: "different-user", synced: 0 });

    expect(rpc).not.toHaveBeenCalled();
    expect(await getOwnerOutbox(USER_A)).toHaveLength(1);
  });

  it("pauses the queue when the session was signed out or revoked", async () => {
    await saveLocalBookmark(USER_A, 1, 1);
    const { client, rpc } = fakeClient({ userId: null });

    expect(await synchronizeOfflineData(client, USER_A)).toMatchObject({ status: "different-user", synced: 0 });

    expect(rpc).not.toHaveBeenCalled();
    expect(await getOwnerOutbox(USER_A)).toHaveLength(1);
  });

  it("keeps queued operations and rejects when session verification fails (expiry or refresh failure)", async () => {
    await saveLocalBookmark(USER_A, 1, 1);
    const { client, rpc } = fakeClient({ userId: USER_A, getUserError: new Error("JWT expired") });

    await expect(synchronizeOfflineData(client, USER_A)).rejects.toThrow("JWT expired");

    expect(rpc).not.toHaveBeenCalled();
    expect(await getOwnerOutbox(USER_A)).toHaveLength(1);
  });

  it("keeps the operation queued when the session is revoked mid-sync and the RPC rejects it", async () => {
    await saveLocalBookmark(USER_A, 1, 1);
    const { client, rpc } = fakeClient({ userId: USER_A });
    rpc.mockResolvedValueOnce({ data: null, error: { message: "Sync owner does not match the authenticated user" } });

    await expect(synchronizeOfflineData(client, USER_A)).rejects.toMatchObject({
      message: "Sync owner does not match the authenticated user",
    });

    expect(await getOwnerOutbox(USER_A)).toHaveLength(1);
  });

  it("sends the verified session owner to the RPC and acknowledges only on success", async () => {
    await saveLocalBookmark(USER_A, 1, 1);
    const { client, rpc } = fakeClient({ userId: USER_A });

    expect(await synchronizeOfflineData(client, USER_A)).toMatchObject({ status: "synced", synced: 1 });

    expect(rpc).toHaveBeenCalledOnce();
    expect(rpc.mock.calls[0]?.[1]).toMatchObject({ p_owner_id: USER_A });
    expect(await getOwnerOutbox(USER_A)).toHaveLength(0);
  });

  it("is idempotent when the same queue is replayed after a successful sync", async () => {
    await saveLocalBookmark(USER_A, 1, 1);
    const { client, rpc } = fakeClient({ userId: USER_A });

    await synchronizeOfflineData(client, USER_A);
    await synchronizeOfflineData(client, USER_A);

    expect(rpc).toHaveBeenCalledOnce();
  });
});
