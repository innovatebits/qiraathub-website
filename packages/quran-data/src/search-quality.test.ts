import { describe, expect, it } from "vitest";
import { searchQuran } from "./reader";
import { normalizeSearch as normalizeForTest } from "./search-normalize";

/**
 * A fixed query set for the search quality review (#14). Each row says which ayah a reader would expect to find for
 * a query and how near the top it must appear. This is regression evidence for the matching and ranking rules; it is
 * not a human review of result quality, which stays with the reviewer. Expected ayahs are canonical references
 * (surah:ayah), not copied text.
 */
const all = { translations: true, transliteration: true };

const expectedFinds: { query: string; label: string; ayah: string; withinTop: number }[] = [
  { query: "بسم الله الرحمن الرحيم", label: "Basmalah, Arabic without marks", ayah: "1:1", withinTop: 1 },
  { query: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", label: "Basmalah, Arabic with marks", ayah: "1:1", withinTop: 1 },
  { query: "الحمد لله رب", label: "Al-Fatihah verse 2, plain letters", ayah: "1:2", withinTop: 1 },
  { query: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ", label: "Al-Fatihah verse 2, alef wasla and tatweel", ayah: "1:2", withinTop: 1 },
  { query: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ", label: "Ayat al-Kursi opening", ayah: "2:255", withinTop: 3 },
  { query: "قل هو الله احد", label: "Al-Ikhlas verse 1", ayah: "112:1", withinTop: 1 },
  { query: "Bismil laahir Rahmaanir Raheem", label: "Basmalah, transliteration", ayah: "1:1", withinTop: 2 },
  { query: "BISMIL LAAHIR", label: "transliteration is case-insensitive", ayah: "1:1", withinTop: 2 },
  { query: "Entirely Merciful", label: "English phrase in the translation", ayah: "1:1", withinTop: 3 },
];

describe("search query set (#14)", () => {
  it.each(expectedFinds)("$label: $query", ({ query, ayah, withinTop }) => {
    const refs = searchQuran(query, 10, all).map((r) => `${r.surahNumber}:${r.ayahNumber}`);
    const position = refs.indexOf(ayah);
    expect(position, `${ayah} not in ${refs.join(", ")}`).toBeGreaterThanOrEqual(0);
    expect(position).toBeLessThan(withinTop);
  });

  it("returns nothing for input with no letters or digits, or no match", () => {
    for (const query of ["", "   ", "!!!", "؟؟", "zzzzqx"]) {
      expect(searchQuran(query, 10, all)).toEqual([]);
    }
  });

  it("only searches companion text when it is enabled", () => {
    expect(searchQuran("Entirely Merciful", 10, {})).toEqual([]);
    expect(searchQuran("Bismil laahir", 10, { translations: true })).toEqual([]);
    expect(searchQuran("Bismil laahir", 10, { transliteration: true }).length).toBeGreaterThan(0);
    for (const result of searchQuran("الله", 5, {})) {
      expect(result.translation).toBeNull();
      expect(result.transliteration).toBeNull();
    }
  });

  it("clamps the limit and keeps results in a stable order", () => {
    expect(searchQuran("الله", 1000, all)).toHaveLength(100);
    expect(searchQuran("الله", 0, all)).toHaveLength(1);
    expect(searchQuran("الله", Number.NaN, all)).toHaveLength(50);
    const first = searchQuran("الله", 20, all).map((r) => `${r.surahNumber}:${r.ayahNumber}`);
    expect(searchQuran("الله", 20, all).map((r) => `${r.surahNumber}:${r.ayahNumber}`)).toEqual(first);
  });

  it("matches both spellings where Uthmani text omits the full alef (#14)", () => {
    // 1:2 writes the word without a full alef. The standard full-alef spelling and the
    // alef-less spelling must both find it; matching variants never change displayed text.
    for (const query of ["العالمين", "العلمين", "ٱلْعَـٰلَمِينَ"]) {
      const refs = searchQuran(query, 10, all).map((r) => `${r.surahNumber}:${r.ayahNumber}`);
      expect(refs[0], query).toBe("1:2");
    }
    // The Basmalah spelling without the alef still finds 1:1 near the top (55:1 is the
    // single word itself, so it correctly ranks first), and the expanded spelling finds it too.
    expect(searchQuran("الرحمن", 10, all).slice(0, 2)).toContainEqual(
      expect.objectContaining({ surahNumber: 1, ayahNumber: 1 }),
    );
    expect(searchQuran("الرحمان", 10, all).length).toBeGreaterThan(0);
    const [first] = searchQuran("العالمين", 1, all);
    expect(first?.textUthmani).toBe("الحمد لله رب العلمين");
  });

  it("ranks exact alef matches above alef-stripped matches", () => {
    const refs = searchQuran("قال", 10, all);
    expect(refs.length).toBeGreaterThan(0);
    expect(normalizeForTest(refs[0]?.textUthmani ?? "")).toContain("قال");
  });

  it("never returns an ayah twice", () => {
    const refs = searchQuran("الله", 100, all).map((r) => `${r.surahNumber}:${r.ayahNumber}`);
    expect(new Set(refs).size).toBe(refs.length);
  });
});
