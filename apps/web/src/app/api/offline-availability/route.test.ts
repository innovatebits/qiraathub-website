import { afterEach, describe, expect, it, vi } from "vitest";

describe("offline availability API", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("allows offline availability when the feature flag is on", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "offline");
    vi.resetModules();
    const { GET } = await import("./route");

    const response = GET();

    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({ available: true });
  }, 10_000);

  it("keeps offline caching unavailable when the feature flag is off", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "-offline");
    vi.resetModules();
    const { GET } = await import("./route");

    await expect(GET().json()).resolves.toEqual({ available: false });
  });
});
