import { describe, expect, it } from "vitest";
import tafsirMetadata from "./data/tafsir-source.json";
import { SURAH_AYAH_COUNTS } from "./index";
import {
  findBoundary,
  getHizbForAyah,
  getRubForAyah,
  hasHizbData,
  HizbResourceSchema,
  parseQulBoundaryRows,
} from "./hizb";

function keyAt(position: number) {
  let remaining = position;
  for (let surah = 1; surah <= SURAH_AYAH_COUNTS.length; surah += 1) {
    const count = SURAH_AYAH_COUNTS[surah - 1]!;
    if (remaining <= count) return `${surah}:${remaining}`;
    remaining -= count;
  }
  throw new Error("out of range");
}

/** Evenly spaced stand-in boundaries: 240 rubs, every fourth one a hizb. Not real data. */
function fixture() {
  const rubs = Array.from({ length: 240 }, (_, index) => ({ number: index + 1, start: keyAt(index * 25 + 1) }));
  const hizbs = Array.from({ length: 60 }, (_, index) => ({ number: index + 1, start: rubs[index * 4]!.start }));
  return { source: structuredClone(tafsirMetadata.source), hizbs, rubs };
}

describe("hizb data", () => {
  it("has the imported QUL hizb and rub data and places known verses", () => {
    expect(hasHizbData()).toBe(true);
    expect(getHizbForAyah(1, 1)).toBe(1);
    expect(getHizbForAyah(2, 74)).toBe(1);
    expect(getHizbForAyah(2, 75)).toBe(2);
    expect(getHizbForAyah(114, 6)).toBe(60);
    expect(getRubForAyah(1, 1)).toBe(1);
    expect(getRubForAyah(2, 26)).toBe(2);
    expect(getRubForAyah(114, 6)).toBe(240);
    expect(getHizbForAyah(1, 8)).toBeUndefined();
  });

  it("accepts 60 hizbs and 240 rubs that run forward from 1:1", () => {
    expect(HizbResourceSchema.safeParse(fixture()).success).toBe(true);
  });

  it("rejects wrong counts, backwards order, a bad first hizb and a missing source", () => {
    const base = fixture();
    expect(HizbResourceSchema.safeParse({ ...base, hizbs: base.hizbs.slice(1) }).success).toBe(false);
    const backwards = fixture();
    backwards.rubs[10] = { number: 11, start: "1:1" };
    expect(HizbResourceSchema.safeParse(backwards).success).toBe(false);
    const wrongFirst = fixture();
    wrongFirst.hizbs[0] = { number: 1, start: "1:2" };
    expect(HizbResourceSchema.safeParse(wrongFirst).success).toBe(false);
    expect(HizbResourceSchema.safeParse({ ...base, source: null }).success).toBe(false);
    expect(HizbResourceSchema.safeParse({ source: tafsirMetadata.source, hizbs: [], rubs: [] }).success).toBe(false);
  });

  it("places an ayah in the last boundary that starts at or before it", () => {
    const { hizbs } = fixture();
    expect(findBoundary(hizbs, 1, 1)).toBe(1);
    expect(findBoundary(hizbs, 114, 6)).toBe(60);
    expect(findBoundary([], 1, 1)).toBeUndefined();
    expect(findBoundary(hizbs, 1, 99)).toBeUndefined();
  });

  it("reads QUL rows given as an array or as an object keyed by number", () => {
    const rows = [
      { hizb_number: 2, first_verse_key: "2:75" },
      { hizb_number: 1, first_verse_key: "1:1" },
    ];
    expect(parseQulBoundaryRows(rows, ["hizb_number"])).toEqual([
      { number: 1, start: "1:1" },
      { number: 2, start: "2:75" },
    ]);
    expect(parseQulBoundaryRows({ "1": { first_verse_key: "1:1" }, "2": { first_verse_key: "2:75" } }, ["hizb_number"])).toEqual([
      { number: 1, start: "1:1" },
      { number: 2, start: "2:75" },
    ]);
    expect(() => parseQulBoundaryRows([{ hizb_number: 1 }], ["hizb_number"])).toThrow();
  });
});
