import { describe, expect, it } from "vitest";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { VERSE_OF_THE_DAY_POOL, verseOfTheDay } from "./verse-of-the-day";

const counts = getSurahIndex().map((surah) => surah.ayahCount);
const day = (iso: string) => new Date(`${iso}T12:00:00Z`);

describe("verse of the day pool", () => {
  it("contains only ayahs that exist, with no duplicates", () => {
    const keys = VERSE_OF_THE_DAY_POOL.map(({ surah, ayah }) => {
      expect(surah).toBeGreaterThanOrEqual(1);
      expect(surah).toBeLessThanOrEqual(114);
      expect(ayah).toBeGreaterThanOrEqual(1);
      expect(ayah).toBeLessThanOrEqual(counts[surah - 1]!);
      return `${surah}:${ayah}`;
    });
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("verseOfTheDay", () => {
  it("is the same verse for the whole UTC day", () => {
    expect(verseOfTheDay(new Date("2026-12-13T00:00:01Z"))).toEqual(verseOfTheDay(new Date("2026-12-13T23:59:59Z")));
  });

  it("changes each day and visits every pool entry once per cycle", () => {
    const seen = new Set<string>();
    for (let offset = 0; offset < VERSE_OF_THE_DAY_POOL.length; offset += 1) {
      const verse = verseOfTheDay(new Date(Date.UTC(2026, 0, 1 + offset, 12)));
      seen.add(`${verse.surah}:${verse.ayah}`);
    }
    expect(seen.size).toBe(VERSE_OF_THE_DAY_POOL.length);
    expect(verseOfTheDay(day("2026-12-13"))).not.toEqual(verseOfTheDay(day("2026-12-14")));
  });

  it("works for dates before 1970 and rejects an empty pool", () => {
    expect(VERSE_OF_THE_DAY_POOL).toContainEqual(verseOfTheDay(new Date("1960-05-05T00:00:00Z")));
    expect(() => verseOfTheDay(new Date(), [])).toThrow();
  });
});
