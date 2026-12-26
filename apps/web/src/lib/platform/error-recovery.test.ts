import { describe, expect, it } from "vitest";
import {
  canAttemptRetry,
  classifyError,
  extractSafeDigest,
  MAX_RETRY_ATTEMPTS,
} from "./error-recovery";

describe("error recovery taxonomy", () => {
  it("sanitizes error messages and never leaks raw stack traces or secrets", () => {
    const rawError = Object.assign(new Error("FATAL: password authentication failed for postgres://secret"), {
      digest: "err_12345",
      stack: "Error: secret\n    at internal/db.ts:42",
    });

    const result = classifyError(rawError);
    expect(result.kind).toBe("unexpected");
    expect(result.title).toBe("We could not load this page");
    expect(result.message).not.toContain("postgres");
    expect(result.message).not.toContain("secret");
    expect(result.message).not.toContain("internal/db.ts");
    expect(result.digest).toBe("err_12345");
  });

  it("rejects malformed or overly long digests", () => {
    expect(extractSafeDigest({ digest: "valid-digest_01" })).toBe("valid-digest_01");
    expect(extractSafeDigest({ digest: "<script>alert(1)</script>" })).toBeUndefined();
    expect(extractSafeDigest({ digest: "a".repeat(100) })).toBeUndefined();
    expect(extractSafeDigest(null)).toBeUndefined();
  });

  it("classifies offline, quran, account, and search contexts", () => {
    expect(classifyError(new Error("fetch failed"), { isOffline: true }).kind).toBe("network_offline");
    expect(classifyError(new Error("missing"), { context: "quran" }).kind).toBe("quran_resource_unavailable");
    expect(classifyError(new Error("auth"), { context: "account" }).kind).toBe("access_denied");
    expect(classifyError(new Error("timeout"), { context: "search" }).kind).toBe("server_error");
  });

  it("enforces retry attempt limits", () => {
    expect(canAttemptRetry(0)).toBe(true);
    expect(canAttemptRetry(MAX_RETRY_ATTEMPTS - 1)).toBe(true);
    expect(canAttemptRetry(MAX_RETRY_ATTEMPTS)).toBe(false);
    expect(canAttemptRetry(MAX_RETRY_ATTEMPTS + 1)).toBe(false);
  });
});
