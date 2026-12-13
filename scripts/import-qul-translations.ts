import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { UNKNOWN_QURAN_RIGHTS_REVIEW } from "@qiraathub/quran-data";
import listing from "../packages/quran-data/src/data/translation-listing.json";
import { buildTranslationBySurah, TranslationLibrarySchema } from "@qiraathub/quran-data/translation-library";

/**
 * Usage: bun run import:translations [folder] [--only slug,slug]
 * folder defaults to .staging/qul/translation. Each subfolder must be a QUL translation slug listed in
 * data/translation-listing.json (name and language come from the QUL listing; unlisted folders are skipped with a
 * warning rather than guessed). Takes the "-simple.json.zip" file and writes one file per surah under
 * apps/web/public/translations/<slug>/<surah>.json, then records the source in data/translation-library.json.
 */
const args = process.argv.slice(2);
const onlyIndex = args.indexOf("--only");
const only = onlyIndex >= 0 ? new Set((args[onlyIndex + 1] ?? "").split(",")) : null;
const folder = resolve(args.find((arg, index) => !arg.startsWith("--") && args[index - 1] !== "--only") ?? ".staging/qul/translation");
const known = listing as Record<string, { name: string; language: string }>;

try {
  const libraryPath = resolve("packages/quran-data/src/data/translation-library.json");
  const library = TranslationLibrarySchema.parse(JSON.parse(await readFile(libraryPath, "utf8")) as unknown);
  const sources = new Map(library.sources.map((entry) => [entry.id, entry]));
  let totalBytes = 0;

  for (const slug of (await readdir(folder)).sort()) {
    if (only && !only.has(slug)) continue;
    const meta = known[slug];
    if (!meta) {
      console.warn(`Skipped ${slug}: not in translation-listing.json (add its name and language from the QUL listing).`);
      continue;
    }
    const files = (await readdir(join(folder, slug))).filter((file) => file.endsWith("simple.json.zip"));
    if (files.length !== 1) {
      console.warn(`Skipped ${slug}: expected one simple.json.zip, found ${files.length}.`);
      continue;
    }
    try {
      const bytes = new Uint8Array(await readFile(join(folder, slug, files[0]!)));
      const entries = unzipSync(bytes);
      const names = Object.keys(entries);
      if (names.length !== 1 || !names[0]!.endsWith(".json")) throw new Error(`unexpected archive contents: ${names.join(", ")}`);
      const bySurah = buildTranslationBySurah(JSON.parse(strFromU8(entries[names[0]!]!)) as unknown);
      if (Object.keys(bySurah).length !== 114) throw new Error("not all 114 surahs present");

      const outDir = resolve("apps/web/public/translations", slug);
      await rm(outDir, { recursive: true, force: true });
      await mkdir(outDir, { recursive: true });
      for (const [surah, ayahs] of Object.entries(bySurah)) {
        const text = JSON.stringify(ayahs);
        totalBytes += text.length;
        await writeFile(join(outDir, `${surah}.json`), text, "utf8");
      }
      sources.set(slug, {
        id: slug,
        name: meta.name,
        language: meta.language,
        source: {
          source: "Quranic Universal Library (QUL)",
          edition: `${meta.name} (${meta.language}), simple JSON`,
          license: null,
          url: `https://qul.tarteel.ai/resources/translation/${slug}`,
          sha256: createHash("sha256").update(bytes).digest("hex"),
          verifiedAt: new Date().toISOString(),
          rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
        },
      });
      console.log(`OK   ${slug} (${meta.language})`);
    } catch (error) {
      console.warn(`Skipped ${slug}: ${error instanceof Error ? error.message : "import failed"}`);
    }
  }

  const result = TranslationLibrarySchema.parse({ sources: [...sources.values()].sort((a, b) => a.id.localeCompare(b.id)) });
  await writeFile(libraryPath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
  console.log(`${result.sources.length} translations in the library, ${(totalBytes / 1_048_576).toFixed(1)} MB written this run.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unable to import translations.");
  process.exitCode = 1;
}
