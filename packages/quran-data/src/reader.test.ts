import { describe, expect, it } from "vitest";
import {
  isQuranContentDisplayPermitted,
  isQuranUsePermitted,
  QuranRightsReviewSchema,
  UNKNOWN_QURAN_RIGHTS_REVIEW,
} from "./index";
import {
  getAvailableTranslations,
  getAvailableTransliterations,
  getContentSources,
  getSurah,
  getSurahDetails,
  getSurahIndex,
  searchQuran,
} from "./reader";

describe("Quran reader data access", () => {
  it("returns the full surah index and protects optional companion text by default", () => {
    const surahs = getSurahIndex();
    const firstSurah = getSurah(1);

    expect(surahs).toHaveLength(114);
    expect(surahs[0]).toMatchObject({
      number: 1,
      nameArabic: "الفاتحة",
      nameTransliteration: "Al-Fātiĥah",
      ayahCount: 7,
    });
    expect(surahs[1]).toMatchObject({
      number: 2,
      nameArabic: "البقرة",
      nameTransliteration: "Al-Baqarah",
      ayahCount: 286,
    });
    expect(firstSurah?.ayahs[0]).toMatchObject({
      number: 1,
      translation: null,
      transliteration: null,
    });
    expect(getSurah(1, { translations: true, transliteration: true })?.ayahs[0]).toMatchObject({
      translation: "In the name of Allāh, the Entirely Merciful, the Especially Merciful.",
      transliteration: "Bismil laahir Rahmaanir Raheem",
    });
    expect(firstSurah?.ayahs[0]?.textUthmani).toMatch(/[\u0600-\u06ff]/u);
  });

  it("returns no surah for an invalid identifier", () => {
    expect(getSurah(0)).toBeUndefined();
    expect(getSurah(115)).toBeUndefined();
  });

  it("lists companion editions only when their feature is enabled", () => {
    expect(getAvailableTranslations()).toEqual([]);
    expect(getAvailableTranslations(true).map((item) => item.id)).toContain("saheeh-international");
    expect(getAvailableTransliterations()).toEqual([]);
    expect(getAvailableTransliterations(true).map((item) => item.id)).toContain(
      "english-transliteration-tajweed",
    );
  });

  it("includes each source and audio rights record exactly once", () => {
    const sources = getContentSources();

    expect(sources).toHaveLength(25);
    expect(new Set(sources.map((source) => source.id)).size).toBe(sources.length);
    expect(sources.find((source) => source.id === "qul-surah-metadata")).toMatchObject({
      kind: "surah-metadata",
      edition: "Surah names - quran-metadata (Surah by Surah), resource 70",
      rightsReview: { reviewStatus: "unreviewed" },
      integrity: { sha256: expect.any(String), verifiedAt: expect.any(String) },
    });
    expect(sources.find((source) => source.id === "quran-juz-boundaries")).toMatchObject({
      kind: "juz-metadata",
      edition: "Juz metadata returned by the endpoint's default configuration",
      rightsReview: { reviewStatus: "unreviewed" },
    });
    expect(sources.find((source) => source.id === "qul-surah-headers")).toMatchObject({
      kind: "surah-header",
      edition: expect.stringContaining("resource 592"),
      attributionNote: expect.stringContaining("CC BY 4.0"),
      rightsReview: { reviewStatus: "unreviewed" },
    });
    expect(sources.find((source) => source.id === "qul-abridged-explanation")).toMatchObject({
      kind: "tafsir",
      attributionNote: expect.stringContaining("could not be independently verified"),
      rightsReview: { reviewStatus: "unreviewed" },
    });
    expect(sources.find((source) => source.id === "english-word-by-word")).toMatchObject({
      kind: "word-by-word-translation",
      url: "https://qul.tarteel.ai/resources/translation/92",
      rightsReview: { permissions: { redistribution: "unknown" } },
    });
    expect(sources.filter((source) => source.kind === "audio")).toHaveLength(17);
    expect(sources.find((source) => source.id === "audio-provider-terms")).toMatchObject({
      rightsReview: { reviewStatus: "unreviewed" },
      integrity: null,
    });
  });

  it("searches core Arabic text and enabled companion editions", () => {
    const firstAyah = getSurah(1)?.ayahs[0];

    expect(searchQuran("In the name of Allāh")).toEqual([]);
    expect(searchQuran("Bismil laahir", 50, { transliteration: true })).not.toEqual([]);
    expect(searchQuran(firstAyah?.textUthmani ?? "")[0]).toMatchObject({
      surahNumber: 1,
      ayahNumber: 1,
      translation: null,
      transliteration: null,
    });
    expect(searchQuran("   ")).toEqual([]);
  });

  it("handles punctuation-only queries and the default result limit", () => {
    expect(searchQuran("!!!")).toEqual([]);
    expect(searchQuran("الله")).toHaveLength(50);
  });

  it("normalizes Arabic input variants for matching only", () => {
    const cases = [
      { query: "الْحَمْدُ", surahNumber: 1, ayahNumber: 2 },
      { query: "الـحمد", surahNumber: 1, ayahNumber: 2 },
      { query: "إياك نعبد", surahNumber: 1, ayahNumber: 5 },
      { query: "بالآخرة", surahNumber: 2, ayahNumber: 4 },
    ];

    for (const testCase of cases) {
      expect(searchQuran(testCase.query, 100)).toContainEqual(
        expect.objectContaining({
          surahNumber: testCase.surahNumber,
          ayahNumber: testCase.ayahNumber,
        }),
      );
    }
  });

  it("ranks exact and phrase matches stably", () => {
    const phraseResults = searchQuran("الرحمن الرحيم", 100);
    const firstOccurrence = phraseResults.findIndex(
      (result) => result.surahNumber === 1 && result.ayahNumber === 1,
    );
    const secondOccurrence = phraseResults.findIndex(
      (result) => result.surahNumber === 2 && result.ayahNumber === 163,
    );

    expect(phraseResults[0]).toMatchObject({ surahNumber: 1, ayahNumber: 3 });
    expect(firstOccurrence).toBeLessThan(secondOccurrence);
    expect(searchQuran("العلمين الحمد", 100)).toContainEqual(
      expect.objectContaining({ surahNumber: 1, ayahNumber: 2 }),
    );
    expect(searchQuran("الرحمن الرحيم", 1)[0]).toMatchObject({
      surahNumber: 1,
      ayahNumber: 3,
    });
  });

  it("preserves canonical text after normalized search", () => {
    const canonicalText = getSurah(1)?.ayahs[4]?.textUthmani;
    const result = searchQuran("إياك نعبد")[0];

    expect(result?.textUthmani).toBe(canonicalText);
    expect(getSurah(1)?.ayahs[4]?.textUthmani).toBe(canonicalText);
  });

  it("requires reviewed permission and resolved attribution for each intended use", () => {
    const permittedReview = QuranRightsReviewSchema.parse({
      reviewStatus: "reviewed",
      rightsHolder: "Synthetic rights holder",
      evidence: [{ kind: "terms", label: "Synthetic rights terms", url: "https://example.test/rights" }],
      attribution: { status: "not-required", text: null },
      reviewerRole: "qualified rights reviewer",
      reviewedAt: "2026-01-01T00:00:00.000Z",
      permissions: {
        publicDisplay: "permitted",
        redistribution: "unknown",
        offlineCaching: "unknown",
        commercialUse: "unknown",
      },
    });

    expect(isQuranUsePermitted(permittedReview, "publicDisplay")).toBe(true);
    expect(isQuranContentDisplayPermitted(permittedReview)).toBe(false);
    expect(isQuranUsePermitted(permittedReview, "offlineCaching")).toBe(false);
    const redistributedReview = QuranRightsReviewSchema.parse({
      ...permittedReview,
      permissions: { ...permittedReview.permissions, redistribution: "permitted" },
    });
    expect(isQuranContentDisplayPermitted(redistributedReview)).toBe(true);
    expect(isQuranUsePermitted(UNKNOWN_QURAN_RIGHTS_REVIEW, "publicDisplay")).toBe(false);
  });
});

describe("Surah details", () => {
  it("returns revelation place, juz and no bismillah heading for Al-Fatihah", () => {
    expect(getSurahDetails(1)).toMatchObject({
      number: 1,
      revelationPlace: "makkah",
      bismillahPre: false,
      bismillahText: null,
      startJuz: 1,
    });
  });

  it("takes the bismillah heading text from the corpus for surahs that open with it", () => {
    const details = getSurahDetails(2);
    expect(details?.bismillahPre).toBe(true);
    expect(details?.bismillahText).toBe(getSurah(1)?.ayahs[0]?.textUthmani);
    expect(details?.revelationPlace).toBe("madinah");
  });

  it("returns undefined for invalid surah numbers", () => {
    for (const value of [0, 115, 1.5, Number.NaN]) expect(getSurahDetails(value)).toBeUndefined();
  });
});
