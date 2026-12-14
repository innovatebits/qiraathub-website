import companionsJson from "./data/companions.json";
import quranJson from "./data/quran.json";
import tafsirExportJson from "./data/source/abridged-explanation-of-the-quran.json";
import englishWordByWordJson from "./data/source/english-wbw-translation.json";
import wordByWordValidationJson from "./data/word-by-word-validation.json";
import { SURAH_AYAH_COUNTS, type QuranCompanionBundle, type QuranCorpus, type QuranWordByWordValidation } from "./index";
import {
  SEARCH_ASSET_PATH,
  TRANSLATION_ID,
  TRANSLITERATION_ID,
  surahShardPath,
  tafsirShardPath,
  type SearchAsset,
  type SurahShard,
  type TafsirShard,
} from "./shards";
import { buildQulTafsirIndex } from "./study-import";

const surahOf = (key: string) => Number(key.split(":")[0]);

/**
 * Builds every shard file from the monolithic JSON. Build-time and test-time only: it imports all of the data, which is
 * exactly what the Worker must not do. Returns relative path -> JSON-serialisable value.
 */
export function buildShardFiles(): Record<string, unknown> {
  const corpus = quranJson as unknown as QuranCorpus;
  const companions = companionsJson as unknown as QuranCompanionBundle;
  const validation = wordByWordValidationJson as unknown as QuranWordByWordValidation;
  const glosses = englishWordByWordJson as unknown as Record<string, string>;
  const tafsir = buildQulTafsirIndex(tafsirExportJson as unknown) as Record<string, { text: string }>;

  const files: Record<string, unknown> = {};
  const search: SearchAsset = [];
  const translation = companions.translations.find((resource) => resource.id === TRANSLATION_ID);
  const transliteration = companions.transliterations.find((resource) => resource.id === TRANSLITERATION_ID);

  for (let surah = 1; surah <= SURAH_AYAH_COUNTS.length; surah += 1) {
    const corpusSurah = corpus.surahs[surah - 1];
    if (!corpusSurah) throw new Error(`Surah ${surah} is missing from the corpus.`);

    const pick = <T>(source: Record<string, T>): Record<string, T> => {
      const out: Record<string, T> = {};
      for (const [key, value] of Object.entries(source)) {
        if (surahOf(key) === surah) out[key.split(":").slice(1).join(":")] = value;
      }
      return out;
    };

    const shard: SurahShard = {
      ayahs: corpusSurah.ayahs.map(({ number, textUthmani }) => ({ number, textUthmani })),
      translations: Object.fromEntries(companions.translations.map((resource) => [resource.id, pick(resource.verses)])),
      transliterations: Object.fromEntries(
        companions.transliterations.map((resource) => [resource.id, pick(resource.verses)]),
      ),
      glosses: pick(glosses),
      wordCounts: pick(validation.wordCountsByVerse),
    };
    files[surahShardPath(surah)] = shard;
    files[tafsirShardPath(surah)] = pick(tafsir) satisfies TafsirShard;

    for (const ayah of corpusSurah.ayahs) {
      const key = `${surah}:${ayah.number}`;
      search.push([surah, ayah.number, ayah.textUthmani, translation?.verses[key] ?? null, transliteration?.verses[key] ?? null]);
    }
  }

  files[SEARCH_ASSET_PATH] = search;
  return files;
}
