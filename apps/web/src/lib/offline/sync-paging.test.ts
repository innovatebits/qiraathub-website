import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getOwnerOfflineData, resetOfflineDatabaseForTests } from "./repository";
import {
  MAX_PULL_PAGES,
  PULL_PAGE_SIZE,
  pullAllPages,
  pullRemoteChanges,
  synchronizeWithAdapter,
  type OfflineSyncAdapter,
} from "./sync";

const OWNER = "00000000-0000-4000-8000-0000000000a1";
const OTHER = "00000000-0000-4000-8000-0000000000b2";

type FakeClient = Parameters<typeof pullRemoteChanges>[0];
type Row = Record<string, unknown> & { id: string; user_id: string };

function uuid(prefix: string, index: number) {
  return `${prefix}-4000-8000-${String(index).padStart(12, "0")}`;
}

function bookmarkRow(index: number, userId = OWNER): Row {
  return {
    id: uuid("00000001", index),
    user_id: userId,
    surah_number: Math.floor(index / 286) + 1,
    ayah_number: (index % 286) + 1,
    client_updated_at: "2026-12-01T00:00:00.000Z",
    sync_operation_id: uuid("00000002", index),
    is_deleted: false,
  };
}

function noteRow(index: number, userId = OWNER): Row {
  return {
    id: uuid("00000003", index),
    user_id: userId,
    client_id: uuid("00000004", index),
    surah_number: Math.floor(index / 286) + 1,
    ayah_number: (index % 286) + 1,
    content: `note ${index}`,
    client_updated_at: "2026-12-01T00:00:00.000Z",
    sync_operation_id: uuid("00000005", index),
    is_deleted: false,
  };
}

interface FakeOptions {
  /** Simulates a server-side cap on rows per response, below the requested limit. */
  maxRows?: number;
  /** Simulates a server that ignores the cursor and returns the first page forever. */
  ignoreCursor?: boolean;
  /** Fails the request for this table on this zero-based page number. */
  failOnPage?: { table: string; page: number };
}

function fakeClient(tables: Record<string, Row[]>, options: FakeOptions = {}) {
  const requests: Array<{ table: string; after: string | null; limit: number }> = [];

  const from = (table: string) => {
    const query = { owner: "" as string, after: null as string | null, limit: Number.POSITIVE_INFINITY };
    const run = () => {
      const pageNumber = requests.filter((request) => request.table === table).length;
      requests.push({ table, after: query.after, limit: query.limit });
      if (options.failOnPage?.table === table && options.failOnPage.page === pageNumber) {
        return { data: null, error: { message: "simulated network failure" } };
      }
      const cap = Math.min(query.limit, options.maxRows ?? Number.POSITIVE_INFINITY);
      const rows = (tables[table] ?? [])
        .filter((row) => row.user_id === query.owner)
        .sort((left, right) => left.id.localeCompare(right.id))
        .filter((row) => options.ignoreCursor || query.after === null || row.id > query.after)
        .slice(0, cap);
      return { data: rows, error: null };
    };
    const api = {
      select: () => api,
      eq: (_column: string, value: string) => {
        query.owner = value;
        return api;
      },
      order: () => api,
      limit: (value: number) => {
        query.limit = value;
        return api;
      },
      gt: (_column: string, value: string) => {
        query.after = value;
        return api;
      },
      maybeSingle: () => Promise.resolve({ data: null, error: null }),
      then: (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) =>
        Promise.resolve(run()).then(resolve, reject),
    };
    return api;
  };

  return { client: { from } as unknown as FakeClient, requests };
}

beforeEach(async () => {
  await resetOfflineDatabaseForTests();
});

afterEach(async () => {
  await resetOfflineDatabaseForTests();
});

