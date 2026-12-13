import { describe, expect, it } from "vitest";
import pagesData from "./data/page-starts.json";
import { derivePageStarts, getPageIndex, getPageResource, MUSHAF_PAGE_COUNT, QuranPageResourceSchema } from "./pages";

describe("page starts", () => {
  it("has one entry per Mushaf page, beginning at 1:1", () => {
    const pages = getPageIndex();
    expect(pages).toHaveLength(MUSHAF_PAGE_COUNT);
    expect(pages[0]).toEqual({ page: 1, surah: 1, ayah: 1 });
  });

  it("matches known page starts of the 15-line Madani Mushaf", () => {
    const pages = getPageIndex();
    expect(pages[1]).toEqual({ page: 2, surah: 2, ayah: 1 });
    expect(pages[2]).toEqual({ page: 3, surah: 2, ayah: 6 });
    expect(pages[603]).toEqual({ page: 604, surah: 112, ayah: 1 });
  });

  it("never records rights as cleared", () => {
    const { provenance } = getPageResource();
    expect(provenance.license).toBeNull();
    expect(provenance.licenseStatus).toBe("unknown");
    expect(provenance.rightsReview.reviewStatus).toBe("unreviewed");
  });

  it("rejects a missing page, a wrong page number, an invalid ayah and a backwards start", () => {
    const base = structuredClone(pagesData);
    expect(QuranPageResourceSchema.safeParse(base).success).toBe(true);

    expect(QuranPageResourceSchema.safeParse({ ...base, pages: base.pages.slice(1) }).success).toBe(false);

    const renumbered = structuredClone(base);
    renumbered.pages[5]!.page = 99;
    expect(QuranPageResourceSchema.safeParse(renumbered).success).toBe(false);

    const badAyah = structuredClone(base);
    badAyah.pages[10] = { page: 11, surah: 1, ayah: 99 };
    expect(QuranPageResourceSchema.safeParse(badAyah).success).toBe(false);

    const backwards = structuredClone(base);
    backwards.pages[20] = { page: 21, surah: 1, ayah: 1 };
    expect(QuranPageResourceSchema.safeParse(backwards).success).toBe(false);
  });

  it("returns copies, so callers cannot change the index", () => {
    getPageIndex()[0]!.surah = 114;
    expect(getPageIndex()[0]!.surah).toBe(1);
  });
});

describe("derivePageStarts", () => {
  const layout = {
    words: [1, 2, 3, 4].map((id) => ({ id, surah: 1, ayah: id < 3 ? 1 : 2 })),
    pages: [
      {
        page: 1,
        lines: [
          { type: "surah_name", firstWordId: null },
          { type: "ayah", firstWordId: 1 },
          { type: "ayah", firstWordId: 3 },
        ],
      },
      { page: 2, lines: [{ type: "ayah", firstWordId: 3 }] },
      { page: 3, lines: [{ type: "surah_name", firstWordId: null }] },
    ],
  };

  it("uses the first ayah line's first word and skips pages without one", () => {
    expect(derivePageStarts(layout)).toEqual([
      { page: 1, surah: 1, ayah: 1 },
      { page: 2, surah: 1, ayah: 2 },
    ]);
  });
});
