import { describe, expect, it, vi } from "vitest";
import {
  beginSignOut,
  describePending,
  discardAndSignOut,
  keepAndSignOut,
  syncThenSignOut,
  type SignOutDeps,
} from "./sign-out-flow";

const OWNER = "00000000-0000-4000-8000-0000000000a1";

function makeDeps(overrides: Partial<SignOutDeps> = {}) {
  const calls: string[] = [];
  const deps: SignOutDeps = {
    isOnline: () => true,
    countPending: vi.fn(async () => {
      calls.push("countPending");
      return 0;
    }),
    clearIfNoPending: vi.fn(async () => {
      calls.push("clearIfNoPending");
      return { cleared: true, pending: 0 };
    }),
    clearAll: vi.fn(async () => {
      calls.push("clearAll");
    }),
    syncNow: vi.fn(async () => {
      calls.push("syncNow");
      return true;
    }),
    signOut: vi.fn(() => {
      calls.push("signOut");
    }),
    ...overrides,
  };
  return { deps, calls };
}

const pendingOutcome = (pending: number) => async () => ({ cleared: false, pending });

describe("pressing Sign out", () => {
  it("clears the device and signs out when nothing is waiting to sync", async () => {
    const { deps, calls } = makeDeps();

    await expect(beginSignOut(OWNER, deps)).resolves.toEqual({ kind: "signed-out" });

    expect(calls).toEqual(["clearIfNoPending", "signOut"]);
    expect(deps.clearAll).not.toHaveBeenCalled();
  });

  it("stops and asks, without signing out or clearing, when changes are waiting and the device is online", async () => {
    const { deps } = makeDeps({ clearIfNoPending: pendingOutcome(3) });

    await expect(beginSignOut(OWNER, deps)).resolves.toEqual({ kind: "prompt-online", pending: 3 });

    expect(deps.signOut).not.toHaveBeenCalled();
    expect(deps.clearAll).not.toHaveBeenCalled();
  });

  it("offline: tells the user sign-out needs a connection, and clears and attempts nothing", async () => {
    const { deps } = makeDeps({ isOnline: () => false, countPending: vi.fn(async () => 2) });

    await expect(beginSignOut(OWNER, deps)).resolves.toEqual({ kind: "offline", pending: 2 });

    expect(deps.signOut).not.toHaveBeenCalled();
    expect(deps.clearAll).not.toHaveBeenCalled();
    expect(deps.clearIfNoPending).not.toHaveBeenCalled();
  });

  it("offline with nothing waiting still does not clear or sign out", async () => {
    const { deps } = makeDeps({ isOnline: () => false });

    await expect(beginSignOut(OWNER, deps)).resolves.toEqual({ kind: "offline", pending: 0 });

    expect(deps.signOut).not.toHaveBeenCalled();
    expect(deps.clearIfNoPending).not.toHaveBeenCalled();
  });

  it("offline: a failure to count the queue still tells the user, without signing out", async () => {
    const { deps } = makeDeps({
      isOnline: () => false,
      countPending: vi.fn(async () => {
        throw new Error("IndexedDB unavailable");
      }),
    });

    await expect(beginSignOut(OWNER, deps)).resolves.toEqual({ kind: "offline", pending: 0 });

    expect(deps.signOut).not.toHaveBeenCalled();
  });

  it("still signs out when local storage cannot be read or cleared", async () => {
    const { deps } = makeDeps({
      clearIfNoPending: vi.fn(async () => {
        throw new Error("IndexedDB unavailable");
      }),
    });

    await expect(beginSignOut(OWNER, deps)).resolves.toEqual({ kind: "signed-out" });

    expect(deps.signOut).toHaveBeenCalledTimes(1);
  });
});

describe("Sync now, then sign out", () => {
  it("signs out once the sync leaves nothing queued, clearing the device first", async () => {
    const { deps, calls } = makeDeps();

    await expect(syncThenSignOut(OWNER, deps)).resolves.toEqual({ kind: "signed-out" });

    expect(calls).toEqual(["syncNow", "clearIfNoPending", "signOut"]);
  });

  it("does not sign out when the sync did not complete, and says it failed", async () => {
    const { deps } = makeDeps({ syncNow: vi.fn(async () => false), clearIfNoPending: pendingOutcome(4) });

    await expect(syncThenSignOut(OWNER, deps)).resolves.toEqual({ kind: "prompt-online", pending: 4, syncFailed: true });

    expect(deps.signOut).not.toHaveBeenCalled();
  });

  it("treats a sync that throws as a failed sync, not as a reason to sign out", async () => {
    const { deps } = makeDeps({
      syncNow: vi.fn(async () => {
        throw new Error("network");
      }),
      clearIfNoPending: pendingOutcome(1),
    });

    await expect(syncThenSignOut(OWNER, deps)).resolves.toMatchObject({ kind: "prompt-online", syncFailed: true });

    expect(deps.signOut).not.toHaveBeenCalled();
  });

  it("keeps the user signed in when an edit arrived after the sync finished", async () => {
    const { deps } = makeDeps({ clearIfNoPending: pendingOutcome(1) });

    const step = await syncThenSignOut(OWNER, deps);

    expect(step).toMatchObject({ kind: "prompt-online", pending: 1, syncFailed: true });
    expect(deps.signOut).not.toHaveBeenCalled();
  });

  it("falls back to the offline notice if the connection dropped during the sync", async () => {
    let online = true;
    const { deps } = makeDeps({
      isOnline: () => online,
      syncNow: vi.fn(async () => {
        online = false;
        return false;
      }),
      clearIfNoPending: pendingOutcome(2),
    });

    await expect(syncThenSignOut(OWNER, deps)).resolves.toEqual({ kind: "offline", pending: 2 });
  });
});

describe("Sign out and keep them on this device", () => {
  it("signs out without clearing or syncing anything", () => {
    const { deps } = makeDeps();

    expect(keepAndSignOut(deps)).toEqual({ kind: "signed-out" });

    expect(deps.signOut).toHaveBeenCalledTimes(1);
    expect(deps.clearAll).not.toHaveBeenCalled();
    expect(deps.clearIfNoPending).not.toHaveBeenCalled();
    expect(deps.syncNow).not.toHaveBeenCalled();
  });
});

describe("Sign out and discard them", () => {
  it("clears the device, then signs out, in that order", async () => {
    const { deps, calls } = makeDeps();

    await expect(discardAndSignOut(OWNER, 3, deps)).resolves.toEqual({ kind: "signed-out" });

    expect(calls).toEqual(["clearAll", "signOut"]);
  });

  it("stays signed in and reports it when the discard fails", async () => {
    const { deps } = makeDeps({
      clearAll: vi.fn(async () => {
        throw new Error("storage error");
      }),
    });

    await expect(discardAndSignOut(OWNER, 3, deps)).resolves.toEqual({ kind: "discard-failed", pending: 3 });

    expect(deps.signOut).not.toHaveBeenCalled();
  });
});

describe("describePending", () => {
  it("uses the singular for one change and the plural otherwise", () => {
    expect(describePending(1)).toBe("1 change");
    expect(describePending(2)).toBe("2 changes");
    expect(describePending(40)).toBe("40 changes");
  });
});
