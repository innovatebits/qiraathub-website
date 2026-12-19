import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, RATE_LIMITS, resetRateLimitsForTests } from "./rate-limit";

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
