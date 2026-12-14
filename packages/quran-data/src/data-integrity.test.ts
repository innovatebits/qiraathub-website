import { describe, expect, it } from "vitest";
import companionsJson from "./data/companions.json";
import quranJson from "./data/quran.json";
import tafsirExportJson from "./data/source/abridged-explanation-of-the-quran.json";
import englishWordByWordJson from "./data/source/english-wbw-translation.json";
import surahHeaderSourceJson from "./data/surah-header-source.json";
import surahMetadataJson from "./data/surah-metadata.json";
import tafsirMetadataJson from "./data/tafsir-source.json";
import wordByWordMetadataJson from "./data/word-by-word-source.json";
import wordByWordValidationJson from "./data/word-by-word-validation.json";
import {
  QuranCompanionBundleSchema,
  QuranCorpusSchema,
  QuranSourceSchema,
  QuranSurahMetadataSchema,
  QuranTafsirExportSchema,
  QuranTafsirMetadataSchema,
  QuranWordByWordExportSchema,
  QuranWordByWordMetadataSchema,
  QuranWordByWordValidationSchema,
  SURAH_AYAH_COUNTS,
} from "./index";
import { buildQulTafsirIndex } from "./study-import";

/**
 * reader.ts and study.ts read this JSON as already-valid data instead of parsing it with Zod on every Worker cold
 * start. These tests are what makes that safe: each file must pass its schema, and parsing must not change it (so a
 * cast is equivalent to a parse).
 */
describe("bundled Quran data matches its schemas", () => {
  const cases: [string, { parse: (value: unknown) => unknown }, unknown][] = [
    ["quran.json", QuranCorpusSchema, quranJson],
    ["companions.json", QuranCompanionBundleSchema, companionsJson],
    ["surah-metadata.json", QuranSurahMetadataSchema, surahMetadataJson],
    ["surah-header-source.json", QuranSourceSchema, surahHeaderSourceJson],
    ["tafsir-source.json", QuranTafsirMetadataSchema, tafsirMetadataJson],
    ["word-by-word-source.json", QuranWordByWordMetadataSchema, wordByWordMetadataJson],
    ["word-by-word-validation.json", QuranWordByWordValidationSchema, wordByWordValidationJson],
    ["english-wbw-translation.json", QuranWordByWordExportSchema, englishWordByWordJson],
    ["tafsir (built index)", QuranTafsirExportSchema, buildQulTafsirIndex(tafsirExportJson as unknown)],
  ];

  it.each(cases)("%s parses and is unchanged by parsing", (_name, schema, json) => {
    expect(schema.parse(json)).toEqual(json);
  });

  it("corpus ayah counts match SURAH_AYAH_COUNTS (getSurahSummary relies on it)", () => {
    const corpus = QuranCorpusSchema.parse(quranJson);
    expect(corpus.surahs.map((surah) => surah.ayahs.length)).toEqual([...SURAH_AYAH_COUNTS]);
  });
});
