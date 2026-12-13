import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const availability = vi.hoisted(() => ({ readerV2: true, translations: true, transliteration: false }));

vi.mock("@/lib/feature-availability", () => ({ getFeatureAvailability: () => availability }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import VersePage, { generateMetadata, generateStaticParams } from "./page";

const render = async (surahId: string, verse: string) =>
  renderToStaticMarkup(await VersePage({ params: Promise.resolve({ surahId, verse }) }));

describe("verse page", () => {
  beforeEach(() => {
    availability.readerV2 = true;
    availability.translations = true;
  });

  it("shows the verse, its translation, reference and a link back in context", async () => {
    const markup = await render("2", "255");
    expect(markup).toContain('lang="ar"');
    expect(markup).toContain("Al-Baqarah 2:255");
    expect(markup).toContain('href="/surah/2#ayah-255"');
    expect(markup).toContain("qv-translation");
    expect(markup).toContain("Copy link");
  });

  it("omits the translation when translations are off", async () => {
    availability.translations = false;
    expect(await render("1", "1")).not.toContain("qv-translation");
  });

  it("links to neighbouring verses across surah boundaries", async () => {
    const markup = await render("1", "7");
    expect(markup).toContain('href="/surah/1/6"');
    expect(markup).toContain('href="/surah/2/1"');
  });

  it("is not found for missing verses, bad input, and when readerV2 is off", async () => {
    for (const [surah, verse] of [["1", "8"], ["1", "0"], ["115", "1"], ["x", "1"], ["1", "x"]] as const) {
      await expect(render(surah, verse)).rejects.toThrow("NEXT_NOT_FOUND");
    }
    availability.readerV2 = false;
    await expect(render("1", "1")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("builds metadata for real verses and renders on demand rather than at build time", async () => {
    await expect(generateMetadata({ params: Promise.resolve({ surahId: "2", verse: "255" }) })).resolves.toMatchObject({
      title: "Al-Baqarah 2:255",
      alternates: { canonical: "/surah/2/255" },
    });
    await expect(generateMetadata({ params: Promise.resolve({ surahId: "2", verse: "999" }) })).resolves.toEqual({ title: "Verse" });
    expect(generateStaticParams()).toEqual([]);
  });
});
