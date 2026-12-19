import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  clearRateLimit,
  peekRateLimit,
  RATE_LIMITS,
  recordRateLimitFailure,
  resetRateLimitsForTests,
} from "./rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => resetRateLimitsForTests());

  it("allows up to the limit, then blocks with a retry delay", () => {
    const start = 1_000_000;
    for (let attempt = 0; attempt < RATE_LIMITS.deletion.limit; attempt += 1) {
      expect(checkRateLimit("deletion", "user-1", start).allowed).toBe(true);
    }
    const blocked = checkRateLimit("deletion", "user-1", start);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("keys buckets and clients independently", () => {
    const start = 1_000_000;
    for (let attempt = 0; attempt < RATE_LIMITS.deletion.limit; attempt += 1) {
      checkRateLimit("deletion", "user-1", start);
    }
    expect(checkRateLimit("deletion", "user-2", start).allowed).toBe(true);
    expect(checkRateLimit("export", "user-1", start).allowed).toBe(true);
  });

  it("resets after the window passes", () => {
    const start = 1_000_000;
    for (let attempt = 0; attempt < RATE_LIMITS.authEmail.limit; attempt += 1) {
      checkRateLimit("authEmail", "203.0.113.7", start);
    }
    expect(checkRateLimit("authEmail", "203.0.113.7", start).allowed).toBe(false);
    const afterWindow = start + RATE_LIMITS.authEmail.windowMs + 1;
    expect(checkRateLimit("authEmail", "203.0.113.7", afterWindow).allowed).toBe(true);
  });
});

describe("failure-counted credential limiting (authPassword)", () => {
  beforeEach(() => resetRateLimitsForTests());

  it("never trips on successful sign-ins, however many share one IP", () => {
    const start = 1_000_000;
    for (let attempt = 0; attempt < 50; attempt += 1) {
      expect(peekRateLimit("authPassword", "127.0.0.1", start).allowed).toBe(true);
      clearRateLimit("authPassword", "127.0.0.1"); // success path
    }
  });

  it("blocks after the failure threshold, per key, until the window expires", () => {
    const start = 1_000_000;
    for (let failure = 0; failure < RATE_LIMITS.authPassword.limit; failure += 1) {
      expect(peekRateLimit("authPassword", "203.0.113.7", start).allowed).toBe(true);
      recordRateLimitFailure("authPassword", "203.0.113.7", start);
    }
    const blocked = peekRateLimit("authPassword", "203.0.113.7", start);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(peekRateLimit("authPassword", "203.0.113.8", start).allowed).toBe(true);
    const afterWindow = start + RATE_LIMITS.authPassword.windowMs + 1;
    expect(peekRateLimit("authPassword", "203.0.113.7", afterWindow).allowed).toBe(true);
  });

  it("a success resets earlier failures", () => {
    const start = 1_000_000;
    for (let failure = 0; failure < RATE_LIMITS.authPassword.limit - 1; failure += 1) {
      recordRateLimitFailure("authPassword", "203.0.113.7", start);
    }
    clearRateLimit("authPassword", "203.0.113.7");
    for (let failure = 0; failure < RATE_LIMITS.authPassword.limit - 1; failure += 1) {
      recordRateLimitFailure("authPassword", "203.0.113.7", start);
    }
    expect(peekRateLimit("authPassword", "203.0.113.7", start).allowed).toBe(true);
  });
});
