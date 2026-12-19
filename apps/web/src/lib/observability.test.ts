import { afterEach, describe, expect, it, vi } from "vitest";
import { captureError, parseSentryDsn } from "./observability";

describe("parseSentryDsn", () => {
  it("returns null when unset or malformed (tracking stays a no-op)", () => {
    expect(parseSentryDsn(undefined)).toBeNull();
    expect(parseSentryDsn("")).toBeNull();
    expect(parseSentryDsn("not a url")).toBeNull();
    expect(parseSentryDsn("https://example.com/")).toBeNull();
  });

  it("parses a standard DSN", () => {
    expect(parseSentryDsn("https://abc123@o0.ingest.sentry.io/456")).toEqual({
      publicKey: "abc123",
      host: "o0.ingest.sentry.io",
      projectId: "456",
      protocol: "https:",
    });
  });
});

describe("captureError", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("logs structured JSON and sends nothing without a DSN", async () => {
    vi.stubEnv("SENTRY_DSN", "");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await captureError({ event: "test.event", message: "boom", requestId: "req-1" });

    expect(fetchSpy).not.toHaveBeenCalled();
    const line = JSON.parse(String(errorSpy.mock.calls[0]?.[0])) as Record<string, unknown>;
    expect(line).toMatchObject({ level: "error", event: "test.event", requestId: "req-1" });
  });

  it("posts a Sentry envelope when a DSN is configured", async () => {
    vi.stubEnv("SENTRY_DSN", "https://abc123@o0.ingest.sentry.io/456");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 200 }));
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    await captureError({ event: "test.event", message: "boom" });

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://o0.ingest.sentry.io/api/456/envelope/",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
