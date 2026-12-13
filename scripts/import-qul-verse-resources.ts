import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { UNKNOWN_QURAN_RIGHTS_REVIEW } from "@qiraathub/quran-data";
import { buildQulTafsirIndex } from "@qiraathub/quran-data/study-import";
import {
  isVerseResourceKind,
  parseVerseResourceFile,
  type VerseResourceFile,
} from "@qiraathub/quran-data/verse-resources";

/**
 * Usage: bun run import:verse-resources <kind> <file.json> --id <source-id> --name "<display name>" --url <source-url>
 *          [--format qul-tafsir|simple] [--out <file>]
 * kind: tafsir | lessons | reflections | answers | hadith | related.
 * Formats: `qul-tafsir` is a QUL tafsir JSON export (https://qul.tarteel.ai/resources/tafsir). `simple` is
 * { "1:1": "text" } or { "1:1": [{ "title": "...", "body": "...", "url": "https://..." }] }.
 * Importing the same --id again replaces that source's entries and keeps the others.
 */
const args = process.argv.slice(2);
function option(name: string) {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : undefined;
}
const [kind, file] = args;
const id = option("id");
const name = option("name");
const url = option("url");
const format = option("format") ?? (kind === "tafsir" ? "qul-tafsir" : "simple");

try {
  if (!kind || !isVerseResourceKind(kind) || !file || !id || !name || !url) {
    throw new Error('Usage: import:verse-resources <kind> <file.json> --id <id> --name "<name>" --url <url> [--format qul-tafsir|simple] [--out <file>]');
  }
  const bytes = await readFile(resolve(file));
  const input = JSON.parse(bytes.toString("utf8")) as unknown;

  const entries: Array<[string, { sourceId: string; title?: string; body: string; url?: string }]> = [];
  if (format === "qul-tafsir") {
    const index = buildQulTafsirIndex(input);
    for (const [key, value] of Object.entries(index)) {
      const text = value.text;
      entries.push([key, { sourceId: id, body: text }]);
    }
  } else {
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      const items = Array.isArray(value) ? value : [value];
      for (const item of items) {
        const row = typeof item === "string" ? { body: item } : (item as { title?: string; body: string; url?: string });
        entries.push([key, { sourceId: id, ...(row.title ? { title: row.title } : {}), body: row.body, ...(row.url ? { url: row.url } : {}) }]);
      }
    }
  }

  const target = resolve(option("out") ?? `packages/quran-data/src/data/verse-resources/${kind}.json`);
  const existing = parseVerseResourceFile(JSON.parse(await readFile(target, "utf8")) as unknown);
  const verses: VerseResourceFile["verses"] = {};
  for (const [key, list] of Object.entries(existing.verses)) {
    const kept = list.filter((entry) => entry.sourceId !== id);
    if (kept.length > 0) verses[key] = kept;
  }
  for (const [key, entry] of entries) (verses[key] ??= []).push(entry);

  const sources = [
    ...existing.sources.filter((source) => source.id !== id),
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
  const result = parseVerseResourceFile({ kind, sources, verses });
  const text = `${JSON.stringify(result, null, 2)}\n`;
  await writeFile(target, text, "utf8");
  console.log(`Imported ${entries.length} entries for "${name}" into ${target} (${(text.length / 1_048_576).toFixed(1)} MB).`);
  if (text.length > 20 * 1_048_576) console.warn("This file is large; every Worker request bundles it. Consider object storage before enabling.");
  console.log("Record the source and its rights in docs/CONTENT_RIGHTS_REGISTER.md before enabling verseResources.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unable to import verse resources.");
  process.exitCode = 1;
}