describe("paged remote pull", () => {
  it("returns every row exactly once across pages, in key order, beyond the old 1,000-row limit", async () => {
    const bookmarks = Array.from({ length: 2350 }, (_, index) => bookmarkRow(index));
    const { client, requests } = fakeClient({ bookmarks, user_notes: [] });

    const snapshot = await pullRemoteChanges(client, OWNER);

    expect(snapshot.bookmarks).toHaveLength(2350);
    expect(new Set(snapshot.bookmarks.map((record) => record.key)).size).toBe(2350);
    const bookmarkRequests = requests.filter((request) => request.table === "bookmarks");
    // 4 full pages of 500, one of 350, then the empty page that proves the end.
    expect(bookmarkRequests).toHaveLength(6);
    expect(bookmarkRequests.every((request) => request.limit === PULL_PAGE_SIZE)).toBe(true);
    expect(bookmarkRequests[0]?.after).toBeNull();
    expect(bookmarkRequests[1]?.after).toBe(bookmarks[499]?.id);
  });

  it("pages bookmarks and notes independently and returns both complete", async () => {
    const { client } = fakeClient({
      bookmarks: Array.from({ length: 1300 }, (_, index) => bookmarkRow(index)),
      user_notes: Array.from({ length: 1100 }, (_, index) => noteRow(index)),
    });

    const snapshot = await pullRemoteChanges(client, OWNER);

    expect(snapshot.bookmarks).toHaveLength(1300);
    expect(snapshot.notes).toHaveLength(1100);
  });

  it("handles an exact multiple of the page size without duplicates or gaps", async () => {
    const { client } = fakeClient({
      bookmarks: Array.from({ length: PULL_PAGE_SIZE * 2 }, (_, index) => bookmarkRow(index)),
      user_notes: [],
    });

    const snapshot = await pullRemoteChanges(client, OWNER);

    expect(snapshot.bookmarks).toHaveLength(PULL_PAGE_SIZE * 2);
    expect(new Set(snapshot.bookmarks.map((record) => record.key)).size).toBe(PULL_PAGE_SIZE * 2);
  });

  it("is not fooled by a server row cap below the page size", async () => {
    const { client } = fakeClient(
      { bookmarks: Array.from({ length: 450 }, (_, index) => bookmarkRow(index)), user_notes: [] },
      { maxRows: 100 },
    );

    const snapshot = await pullRemoteChanges(client, OWNER);

    expect(snapshot.bookmarks).toHaveLength(450);
  });

  it("returns only the requested owner's rows", async () => {
    const { client } = fakeClient({
      bookmarks: [...Array.from({ length: 30 }, (_, index) => bookmarkRow(index)), ...Array.from({ length: 40 }, (_, index) => bookmarkRow(1000 + index, OTHER))],
      user_notes: [],
    });

    const snapshot = await pullRemoteChanges(client, OWNER);

    expect(snapshot.bookmarks).toHaveLength(30);
    expect(snapshot.bookmarks.every((record) => record.ownerId === OWNER)).toBe(true);
  });

  it("never returns a partial snapshot when a later page fails", async () => {
    const { client } = fakeClient(
      { bookmarks: Array.from({ length: 1200 }, (_, index) => bookmarkRow(index)), user_notes: [] },
      { failOnPage: { table: "bookmarks", page: 2 } },
    );

    await expect(pullRemoteChanges(client, OWNER)).rejects.toMatchObject({ message: "simulated network failure" });
  });

  it("fails instead of looping forever when the cursor is ignored", async () => {
    const { client, requests } = fakeClient(
      { bookmarks: Array.from({ length: 800 }, (_, index) => bookmarkRow(index)), user_notes: [] },
      { ignoreCursor: true },
    );

    await expect(pullRemoteChanges(client, OWNER)).rejects.toThrow("page limit");
    expect(requests.filter((request) => request.table === "bookmarks")).toHaveLength(MAX_PULL_PAGES);
  });

  it("stops on an empty first page without any extra requests", async () => {
    const calls: Array<string | null> = [];

    const rows = await pullAllPages<{ id: string }>(async (afterId) => {
      calls.push(afterId);
      return { data: [], error: null };
    });

    expect(rows).toEqual([]);
    expect(calls).toEqual([null]);
  });
});

describe("synchronization with a large remote snapshot", () => {
  it("stores every remote record locally across pages, keeping exact counts", async () => {
    const { client } = fakeClient({
      bookmarks: Array.from({ length: 1300 }, (_, index) => bookmarkRow(index)),
      user_notes: Array.from({ length: 1100 }, (_, index) => noteRow(index)),
    });
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => OWNER,
      apply: async () => {
        throw new Error("No operations are queued in this scenario.");
      },
      pull: (ownerId) => pullRemoteChanges(client, ownerId),
    };

    expect(await synchronizeWithAdapter(OWNER, adapter, true)).toMatchObject({ status: "synced", synced: 0 });

    const local = await getOwnerOfflineData(OWNER);
    expect(local.bookmarks).toHaveLength(1300);
    expect(local.notes).toHaveLength(1100);
  }, 30_000);

  it("leaves local data untouched when the pull fails part-way", async () => {
    const { client } = fakeClient(
      {
        bookmarks: Array.from({ length: 1300 }, (_, index) => bookmarkRow(index)),
        user_notes: Array.from({ length: 1100 }, (_, index) => noteRow(index)),
      },
      { failOnPage: { table: "user_notes", page: 1 } },
    );
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => OWNER,
      apply: async () => {
        throw new Error("No operations are queued in this scenario.");
      },
      pull: (ownerId) => pullRemoteChanges(client, ownerId),
    };

    await expect(synchronizeWithAdapter(OWNER, adapter, true)).rejects.toMatchObject({
      message: "simulated network failure",
    });

    const local = await getOwnerOfflineData(OWNER);
    expect(local.bookmarks).toHaveLength(0);
    expect(local.notes).toHaveLength(0);
  }, 30_000);
});
