import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("public Surah header artwork access", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("returns not found only when the artwork flags are disabled", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "mushafLayout,surahHeaders");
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

    expect(response.status).toBe(200);
    expect(optimizedImageResponse.status).toBe(200);
    expect(malformedImageResponse.status).toBe(200);
  });

  it("never serves the per-surah Quran data files publicly", async () => {
    vi.resetModules();
    const { proxy, config } = await import("./proxy");

    for (const path of ["/_quran-data/surah/2.json", "/_quran-data/search.json", "/_quran-data/tafsir/1.json"]) {
      expect(proxy(new NextRequest(`https://qiraathub.test${path}`)).status, path).toBe(404);
    }
    expect(config.matcher).toContain("/_quran-data/:path*");
  });
});
