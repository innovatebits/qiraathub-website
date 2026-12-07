import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetOfflineDatabaseForTests, saveLocalBookmark } from "./repository";
import { runExclusivelyForOwner } from "./sync-lock";
import { synchronizeWithAdapter, type OfflineSyncAdapter } from "./sync";

const OWNER_A = "00000000-0000-4000-8000-0000000000a1";
const OWNER_B = "00000000-0000-4000-8000-0000000000b2";

/** Minimal Web Locks stand-in: exclusive, FIFO per name, released when the callback settles. */
function installFakeLocks() {
  const tails = new Map<string, Promise<unknown>>();
  const request = vi.fn(<T>(name: string, callback: () => Promise<T>) => {
    const previous = tails.get(name) ?? Promise.resolve();
    const run = previous.then(callback, callback);
    tails.set(name, run.catch(() => undefined));
    return run;
  });
  vi.stubGlobal("navigator", { ...globalThis.navigator, onLine: true, locks: { request } });
  return request;
}

function deferred() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function trackedTask(events: string[], label: string, gate?: Promise<void>, fail = false) {
  return async () => {
    events.push(`start:${label}`);
    if (gate) await gate;
    events.push(`end:${label}`);
    if (fail) throw new Error(`boom:${label}`);
    return label;
  };
}

describe.each([
  ["Web Locks API", true],
  ["in-memory fallback (no navigator.locks)", false],
])("per-owner exclusion via %s", (_name, withLocks) => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    if (withLocks) installFakeLocks();
    else vi.stubGlobal("navigator", { onLine: true });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("runs tasks for one owner one at a time, in arrival order", async () => {
    const events: string[] = [];
    const gate = deferred();

    const first = runExclusivelyForOwner(OWNER_A, trackedTask(events, "1", gate.promise));
    const second = runExclusivelyForOwner(OWNER_A, trackedTask(events, "2"));
    await tick();
    expect(events).toEqual(["start:1"]);

    gate.release();
    await expect(Promise.all([first, second])).resolves.toEqual(["1", "2"]);
    expect(events).toEqual(["start:1", "end:1", "start:2", "end:2"]);
  });

  it("does not make one owner wait for another", async () => {
    const events: string[] = [];
    const gate = deferred();

    const a = runExclusivelyForOwner(OWNER_A, trackedTask(events, "a", gate.promise));
    const b = runExclusivelyForOwner(OWNER_B, trackedTask(events, "b"));
    await b;
    expect(events).toContain("end:b");
    expect(events).not.toContain("end:a");

    gate.release();
    await a;
  });

  it("releases the lock when a task fails, so the next task still runs", async () => {
    const events: string[] = [];

    const failing = runExclusivelyForOwner(OWNER_A, trackedTask(events, "bad", undefined, true));
    const next = runExclusivelyForOwner(OWNER_A, trackedTask(events, "good"));

    await expect(failing).rejects.toThrow("boom:bad");
    await expect(next).resolves.toBe("good");
  });
});

it("requests a lock named for the owner, so owners are isolated", async () => {
  const request = installFakeLocks();
  try {
    await runExclusivelyForOwner(OWNER_A, async () => "x");
    await runExclusivelyForOwner(OWNER_B, async () => "y");
    expect(request.mock.calls.map((call) => call[0])).toEqual([
      `personal-sync:${OWNER_A}`,
      `personal-sync:${OWNER_B}`,
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});

describe("synchronizeWithAdapter concurrency", () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    vi.stubGlobal("navigator", { onLine: true });
    await resetOfflineDatabaseForTests();
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    await resetOfflineDatabaseForTests();
  });

  function countingAdapter(ownerId: string) {
    const state = { active: 0, maxActive: 0, pulls: 0, applied: [] as string[] };
    const gate = deferred();
    const adapter: OfflineSyncAdapter = {
      getAuthenticatedUserId: async () => ownerId,
      apply: async (operation) => {
        state.active += 1;
        state.maxActive = Math.max(state.maxActive, state.active);
        state.applied.push(operation.operationId);
        await gate.promise;
        state.active -= 1;
        if (operation.type !== "bookmark-upsert" && operation.type !== "bookmark-delete") {
          throw new Error("Expected a bookmark operation.");
        }
        return {
          kind: "bookmark" as const,
          record: {
            key: `${ownerId}:${operation.surahNumber}:${operation.ayahNumber}`,
            ownerId,
            surahNumber: operation.surahNumber,
            ayahNumber: operation.ayahNumber,
            clientUpdatedAt: operation.changedAt,
            syncOperationId: operation.operationId,
            isDeleted: operation.type === "bookmark-delete",
          },
        };
      },
      pull: async () => {
        state.pulls += 1;
        return { bookmarks: [], notes: [], progress: null };
      },
    };
    return { adapter, state, gate };
  }

  it("never lets two runs for the same owner overlap", async () => {
    await saveLocalBookmark(OWNER_A, 1, 1);
    const { adapter, state, gate } = countingAdapter(OWNER_A);

    const runs = [
      synchronizeWithAdapter(OWNER_A, adapter, true),
      synchronizeWithAdapter(OWNER_A, adapter, true),
      synchronizeWithAdapter(OWNER_A, adapter, true),
    ];
    await tick();
    gate.release();
    const results = await Promise.all(runs);

    expect(state.maxActive).toBe(1);
    // The operation is sent once; the later runs find the outbox already acknowledged.
    expect(state.applied).toHaveLength(1);
    expect(results.map((result) => result.status)).toEqual(["synced", "synced", "synced"]);
    expect(results.map((result) => result.synced)).toEqual([1, 0, 0]);
    expect(state.pulls).toBe(3);
  });

  it("sends an edit saved while an earlier run was in flight", async () => {
    await saveLocalBookmark(OWNER_A, 1, 1);
    const { adapter, state, gate } = countingAdapter(OWNER_A);

    const first = synchronizeWithAdapter(OWNER_A, adapter, true);
    await tick();
    await saveLocalBookmark(OWNER_A, 2, 5);
    const second = synchronizeWithAdapter(OWNER_A, adapter, true);
    gate.release();

    await Promise.all([first, second]);
    expect(state.applied).toHaveLength(2);
  });
});
