import tafsirExportJson from "./data/source/abridged-explanation-of-the-quran.json";
import englishWordByWordJson from "./data/source/english-wbw-translation.json";
import tafsirMetadataJson from "./data/tafsir-source.json";
import wordByWordMetadataJson from "./data/word-by-word-source.json";
import wordByWordValidationJson from "./data/word-by-word-validation.json";
import {
  QuranTafsirExportSchema,
  QuranTafsirMetadataSchema,
  QuranStudyAyahSchema,
  QuranStudyAyahPublicSchema,
  QuranWordByWordExportSchema,
  QuranWordByWordMetadataSchema,
  QuranWordByWordValidationSchema,
  isQuranContentDisplayPermitted,
  type QuranSource,
  type QuranStudyAyah,
} from "./index";
import { getSurah } from "./reader";
import { buildQulTafsirIndex } from "./study-import";

const tafsir = QuranTafsirExportSchema.parse(buildQulTafsirIndex(tafsirExportJson as unknown));
const englishWordByWord = QuranWordByWordExportSchema.parse(englishWordByWordJson as unknown);
const tafsirMetadata = QuranTafsirMetadataSchema.parse(tafsirMetadataJson as unknown);
const wordByWordMetadata = QuranWordByWordMetadataSchema.parse(wordByWordMetadataJson as unknown);
const wordByWordValidation = QuranWordByWordValidationSchema.parse(wordByWordValidationJson as unknown);

export interface QuranStudySource {
  id: string;
  name: string;
  kind: "tafsir" | "word-by-word-translation";
  source: QuranSource;
}

export function getStudyAyah(
  surahNumber: number,
  ayahNumber: number,
  options: { tafsir?: boolean; wordByWord?: boolean } = {},
): QuranStudyAyah | undefined {
  const surah = getSurah(surahNumber);
  if (!surah || !surah.ayahs.some((ayah) => ayah.number === ayahNumber)) return undefined;

  const showTafsir =
    options.tafsir === true &&
    isQuranContentDisplayPermitted(tafsirMetadata.source.rightsReview);
  const showWordByWord =
    options.wordByWord === true &&
    isQuranContentDisplayPermitted(wordByWordMetadata.source.rightsReview);
  if (!showTafsir && !showWordByWord) return undefined;

  const verseKey = `${surahNumber}:${ayahNumber}`;
  const wordCount = wordByWordValidation.wordCountsByVerse[verseKey];
  const verseTafsir = tafsir[verseKey];
  if ((showTafsir && !verseTafsir) || (showWordByWord && !wordCount)) return undefined;

  const words = showWordByWord
    ? Array.from({ length: wordCount ?? 0 }, (_, index) => {
        const number = index + 1;
        return {
          number,
          gloss: englishWordByWord[`${verseKey}:${number}`] ?? null,
        };
      })
    : [];

  return QuranStudyAyahSchema.parse({
    surahNumber,
    ayahNumber,
    tafsir: showTafsir ? verseTafsir.text : null,
    words: showWordByWord ? words : [],
    missingGlossNumbers: showWordByWord
      ? words.filter((word) => word.gloss === null).map((word) => word.number)
      : [],
    sources: {
      tafsir: tafsirMetadata.source,
      wordByWord: wordByWordMetadata.source,
    },
  });
}

/**
 * Build the learner-facing response without exposing internal source-rights workflow metadata.
 */
export function getPublicStudyAyah(
  surahNumber: number,
  ayahNumber: number,
  options: { tafsir?: boolean; wordByWord?: boolean } = {},
) {
  const studyAyah = getStudyAyah(surahNumber, ayahNumber, options);
  if (!studyAyah) return undefined;

  return QuranStudyAyahPublicSchema.parse({
    surahNumber: studyAyah.surahNumber,
    ayahNumber: studyAyah.ayahNumber,
    tafsir: studyAyah.tafsir,
    words: studyAyah.words,
    missingGlossNumbers: studyAyah.missingGlossNumbers,
    sources: {
      tafsir: { url: studyAyah.sources.tafsir.url },
      wordByWord: { url: studyAyah.sources.wordByWord.url },
    },
  });
}

export function getStudySources(): QuranStudySource[] {
  return [
    {
      id: tafsirMetadata.id,
      name: tafsirMetadata.name,
      kind: tafsirMetadata.kind,
      source: tafsirMetadata.source,
    },
    {
      id: wordByWordMetadata.id,
      name: wordByWordMetadata.name,
      kind: wordByWordMetadata.kind,
      source: wordByWordMetadata.source,
    },
  ];
}