import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const availability = vi.hoisted(() => ({ readerV2: true }));

vi.mock("@/lib/feature-availability", () => ({ getFeatureAvailability: () => availability }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import SurahInfoPage, { generateStaticParams } from "./page";

const render = async (surahId: string) =>
  renderToStaticMarkup(await SurahInfoPage({ params: Promise.resolve({ surahId }) }));

describe("surah info page", () => {
  beforeEach(() => {
    availability.readerV2 = true;
  });

  it("lists corpus facts for a surah", async () => {
    const markup = await render("1");
    expect(markup).toContain("Revealed in");
    expect(markup).toContain("Makkah");
    expect(markup).toContain("Starts in juz");
    expect(markup).toContain('href="/surah/1"');
  });

  it("explains the bismillah instead of a bare No, and offers a way into the reader", async () => {
    const fatihah = await render("1");
    expect(fatihah).toContain("Counted as ayah 1");
    expect(fatihah).toContain("Read Al-F");
    expect(await render("9")).toContain("Not recited");
    expect(await render("2")).toContain("Recited as a separate heading");
  });

  it("is not found for unknown surahs and when readerV2 is off", async () => {
    await expect(render("115")).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(render("abc")).rejects.toThrow("NEXT_NOT_FOUND");
    availability.readerV2 = false;
    await expect(render("1")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("pre-renders all 114 surahs", () => {
    expect(generateStaticParams()).toHaveLength(114);
  });
});
