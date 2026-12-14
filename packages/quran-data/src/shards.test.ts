import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { SURAH_AYAH_COUNTS } from "./index";
import { getSurah as legacyGetSurah, searchQuran as legacySearch } from "./reader";
import { SHARD_BASE_PATH } from "./shards";
import { buildShardFiles } from "./shards-build";
import { createQuranStore } from "./store";
import { getStudyAyah as legacyStudy, getPublicStudyAyah as legacyPublicStudy } from "./study";

const shardDir = resolve(__dirname, "../../../apps/web/public", SHARD_BASE_PATH);
const readShard = async (path: string): Promise<unknown> => JSON.parse(readFileSync(join(shardDir, path), "utf8"));
const store = createQuranStore(readShard);

// These tests build or walk the whole dataset (the drift check alone took 9 s on a CI runner), so the 5 s default is too tight.
const SLOW = 120_000;

describe("generated shard files", () => {
  it("match the source data (run `bun run generate:quran-shards` if this fails)", () => {
    const built = buildShardFiles();
    expect(Object.keys(built)).toHaveLength(114 * 2 + 1);
    for (const [path, value] of Object.entries(built)) {
      expect(JSON.parse(readFileSync(join(shardDir, path), "utf8")), path).toEqual(value);
    }
  }, SLOW);
});

describe("store matches the in-bundle reader for every surah", () => {
  const surahs = SURAH_AYAH_COUNTS.map((_, index) => index + 1);
  const options = [{}, { translations: true }, { transliteration: true }, { translations: true, transliteration: true }];

  it.each(surahs)("getSurah(%i)", async (surah) => {
    for (const option of options) {
      expect(await store.getSurah(surah, option)).toEqual(legacyGetSurah(surah, option));
    }
  }, SLOW);

  it("rejects out-of-range surahs like the reader does", async () => {
    for (const surah of [0, 115, -1, 1.5, Number.NaN]) {
      expect(await store.getSurah(surah)).toBeUndefined();
      expect(legacyGetSurah(surah)).toBeUndefined();
    }
  });

  it("getStudyAyah / getPublicStudyAyah match for every ayah and option", async () => {
    const studyOptions = [{ wordByWord: true }, { tafsir: true }, { tafsir: true, wordByWord: true }, {}];
    for (const surah of surahs) {
      const count = SURAH_AYAH_COUNTS[surah - 1] ?? 0;
      for (let ayah = 1; ayah <= count; ayah += 1) {
        for (const option of studyOptions) {
          expect(await store.getStudyAyah(surah, ayah, option), `${surah}:${ayah}`).toEqual(legacyStudy(surah, ayah, option));
        }
        expect(await store.getPublicStudyAyah(surah, ayah, { wordByWord: true })).toEqual(
          legacyPublicStudy(surah, ayah, { wordByWord: true }),
        );
      }
    }
  }, SLOW);

  it("getWordGlosses equals per-ayah getPublicStudyAyah for every surah", async () => {
    for (const surah of surahs) {
      const expected: Record<number, (string | null)[]> = {};
      for (let ayah = 1; ayah <= (SURAH_AYAH_COUNTS[surah - 1] ?? 0); ayah += 1) {
        const words = legacyPublicStudy(surah, ayah, { wordByWord: true })?.words;
        if (words) expected[ayah] = words.map((word) => word.gloss);
      }
      expect(await store.getWordGlosses(surah), String(surah)).toEqual(expected);
    }
    expect(await store.getWordGlosses(0)).toBeUndefined();
  }, SLOW);

  it("rejects out-of-range ayahs like the reader does", async () => {
    for (const [surah, ayah] of [[1, 0], [1, 8], [114, 7], [0, 1], [2, 287], [1, 1.5]] as const) {
      expect(await store.getStudyAyah(surah, ayah, { wordByWord: true })).toBeUndefined();
      expect(legacyStudy(surah, ayah, { wordByWord: true })).toBeUndefined();
    }
  });

  it("searchQuran matches for a spread of queries and options", async () => {
    const queries = ["mercy", "الرحمن", "Allah", "in the name", "bismillah", "rahman", "light", "ayat al kursi", "ٱلْحَمْدُ", "  ", "zzzzqq", "day of judgment"];
    const searchOptions = [{}, { translations: true }, { transliteration: true }, { translations: true, transliteration: true }];
    for (const query of queries) {
      for (const option of searchOptions) {
        for (const limit of [5, 50, 1000, Number.NaN]) {
          expect(await store.searchQuran(query, limit, option), `${query} ${JSON.stringify(option)} ${limit}`).toEqual(
            legacySearch(query, limit, option),
          );
        }
      }
    }
  }, SLOW);

  it("does not cache a failed read", async () => {
    let calls = 0;
    const flaky = createQuranStore(async (path) => {
      calls += 1;
      if (calls === 1) throw new Error("boom");
      return readShard(path);
    });
    await expect(flaky.getSurah(1)).rejects.toThrow("boom");
    expect((await flaky.getSurah(1))?.ayahs).toHaveLength(7);
  });
});
