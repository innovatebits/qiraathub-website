import { afterEach, describe, expect, it, vi } from "vitest";

describe("study API rights gate", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("returns not found when feature flags are enabled but study rights are unknown", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_TAFSIR", "true");
    vi.stubEnv("NEXT_PUBLIC_FEATURE_WORD_BY_WORD", "true");
    vi.resetModules();
    const { GET } = await import("./route");

    const response = await GET(
      new Request("https://qiraathub.test/api/study/1/1"),
      {
        params: Promise.resolve({ surahNumber: "1", ayahNumber: "1" }),
      },
    );

    expect(response.status).toBe(404);
  }, 10_000);

  it("rejects study requests while both study flags are disabled", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_TAFSIR", "false");
    vi.stubEnv("NEXT_PUBLIC_FEATURE_WORD_BY_WORD", "false");
    vi.resetModules();
    const { GET } = await import("./route");

    const response = await GET(
      new Request("https://qiraathub.test/api/study/1/1"),
      {
        params: Promise.resolve({ surahNumber: "1", ayahNumber: "1" }),
      },
    );

    expect(response.status).toBe(404);
  });
});
