import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOwnerOutbox, resetOfflineDatabaseForTests, saveLocalBookmark } from "./repository";
import { BACKOFF_BASE_MS, getRetryDelayMs, resetAllSyncBackoffForTests } from "./sync-backoff";
import {
  OUTBOX_BATCH_SIZE,
  synchronizeOfflineData,
  synchronizeWithAdapter,
  type OfflineSyncAdapter,
} from "./sync";

const OWNER = "00000000-0000-4000-8000-0000000000a1";

type Operation = Parameters<OfflineSyncAdapter["apply"]>[0];

function bookmarkResult(operation: Operation) {
  if (operation.type !== "bookmark-upsert" && operation.type !== "bookmark-delete") {
    throw new Error("Expected a bookmark operation.");
  }
  return {
    kind: "bookmark" as const,
    record: {
      key: `${OWNER}:${operation.surahNumber}:${operation.ayahNumber}`,
      ownerId: OWNER,
      surahNumber: operation.surahNumber,
      ayahNumber: operation.ayahNumber,
      clientUpdatedAt: operation.changedAt,
      syncOperationId: operation.operationId,
      isDeleted: operation.type === "bookmark-delete",
    },
  };
}

async function queueBookmarks(count: number, firstAyah = 1) {
  for (let index = 0; index < count; index += 1) await saveLocalBookmark(OWNER, 2, firstAyah + index);
}

beforeEach(async () => {
  vi.stubGlobal("navigator", { onLine: true });
  resetAllSyncBackoffForTests();
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  await resetOfflineDatabaseForTests();
});

describe("batched outbox replay", () => {
  it("sends a queue larger than one batch completely, oldest first, acknowledging each operation", async () => {
    const total = OUTBOX_BATCH_SIZE * 2 + 20;
    await queueBookmarks(total);
    const expectedOrder = (await getOwnerOutbox(OWNER))
      .sort((left, right) => Date.parse(left.changedAt) - Date.parse(right.changedAt) || left.operationId.localeCompare(right.operationId))
      .map((operation) => operation.operationId);
    const applied: string[] = [];
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => OWNER,
      apply: async (operation) => {
        applied.push(operation.operationId);
        return bookmarkResult(operation);
      },
      pull: async () => ({ bookmarks: [], notes: [], progress: null }),
    };

    const result = await synchronizeWithAdapter(OWNER, adapter, true);

    expect(result).toMatchObject({ status: "synced", synced: total });
    expect(applied).toEqual(expectedOrder);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
  });

  it("picks up an edit saved while an earlier batch was in flight, in the same run", async () => {
    await queueBookmarks(OUTBOX_BATCH_SIZE + 10);
    let savedMidRun = false;
    const applied: number[] = [];
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => OWNER,
      apply: async (operation) => {
        if (!savedMidRun) {
          savedMidRun = true;
          await saveLocalBookmark(OWNER, 3, 7);
        }
        const bookmark = bookmarkResult(operation);
        applied.push(bookmark.record.surahNumber * 1000 + bookmark.record.ayahNumber);
        return bookmark;
      },
      pull: async () => ({ bookmarks: [], notes: [], progress: null }),
    };

    const result = await synchronizeWithAdapter(OWNER, adapter, true);

    expect(result).toMatchObject({ status: "synced", synced: OUTBOX_BATCH_SIZE + 11 });
    expect(applied).toContain(3007);
    expect(await getOwnerOutbox(OWNER)).toHaveLength(0);
  });

  it("keeps the failing operation and everything after it queued when a later batch fails", async () => {
    const total = OUTBOX_BATCH_SIZE * 2;
    await queueBookmarks(total);
    const failAt = OUTBOX_BATCH_SIZE + 5;
    let calls = 0;
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => OWNER,
      apply: async (operation) => {
        calls += 1;
        if (calls === failAt) throw new Error("server unavailable");
        return bookmarkResult(operation);
      },
      pull: async () => ({ bookmarks: [], notes: [], progress: null }),
    };

    await expect(synchronizeWithAdapter(OWNER, adapter, true)).rejects.toThrow("server unavailable");

    expect(await getOwnerOutbox(OWNER)).toHaveLength(total - (failAt - 1));
  });
});

describe("retry backoff through synchronizeOfflineData", () => {
  function fakeClient(options: { failAuth: () => boolean }) {
    const getUser = vi.fn(async () =>
      options.failAuth()
        ? { data: { user: null }, error: new Error("service unavailable") }
        : { data: { user: { id: OWNER } }, error: null },
    );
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
    return { client: { auth: { getUser }, from } as never, getUser };
  }

  it("refuses to retry during the delay without touching the network, then retries after it", async () => {
    let failing = true;
    const { client, getUser } = fakeClient({ failAuth: () => failing });
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);

    await expect(synchronizeOfflineData(client, OWNER)).rejects.toThrow("service unavailable");
    expect(getUser).toHaveBeenCalledTimes(1);
    const delay = getRetryDelayMs(OWNER, now);
    expect(delay).toBeGreaterThan(0);

    const refused = await synchronizeOfflineData(client, OWNER);
    expect(refused).toMatchObject({ status: "backoff", synced: 0 });
    expect(getUser).toHaveBeenCalledTimes(1);

    now += delay;
    failing = false;
    await expect(synchronizeOfflineData(client, OWNER)).resolves.toMatchObject({ status: "synced" });
    // One check before replay and one after the pull (before absent records are reconciled).
    expect(getUser).toHaveBeenCalledTimes(3);
  });

  it("starts the delay over after a success", async () => {
    let failing = true;
    const { client } = fakeClient({ failAuth: () => failing });
    let now = 5_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);

    await expect(synchronizeOfflineData(client, OWNER)).rejects.toThrow();
    now += 10 * 60_000;
    await expect(synchronizeOfflineData(client, OWNER)).rejects.toThrow();
    const grown = getRetryDelayMs(OWNER, now);

    now += 10 * 60_000;
    failing = false;
    await synchronizeOfflineData(client, OWNER);
    failing = true;
    await expect(synchronizeOfflineData(client, OWNER)).rejects.toThrow();

    expect(grown).toBeGreaterThanOrEqual(BACKOFF_BASE_MS * 2 * 0.8);
    expect(getRetryDelayMs(OWNER, now)).toBeLessThanOrEqual(BACKOFF_BASE_MS * 1.2);
  });

  it("does not let a run queued behind a failing one retry straight away", async () => {
    const { client, getUser } = fakeClient({ failAuth: () => true });
    vi.spyOn(Date, "now").mockImplementation(() => 9_000_000);

    const first = synchronizeOfflineData(client, OWNER);
    const second = synchronizeOfflineData(client, OWNER);

    await expect(first).rejects.toThrow("service unavailable");
    await expect(second).resolves.toMatchObject({ status: "backoff" });
    expect(getUser).toHaveBeenCalledTimes(1);
  });
});
