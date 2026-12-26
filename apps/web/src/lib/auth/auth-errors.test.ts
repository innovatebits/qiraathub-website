import { describe, expect, it } from "vitest";
import { describeAuthError, isRateLimited } from "./auth-errors";

describe("auth error classification", () => {
  it.each([
    [{ status: 429, code: "over_email_send_rate_limit" }],
    [{ code: "over_request_rate_limit" }],
    [{ code: "over_sms_send_rate_limit" }],
    [{ status: 429 }],
  ])("treats %j as rate limiting", (error) => {
    expect(isRateLimited(error)).toBe(true);
  });

  it.each([
    [{ status: 400, code: "invalid_credentials" }],
    [{ status: 422, code: "user_already_exists" }],
    [new Error("network down")],
    [null],
    [undefined],
    ["429"],
  ])("does not treat %j as rate limiting", (error) => {
    expect(isRateLimited(error)).toBe(false);
  });

  it("describes only the code, status and name, never the message", () => {
    const error = { code: "over_email_send_rate_limit", status: 429, name: "AuthApiError", message: "user@example.test too many" };

    const described = describeAuthError(error);

    expect(described).toEqual({ code: "over_email_send_rate_limit", status: 429, name: "AuthApiError" });
    expect(JSON.stringify(described)).not.toContain("user@example.test");
  });

  it("falls back to safe defaults for unknown shapes", () => {
    expect(describeAuthError(null)).toEqual({ code: "unknown", status: null, name: "Error" });
    expect(describeAuthError("boom")).toEqual({ code: "unknown", status: null, name: "Error" });
  });

  it("truncates an oversized code", () => {
    expect(describeAuthError({ code: "x".repeat(500) }).code).toHaveLength(64);
  });
});
