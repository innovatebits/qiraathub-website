import { afterEach, describe, expect, it, vi } from "vitest";

async function call(kind: string, surah = "1", ayah = "1") {
  const { GET } = await import("./route");
  return GET(new Request(`https://qiraathub.test/api/verse-resources/${surah}/${ayah}/${kind}`), {
    params: Promise.resolve({ surahNumber: surah, ayahNumber: ayah, kind }),
  });
}

describe("verse resources API", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("is off while the verseResources flag is off", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "-verseResources");
    vi.resetModules();
    expect((await call("hadith")).status).toBe(404);
  });

  it("reports a kind with no imported data as unavailable, not as an error", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "verseResources,-tafsir");
    vi.resetModules();
    const response = await call("hadith");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ kind: "hadith", available: false, entries: [] });
  });

  it("serves the existing abridged tafsir first when the tafsir flag is on", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "verseResources,tafsir");
    vi.resetModules();
    const body = (await (await call("tafsir")).json()) as { available: boolean; entries: Array<{ sourceName: string }> };
    expect(body.available).toBe(true);
    expect(body.entries[0]?.sourceName).toBe("Abridged Explanation of the Quran");
  }, 10_000);

  it("rejects unknown kinds and verses", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "verseResources");
    vi.resetModules();
    expect((await call("videos")).status).toBe(404);
    expect((await call("hadith", "1", "8")).status).toBe(404);
    expect((await call("hadith", "x", "1")).status).toBe(404);
  });
});
