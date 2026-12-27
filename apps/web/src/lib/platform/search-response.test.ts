import { describe, expect, it } from "vitest";
import { searchResponseSchema } from "./search-response";

const hit = { surahNumber: 1, surahName: "Al-Fatihah", ayahNumber: 2, textUthmani: "x", translation: null };

describe("searchResponseSchema", () => {
  it("accepts results with or without surah matches", () => {
    expect(searchResponseSchema.safeParse({ results: [hit] }).success).toBe(true);
    const match = { surahNumber: 1, name: "Al-Fatihah", arabic: "ا", ayahCount: 7 };
    expect(searchResponseSchema.safeParse({ results: [], surahs: [match] }).success).toBe(true);
  });

  it("rejects bodies that would crash the dialog", () => {
    expect(searchResponseSchema.safeParse(null).success).toBe(false);
    expect(searchResponseSchema.safeParse({ results: "none" }).success).toBe(false);
    expect(searchResponseSchema.safeParse({ results: [{ ...hit, ayahNumber: "2" }] }).success).toBe(false);
  });
});
