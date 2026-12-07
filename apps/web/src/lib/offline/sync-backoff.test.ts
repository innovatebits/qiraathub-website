import { beforeEach, describe, expect, it } from "vitest";
import {
  BACKOFF_BASE_MS,
  BACKOFF_MAX_MS,
  backoffDelayMs,
  getRetryDelayMs,
  recordSyncFailure,
  resetAllSyncBackoffForTests,
  resetSyncBackoff,
} from "./sync-backoff";
import { displayStatusForSyncRun } from "./sync-status";

const OWNER_A = "00000000-0000-4000-8000-0000000000a1";
const OWNER_B = "00000000-0000-4000-8000-0000000000b2";
const middle = () => 0.5;

beforeEach(() => resetAllSyncBackoffForTests());

describe("backoff delay", () => {
  it("doubles with each consecutive failure", () => {
    expect([1, 2, 3, 4].map((failures) => backoffDelayMs(failures, middle))).toEqual([
      BACKOFF_BASE_MS,
      BACKOFF_BASE_MS * 2,
      BACKOFF_BASE_MS * 4,
      BACKOFF_BASE_MS * 8,
    ]);
  });

  it("never exceeds the cap, however many failures", () => {
    expect(backoffDelayMs(50, middle)).toBe(BACKOFF_MAX_MS);
    expect(backoffDelayMs(50, () => 1)).toBe(BACKOFF_MAX_MS);
    expect(backoffDelayMs(10_000, () => 1)).toBe(BACKOFF_MAX_MS);
  });

  it("spreads each delay by 20% either way so tabs do not retry in lockstep", () => {
    expect(backoffDelayMs(1, () => 0)).toBe(BACKOFF_BASE_MS * 0.8);
    expect(backoffDelayMs(1, () => 1)).toBe(BACKOFF_BASE_MS * 1.2);
  });
});

describe("backoff state", () => {
  it("reports no delay for an owner that has not failed", () => {
    expect(getRetryDelayMs(OWNER_A, 1_000)).toBe(0);
  });

  it("counts down from the failure time and reaches zero", () => {
    recordSyncFailure(OWNER_A, 10_000, middle);

    expect(getRetryDelayMs(OWNER_A, 10_000)).toBe(BACKOFF_BASE_MS);
    expect(getRetryDelayMs(OWNER_A, 10_000 + 500)).toBe(BACKOFF_BASE_MS - 500);
    expect(getRetryDelayMs(OWNER_A, 10_000 + BACKOFF_BASE_MS)).toBe(0);
    expect(getRetryDelayMs(OWNER_A, 10_000 + BACKOFF_BASE_MS + 5_000)).toBe(0);
  });

  it("grows across consecutive failures and starts over after a reset", () => {
    recordSyncFailure(OWNER_A, 0, middle);
    recordSyncFailure(OWNER_A, 0, middle);
    expect(getRetryDelayMs(OWNER_A, 0)).toBe(BACKOFF_BASE_MS * 2);

    resetSyncBackoff(OWNER_A);
    expect(getRetryDelayMs(OWNER_A, 0)).toBe(0);
    recordSyncFailure(OWNER_A, 0, middle);
    expect(getRetryDelayMs(OWNER_A, 0)).toBe(BACKOFF_BASE_MS);
  });

  it("keeps owners independent", () => {
    recordSyncFailure(OWNER_A, 0, middle);

    expect(getRetryDelayMs(OWNER_A, 0)).toBeGreaterThan(0);
    expect(getRetryDelayMs(OWNER_B, 0)).toBe(0);
  });
});

describe("display status for a sync run", () => {
  it("shows synced only for a completed run", () => {
    expect(displayStatusForSyncRun({ status: "synced" })).toBe("synced");
  });

  it.each(["offline", "different-user", "backoff"] as const)(
    "shows pending, never synced, when the run was %s",
    (status) => {
      expect(displayStatusForSyncRun({ status })).toBe("pending");
    },
  );
});
