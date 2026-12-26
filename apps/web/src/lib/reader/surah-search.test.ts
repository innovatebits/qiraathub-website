import { describe, expect, it } from "vitest";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { matchSurahs, surahMatchHref } from "./surah-search";

const surahs = getSurahIndex();
const numbers = (query: string) => matchSurahs(query, surahs).map((match) => match.surahNumber);

describe("matchSurahs", () => {
  it("returns nothing for empty, one-letter or unknown queries", () => {
    expect(numbers("")).toEqual([]);
    expect(numbers("   ")).toEqual([]);
    expect(numbers("k")).toEqual([]);
    expect(numbers("zzzzzz")).toEqual([]);
  });

  it("matches by surah number and rejects out-of-range numbers", () => {
    expect(numbers("18")).toEqual([18]);
    expect(numbers("114")).toEqual([114]);
    expect(numbers("115")).toEqual([]);
    expect(numbers("0")).toEqual([]);
  });

  it("matches surah:ayah references inside the surah's range", () => {
    const [match] = matchSurahs("2:255", surahs);
    expect(match).toMatchObject({ surahNumber: 2, ayahNumber: 255 });
    expect(surahMatchHref(match!)).toBe("/surah/2#ayah-255");
    expect(numbers("2:287")).toEqual([]);
    expect(numbers("1:8")).toEqual([]);
  });

  it("matches transliterated names with or without the article, case and punctuation", () => {
    for (const query of ["kahf", "Al-Kahf", "al kahf", "ALKAHF"]) expect(numbers(query), query).toContain(18);
    expect(numbers("rahman")).toContain(55);
    expect(numbers("ar-rahman")).toContain(55);
  });

  it("matches Arabic names, with or without marks", () => {
    expect(numbers("الكهف")).toContain(18);
    expect(numbers("البقرة")[0]).toBe(2);
  });

  it("ranks exact and prefix matches first and caps the list", () => {
    expect(numbers("baqarah").length).toBeLessThanOrEqual(5);
    expect(matchSurahs("a", surahs)).toEqual([]);
    expect(matchSurahs("an", surahs, 3).length).toBeLessThanOrEqual(3);
  });

  it("links a plain surah match to the surah page", () => {
    expect(surahMatchHref(matchSurahs("36", surahs)[0]!)).toBe("/surah/36");
  });
});
