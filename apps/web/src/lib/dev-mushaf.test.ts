import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "../app/api/dev/qpc-font/[page]/route";
import {
  buildMushafPage,
  findSurahStartPage,
  getPageStarts,
  isValidMushafPage,
  loadDevLayout,
  readDevFont,
} from "./dev-mushaf";

const layout = {
  words: [1, 2, 3, 4].map((id) => ({ id, surah: 1, ayah: id < 3 ? 1 : 2, glyph: `g${id}`, text: `t${id}` })),
  pages: [
    {
      page: 1,
      lines: [
        { type: "surah_name" as const, centered: true, surah: 1, firstWordId: null, lastWordId: null },
        { type: "ayah" as const, centered: true, surah: null, firstWordId: 1, lastWordId: 2 },
        { type: "ayah" as const, centered: false, surah: null, firstWordId: 3, lastWordId: 4 },
      ],
    },
    { page: 2, lines: [{ type: "ayah" as const, centered: false, surah: null, firstWordId: 3, lastWordId: 9 }] },
  ],
};

afterEach(() => vi.unstubAllEnvs());

describe("dev mushaf layout", () => {
  it("lists the first verse on each page, skipping the surah-name line", () => {
    expect(getPageStarts(layout)).toEqual([
      { page: 1, surah: 1, ayah: 1 },
      { page: 2, surah: 1, ayah: 2 },
    ]);
  });

  it("builds a page's lines with the right words per line", () => {
    const page = buildMushafPage(layout, 1)!;
    expect(page.lines.map((line) => line.kind)).toEqual(["surah_name", "ayah", "ayah"]);
    expect(page.lines[1]).toMatchObject({ words: [{ id: 1 }, { id: 2 }] });
    expect(page.lines[2]).toMatchObject({ centered: false, words: [{ id: 3 }, { id: 4 }] });
  });

  it("rejects unknown pages and lines pointing past the word list", () => {
    expect(buildMushafPage(layout, 99)).toBeNull();
    expect(buildMushafPage(layout, 2)).toBeNull();
  });

  it("finds the page a surah starts on", () => {
    expect(findSurahStartPage(layout, 1)).toBe(1);
    expect(findSurahStartPage(layout, 2)).toBeNull();
  });

  it("accepts only whole page numbers from 1 to 604", () => {
    expect([0, 1, 604, 605, 1.5, Number.NaN].map(isValidMushafPage)).toEqual([false, true, true, false, false, false]);
  });
});

describe("production guard", () => {
  it("serves no layout or fonts in production, even if the files exist", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(loadDevLayout()).toBeNull();
    expect(readDevFont(1)).toBeNull();
    const response = await GET(new Request("http://x/api/dev/qpc-font/1"), { params: Promise.resolve({ page: "1" }) });
    expect(response.status).toBe(404);
  });

  it("returns 404 for invalid page numbers", async () => {
    for (const page of ["0", "605", "abc", "../1"]) {
      const response = await GET(new Request("http://x"), { params: Promise.resolve({ page }) });
      expect(response.status).toBe(404);
    }
  });
});
