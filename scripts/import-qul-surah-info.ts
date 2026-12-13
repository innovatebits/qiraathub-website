import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { UNKNOWN_QURAN_RIGHTS_REVIEW } from "@qiraathub/quran-data";
import { parseSurahInfoResource } from "@qiraathub/quran-data/surah-info";

/**
 * Usage: bun run import:quran-surah-info <surah-info-english.json> [--trust-name-as-translation] [--out <file>]
 * File: QUL "Surah Info - English" JSON (https://qul.tarteel.ai/resources/surah-info/surah-info-english), rows with
 * `surah_number`, `surah_name`, `text`, `short_text`. `surah_name` is stored as the translated name only with
 * --trust-name-as-translation, after you have checked that it holds meanings such as "The Opener".
 */
const args = process.argv.slice(2);
const trust = args.includes("--trust-name-as-translation");
const outIndex = args.indexOf("--out");
const out = outIndex >= 0 ? args[outIndex + 1] : undefined;
const file = args.find((arg, index) => !arg.startsWith("--") && args[index - 1] !== "--out");

type Row = { surah_number?: number | string; surah_name?: string; text?: string; short_text?: string };

try {
  if (!file) throw new Error("Usage: import:quran-surah-info <file.json> [--trust-name-as-translation] [--out <file>]");
  const bytes = await readFile(resolve(file));
  const parsed = JSON.parse(bytes.toString("utf8")) as unknown;
  const rows: Row[] = Array.isArray(parsed) ? (parsed as Row[]) : Object.values(parsed as Record<string, Row>);
  const clean = (value: string | undefined) => value?.replace(/\s+/gu, " ").trim() || undefined;

  const surahs = rows.map((row, index) => {
    const number = Number(row.surah_number ?? index + 1);
    const shortText = clean(row.short_text) ?? clean(row.text);
    if (!Number.isInteger(number) || !shortText) throw new Error(`Row ${index + 1} has no surah number or text.`);
    const name = trust ? clean(row.surah_name) : undefined;
    const text = clean(row.text);
    return { number, ...(name ? { translatedName: name } : {}), shortText, ...(text ? { text } : {}) };
  });
  if (surahs.length !== 114) throw new Error(`Expected 114 surahs, received ${surahs.length}.`);

  const resource = parseSurahInfoResource({
    source: {
      source: "Quranic Universal Library (QUL)",
      edition: "Surah Info, English",
      license: null,
      url: "https://qul.tarteel.ai/resources/surah-info/surah-info-english",
      sha256: createHash("sha256").update(bytes).digest("hex"),
      verifiedAt: new Date().toISOString(),
      rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
    },
    surahs,
  });
  const target = resolve(out ?? "packages/quran-data/src/data/surah-info.json");
  await writeFile(target, `${JSON.stringify(resource, null, 2)}\n`, "utf8");
  console.log(`Imported ${resource.surahs.length} surah introductions into ${target}.`);
  console.log(`Check these before enabling surahDescriptions: surah 1 reads "${resource.surahs[0]?.shortText.slice(0, 120)}"`);
  console.log(trust ? `Translated name for surah 1: ${resource.surahs[0]?.translatedName}` : "Translated names were not imported.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unable to import QUL surah info.");
  process.exitCode = 1;
}
