import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { UNKNOWN_QURAN_RIGHTS_REVIEW } from "@qiraathub/quran-data";
import listing from "../packages/quran-data/src/data/transliteration-listing.json";
import { htmlToPlainText } from "@qiraathub/quran-data/tafsir-text";
import { buildTranslationBySurah, TranslationLibrarySchema } from "@qiraathub/quran-data/translation-library";

/**
 * Usage: bun run import:transliterations [folder]   (default .staging/qul/transliteration)
 * Imports the verse-level files named in data/transliteration-listing.json into
 * apps/web/public/transliterations/<slug>/<surah>.json and records them in data/transliteration-library.json.
 * Markup (<u>, <b>) is reduced to plain text. Word-level and empty files are not in the listing and are ignored.
 */
const folder = resolve(process.argv[2] ?? ".staging/qul/transliteration");
const known = listing as Record<string, { name: string; language: string; file: string }>;

try {
  const libraryPath = resolve("packages/quran-data/src/data/transliteration-library.json");
  const library = TranslationLibrarySchema.parse(JSON.parse(await readFile(libraryPath, "utf8")) as unknown);
  const sources = new Map(library.sources.map((entry) => [entry.id, entry]));

  for (const [slug, meta] of Object.entries(known)) {
    try {
      const bytes = new Uint8Array(await readFile(join(folder, slug, meta.file)));
      const entries = unzipSync(bytes);
      const names = Object.keys(entries);
      if (names.length !== 1 || !names[0]!.endsWith(".json")) throw new Error(`unexpected archive contents: ${names.join(", ")}`);
      const bySurah = buildTranslationBySurah(JSON.parse(strFromU8(entries[names[0]!]!)) as unknown, htmlToPlainText);
      if (Object.keys(bySurah).length !== 114) throw new Error("not all 114 surahs present");
      const outDir = resolve("apps/web/public/transliterations", slug);
      await rm(outDir, { recursive: true, force: true });
      await mkdir(outDir, { recursive: true });
      for (const [surah, ayahs] of Object.entries(bySurah)) await writeFile(join(outDir, `${surah}.json`), JSON.stringify(ayahs), "utf8");
      sources.set(slug, {
        id: slug,
        name: meta.name,
        language: meta.language,
        source: {
          source: "Quranic Universal Library (QUL)",
          edition: `${meta.name}`,
          license: null,
          url: `https://qul.tarteel.ai/resources/transliteration/${slug}`,
          sha256: createHash("sha256").update(bytes).digest("hex"),
          verifiedAt: new Date().toISOString(),
          rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
        },
      });
      console.log(`OK   ${slug}`);
    } catch (error) {
      console.warn(`Skipped ${slug}: ${error instanceof Error ? error.message : "import failed"}`);
    }
  }
  const result = TranslationLibrarySchema.parse({ sources: [...sources.values()].sort((a, b) => a.id.localeCompare(b.id)) });
  await writeFile(libraryPath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
  console.log(`${result.sources.length} transliterations in the library.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unable to import transliterations.");
  process.exitCode = 1;
}
