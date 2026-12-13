import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

/**
 * Builds the structure-only reference manifest (#13, ADR-015) from a Tanzil Quran XML export.
 *
 * Only the surah/ayah *structure* is read: per-surah ayah counts. No Quran text is copied into the
 * manifest, and nothing is normalized or repaired. The XML file itself is never committed (its
 * storage and redistribution are reviewed under #9); only its SHA-256 and retrieval metadata are.
 *
 * Usage: bun run scripts/build-structure-reference.ts <tanzil-uthmani.xml> <retrieved-yyyy-mm-dd>
 */
const [xmlArgument, retrievedAt] = process.argv.slice(2);
if (!xmlArgument || !retrievedAt || !/^\d{4}-\d{2}-\d{2}$/.test(retrievedAt)) {
  console.error(
    "Usage: build-structure-reference.ts <tanzil-uthmani.xml> <retrieved-yyyy-mm-dd>",
  );
  process.exit(1);
}

const bytes = await readFile(resolve(xmlArgument));
const xml = bytes.toString("utf8");

const counts: number[] = [];
let currentSurah = 0;
for (const match of xml.matchAll(
  /<sura\s+index="(\d+)"|<aya\s+index="(\d+)"/g,
)) {
  if (match[1] !== undefined) {
    currentSurah = Number(match[1]);
    if (currentSurah !== counts.length + 1) {
      console.error(
        `Unexpected surah index ${currentSurah} after ${counts.length} surahs.`,
      );
      process.exit(1);
    }
    counts.push(0);
  } else {
    const ayah = Number(match[2]);
    counts[currentSurah - 1] = (counts[currentSurah - 1] ?? 0) + 1;
    if (ayah !== counts[currentSurah - 1]) {
      console.error(
        `Surah ${currentSurah}: ayah index ${ayah} is not sequential in the source.`,
      );
      process.exit(1);
    }
  }
}

const manifest = {
  schemaVersion: 1,
  status: "candidate-structure-only",
  statusNote:
    "Structure-only corroboration. Not an approved canonical reference and not proof of canonical text equivalence; see docs/QURAN_CORPUS_VALIDATION.md and ADR-015.",
  reference: {
    name: "Tanzil Quran Text (Uthmani, Version 1.1)",
    publisher: "Tanzil Project",
    url: "https://tanzil.net/pub/download/index.php",
    attribution: "Tanzil Project, https://tanzil.net",
    artifact: "quranType=uthmani, outType=xml, default options",
    retrievedAt,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    textIncluded: false,
  },
  totalAyahs: counts.reduce((sum, count) => sum + count, 0),
  surahAyahCounts: counts,
};

const outputPath = resolve(
  "packages/quran-data/src/data/reference/tanzil-uthmani-1.1-structure.json",
);
await writeFile(outputPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `Wrote ${counts.length} surah counts (${manifest.totalAyahs} ayahs) to ${outputPath}`,
);
