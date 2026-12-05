import { afterEach, describe, expect, it, vi } from "vitest";

describe("offline availability API", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("denies offline caching when the flag is on but source rights are unknown", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_OFFLINE", "true");
    vi.resetModules();
    const { GET } = await import("./route");

    const response = GET();

    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({ available: false });
  }, 10_000);

  it("keeps offline caching unavailable when the feature flag is off", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_OFFLINE", "false");
    vi.resetModules();
    const { GET } = await import("./route");

    await expect(GET().json()).resolves.toEqual({ available: false });
  });
});
