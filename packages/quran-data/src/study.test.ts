import { describe, expect, it } from "vitest";
import { QuranStudyAyahPublicSchema } from "./index";
import { getPublicStudyAyah, getStudyAyah, getStudySources } from "./study";

describe("Quran study resource access", () => {
  it("does not return study text when disabled and serves enabled study source text", () => {
    expect(getStudyAyah(1, 1)).toBeUndefined();
    expect(getStudyAyah(1, 1, { tafsir: true })).toBeDefined();
    expect(getStudyAyah(1, 1, { wordByWord: true })).toBeDefined();
    expect(getStudyAyah(1, 1, { tafsir: true, wordByWord: true })).toBeDefined();
    expect(getPublicStudyAyah(1, 1, { tafsir: true, wordByWord: true })).toBeDefined();
  });

  it("validates a sanitized public payload without internal rights-review metadata", () => {
    const publicAyah = QuranStudyAyahPublicSchema.parse({
      surahNumber: 1,
      ayahNumber: 1,
      tafsir: null,
      words: [],
      missingGlossNumbers: [],
      sources: {
        tafsir: { url: "https://qul.tarteel.ai/resources/tafsir" },
        wordByWord: { url: "https://qul.tarteel.ai/resources/translation/92" },
      },
    });
    const serialized = JSON.stringify(publicAyah);

    expect(serialized).not.toContain("rightsReview");
    expect(serialized).not.toContain("license");
    expect(serialized).not.toContain("attributionNote");
    expect(serialized).not.toContain("unreviewed");
    expect(serialized).not.toContain("unknown");
  });

  it("rejects invalid Quran references and exposes study source records only internally", () => {
    expect(getStudyAyah(1, 8)).toBeUndefined();
    expect(getStudySources()).toMatchObject([
      { kind: "tafsir", source: { rightsReview: { reviewStatus: "unreviewed" } } },
      {
        kind: "word-by-word-translation",
        source: { rightsReview: { reviewStatus: "unreviewed" } },
      },
    ]);
  });
});