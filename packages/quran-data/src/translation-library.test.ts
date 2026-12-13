import { describe, expect, it } from "vitest";
import listing from "./data/translation-listing.json";
import { SURAH_AYAH_COUNTS } from "./index";
import { buildTranslationBySurah, getTranslationLibrary, isRtlLanguage, TranslationLibrarySchema } from "./translation-library";

function everyVerse(text = "x") {
  const all: Record<string, { t: string }> = {};
  SURAH_AYAH_COUNTS.forEach((count, index) => {
    for (let ayah = 1; ayah <= count; ayah += 1) all[`${index + 1}:${ayah}`] = { t: `${text} ${index + 1}:${ayah}` };
  });
  return all;
}

describe("translation library", () => {
  it("groups verses by surah", () => {
    const result = buildTranslationBySurah(everyVerse());
    expect(Object.keys(result)).toHaveLength(114);
    expect(result[1]!["7"]).toBe("x 1:7");
  });

  it("rejects missing verses, unknown verses and empty text", () => {
    const all = everyVerse();
    const missing = { ...all };
    delete missing["1:1"];
    expect(() => buildTranslationBySurah(missing)).toThrow();
    expect(() => buildTranslationBySurah({ ...all, "1:8": { t: "x" } })).toThrow();
    expect(() => buildTranslationBySurah({ ...all, "1:1": { t: "  " } })).toThrow();
    expect(() => buildTranslationBySurah(null)).toThrow();
  });

  it("marks right-to-left languages", () => {
    expect(isRtlLanguage("Urdu")).toBe(true);
    expect(isRtlLanguage("Persian")).toBe(true);
    expect(isRtlLanguage("Divehi, Dhivehi, Maldivian")).toBe(true);
    expect(isRtlLanguage("English")).toBe(false);
  });

  it("keeps the listing complete and the library valid", () => {
    for (const [slug, entry] of Object.entries(listing)) {
      expect(slug).toMatch(/^[a-z0-9-]+$/u);
      expect(entry.name.length).toBeGreaterThan(0);
      expect(entry.language.length).toBeGreaterThan(0);
    }
    expect(TranslationLibrarySchema.safeParse({ sources: [] }).success).toBe(true);
    for (const choice of getTranslationLibrary()) expect(listing[choice.id as keyof typeof listing]).toBeDefined();
  });
});
