import { describe, expect, it } from "vitest";
import tafsirMetadata from "./data/tafsir-source.json";
import { getSurahInfo, SurahInfoResourceSchema } from "./surah-info";

const source = structuredClone(tafsirMetadata.source);

describe("surah info", () => {
  it("ships empty, so the surah card shows no invented introduction", () => {
    expect(getSurahInfo(1)).toBeUndefined();
  });

  it("accepts imported entries and requires a source", () => {
    const surahs = [{ number: 1, shortText: "Short intro.", translatedName: "The Opener" }];
    expect(SurahInfoResourceSchema.safeParse({ source, surahs }).success).toBe(true);
    expect(SurahInfoResourceSchema.safeParse({ source: null, surahs }).success).toBe(false);
    expect(SurahInfoResourceSchema.safeParse({ source, surahs: [] }).success).toBe(false);
  });

  it("rejects duplicate and out-of-range surahs", () => {
    const entry = { number: 1, shortText: "x" };
    expect(SurahInfoResourceSchema.safeParse({ source, surahs: [entry, entry] }).success).toBe(false);
    expect(SurahInfoResourceSchema.safeParse({ source, surahs: [{ number: 115, shortText: "x" }] }).success).toBe(false);
  });
});
