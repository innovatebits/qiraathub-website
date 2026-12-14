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
  type QuranSource,
  type QuranStudyAyah,
} from "./index";
import { lazy } from "./lazy";
import { getSurah } from "./reader";
import { buildQulTafsirIndex } from "./study-import";

const getTafsir = lazy(() => QuranTafsirExportSchema.parse(buildQulTafsirIndex(tafsirExportJson as unknown)));
const getEnglishWordByWord = lazy(() => QuranWordByWordExportSchema.parse(englishWordByWordJson as unknown));
const getTafsirMetadata = lazy(() => QuranTafsirMetadataSchema.parse(tafsirMetadataJson as unknown));
const getWordByWordMetadata = lazy(() => QuranWordByWordMetadataSchema.parse(wordByWordMetadataJson as unknown));
const getWordByWordValidation = lazy(() => QuranWordByWordValidationSchema.parse(wordByWordValidationJson as unknown));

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

  const showTafsir = options.tafsir === true;
  const showWordByWord = options.wordByWord === true;
  if (!showTafsir && !showWordByWord) return undefined;

  const verseKey = `${surahNumber}:${ayahNumber}`;
  const wordCount = getWordByWordValidation().wordCountsByVerse[verseKey];
  const verseTafsir = getTafsir()[verseKey];
  if ((showTafsir && !verseTafsir) || (showWordByWord && !wordCount)) return undefined;

  const words = showWordByWord
    ? Array.from({ length: wordCount ?? 0 }, (_, index) => {
        const number = index + 1;
        return {
          number,
          gloss: getEnglishWordByWord()[`${verseKey}:${number}`] ?? null,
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
      tafsir: getTafsirMetadata().source,
      wordByWord: getWordByWordMetadata().source,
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
      id: getTafsirMetadata().id,
      name: getTafsirMetadata().name,
      kind: getTafsirMetadata().kind,
      source: getTafsirMetadata().source,
    },
    {
      id: getWordByWordMetadata().id,
      name: getWordByWordMetadata().name,
      kind: getWordByWordMetadata().kind,
      source: getWordByWordMetadata().source,
    },
  ];
}