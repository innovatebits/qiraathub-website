import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("public Surah header artwork access", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("returns not found when flags are enabled but public-display rights remain unknown", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_MUSHAF_LAYOUT", "true");
    vi.stubEnv("NEXT_PUBLIC_FEATURE_SURAH_HEADERS", "true");
    vi.resetModules();
    const { proxy } = await import("./proxy");

    const response = proxy(
      new NextRequest("https://qiraathub.test/surah-headers/surah-002.svg"),
    );
    const optimizedImageResponse = proxy(
      new NextRequest(
        "https://qiraathub.test/_next/image?url=%2Fsurah-headers%2Fsurah-002.svg&w=384&q=75",
      ),
    );
    const malformedImageResponse = proxy(
      new NextRequest(
        "https://qiraathub.test/_next/image?url=http%3A%2F%2F%5B",
      ),
    );

    expect(response.status).toBe(404);
    expect(optimizedImageResponse.status).toBe(404);
    expect(malformedImageResponse.status).toBe(200);
  });
});
