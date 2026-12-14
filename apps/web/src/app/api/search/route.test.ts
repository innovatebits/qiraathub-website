import { afterEach, describe, expect, it, vi } from "vitest";

async function loadRoute(search: "true" | "false") {
  vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", search === "true" ? "search" : "-search");
  vi.resetModules();
  return import("./route");
}

const call = async (GET: (request: Request) => Response | Promise<Response>, query: string) =>
  GET(new Request(`http://localhost/api/search${query}`));

describe("search API", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("is a 404 when the search flag is off", async () => {
    const { GET } = await loadRoute("false");
    expect((await call(GET, "?q=mercy")).status).toBe(404);
  });

  it("returns no results for an empty query", async () => {
    const { GET } = await loadRoute("true");
    await expect((await call(GET, "?q=%20")).json()).resolves.toEqual({ results: [], surahs: [] });
  }, 10_000);

  it("returns a capped list of ayahs for a matching query, never cached", async () => {
    const { GET, SEARCH_API_LIMIT } = await loadRoute("true");
    const response = await call(GET, "?q=" + encodeURIComponent("الله"));
    const body = (await response.json()) as { results: Array<{ surahNumber: number; ayahNumber: number }> };
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body.results.length).toBeGreaterThan(0);
    expect(body.results.length).toBeLessThanOrEqual(SEARCH_API_LIMIT);
  }, 10_000);

  it("offers matching surahs for a surah name, number or reference", async () => {
    const { GET } = await loadRoute("true");
    const byName = (await (await call(GET, "?q=al-kahf")).json()) as { surahs: Array<{ surahNumber: number }> };
    expect(byName.surahs[0]?.surahNumber).toBe(18);
    const byRef = (await (await call(GET, "?q=2:255")).json()) as { surahs: Array<{ surahNumber: number; ayahNumber?: number }> };
    expect(byRef.surahs).toEqual([expect.objectContaining({ surahNumber: 2, ayahNumber: 255 })]);
  }, 10_000);

  it("rejects an over-long query", async () => {
    const { GET, SEARCH_API_MAX_QUERY_LENGTH } = await loadRoute("true");
    expect((await call(GET, `?q=${"a".repeat(SEARCH_API_MAX_QUERY_LENGTH + 1)}`)).status).toBe(400);
  }, 10_000);
});
