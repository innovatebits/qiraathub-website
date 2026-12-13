import { Database } from "bun:sqlite";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { UNKNOWN_QURAN_RIGHTS_REVIEW } from "@qiraathub/quran-data";
import {
  buildTafsirBySurah,
  rowsFromQulJson,
  TafsirLibrarySchema,
  type TafsirRow,
} from "@qiraathub/quran-data/tafsir-text";

/**
 * Usage: bun run import:tafsirs <archive.json.zip|archive.db.zip> --id <slug> --name "<name>" --url <qul-page-url>
 * Converts a QUL tafsir (JSON or SQLite) into one file per surah under apps/web/public/tafsir/<id>/<surah>.json,
 * served as static assets (not bundled into the Worker), and records the source in data/tafsir-library.json.
 * HTML is reduced to plain text. Re-running with the same --id replaces that tafsir.
 */
const args = process.argv.slice(2);
const option = (name: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const archive = args.find((arg, index) => !arg.startsWith("--") && !args[index - 1]?.startsWith("--"));
const id = option("id");
const name = option("name");
const url = option("url");

try {
  if (!archive || !id || !name || !url || !/^[a-z0-9-]+$/u.test(id)) {
    throw new Error('Usage: import:tafsirs <archive.zip> --id <slug> --name "<name>" --url <url>');
  }
  const bytes = new Uint8Array(await readFile(resolve(archive)));
  const entries = unzipSync(bytes);
  const names = Object.keys(entries);
  const dataName = names.find((entry) => /\.(json|db)$/u.test(entry));
  if (!dataName || names.length !== 1) throw new Error(`Expected exactly one .json or .db file in the archive, found: ${names.join(", ")}`);
  const data = entries[dataName]!;

  let rows: TafsirRow[];
  if (dataName.endsWith(".json")) {
    rows = rowsFromQulJson(JSON.parse(strFromU8(data)) as unknown);
  } else {
    const temp = join(resolve("."), ".staging", `tafsir-${id}.db`);
    await writeFile(temp, data);
    const db = new Database(temp, { readonly: true });
    rows = (db.query("select ayah_key, group_ayah_key, text from tafsir").all() as Array<{ ayah_key: string; group_ayah_key: string; text: string }>).map(
      (row) => ({ key: row.ayah_key, groupKey: row.group_ayah_key, text: row.text }),
    );
    db.close();
    await rm(temp);
  }

  const bySurah = buildTafsirBySurah(rows);
  const outDir = resolve("apps/web/public/tafsir", id);
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  let total = 0;
  for (const [surah, entriesBySurah] of Object.entries(bySurah)) {
    const text = JSON.stringify(entriesBySurah);
    total += text.length;
    await writeFile(join(outDir, `${surah}.json`), text, "utf8");
  }
  if (Object.keys(bySurah).length !== 114) throw new Error(`Expected 114 surahs, received ${Object.keys(bySurah).length}.`);

  const libraryPath = resolve("packages/quran-data/src/data/tafsir-library.json");
  const library = TafsirLibrarySchema.parse(JSON.parse(await readFile(libraryPath, "utf8")) as unknown);
  const sources = [
    ...library.sources.filter((entry) => entry.id !== id),
    {
      id,
      name,
      source: {
        source: "Quranic Universal Library (QUL)",
        edition: name,
        license: null,
        url,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        verifiedAt: new Date().toISOString(),
        rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
      },
    },
  ];
  await writeFile(libraryPath, `${JSON.stringify(TafsirLibrarySchema.parse({ sources }), null, 2)}\n`, "utf8");
  console.log(`${name}: ${rows.length} rows, 114 surah files, ${(total / 1_048_576).toFixed(1)} MB in ${outDir}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unable to import tafsir.");
  process.exitCode = 1;
}
