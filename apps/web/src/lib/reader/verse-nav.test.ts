import { describe, expect, it } from "vitest";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { neighbouringVerses, versePath } from "./verse-nav";

const counts = getSurahIndex().map((surah) => surah.ayahCount);

describe("neighbouringVerses", () => {
  it("moves within a surah", () => {
    expect(neighbouringVerses({ surah: 2, ayah: 10 }, counts)).toEqual({
      previous: { surah: 2, ayah: 9 },
      next: { surah: 2, ayah: 11 },
    });
  });

  it("crosses surah boundaries in both directions", () => {
    expect(neighbouringVerses({ surah: 1, ayah: 7 }, counts).next).toEqual({ surah: 2, ayah: 1 });
    expect(neighbouringVerses({ surah: 2, ayah: 1 }, counts).previous).toEqual({ surah: 1, ayah: 7 });
  });

  it("has no previous at 1:1 and no next at 114:6", () => {
    expect(neighbouringVerses({ surah: 1, ayah: 1 }, counts).previous).toBeNull();
    expect(neighbouringVerses({ surah: 114, ayah: counts[113]! }, counts).next).toBeNull();
  });

  it("returns nothing for a verse that does not exist", () => {
    expect(neighbouringVerses({ surah: 1, ayah: 8 }, counts)).toEqual({ previous: null, next: null });
    expect(neighbouringVerses({ surah: 115, ayah: 1 }, counts)).toEqual({ previous: null, next: null });
  });

  it("builds the verse path", () => {
    expect(versePath({ surah: 2, ayah: 255 })).toBe("/surah/2/255");
  });
});
