// Builds the QPC V2 glyph + page layout dataset from files downloaded from QUL.
// Input:  .staging/qul/** (git-ignored; licences are "not yet confirmed").
// Output: .staging/generated/glyph-layout.json (git-ignored until rights are recorded).
import { Database } from "bun:sqlite";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { UNKNOWN_QURAN_RIGHTS_REVIEW, type QuranSource } from "@qiraathub/quran-data";
import { buildGlyphLayout, type GlyphLayoutRow } from "@qiraathub/quran-data/glyph";

const staging = resolve(".staging/qul");
const glyphPath = resolve(staging, "qpc-v2-word-by-word/extracted/qpc-v2.json");
const hafsPath = resolve(staging, "hafs-word-by-word/extracted/qpc-hafs-word-by-word.json");
const layoutPath = resolve(staging, "kfgqpc-v2-layout/extracted/qpc-v2-15-lines.db");
const outputPath = resolve(".staging/generated/glyph-layout.json");

async function sourceFor(path: string, edition: string, url: string): Promise<QuranSource> {
  return {
    source: "Quranic Universal Library (QUL)",
    edition,
    license: null,
    url,
    sha256: createHash("sha256").update(await readFile(path)).digest("hex"),
    verifiedAt: new Date().toISOString(),
    rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
  };
}

try {
  const [glyphText, hafsText] = await Promise.all([readFile(glyphPath, "utf8"), readFile(hafsPath, "utf8")]);

  const db = new Database(layoutPath, { readonly: true });
  const rows = db
    .query(
      "SELECT page_number, line_number, line_type, is_centered, first_word_id, last_word_id, surah_number FROM pages",
    )
    .all() as GlyphLayoutRow[];
  db.close();

  const layout = buildGlyphLayout(JSON.parse(glyphText) as unknown, JSON.parse(hafsText) as unknown, rows, {
    glyph: await sourceFor(glyphPath, "QPC V2 Glyph, Word by Word", "https://qul.tarteel.ai/resources/quran-script/qpc-v2-glyph-word-by-word"),
    layout: await sourceFor(layoutPath, "KFGQPC V2 layout (1421H print)", "https://qul.tarteel.ai/resources/mushaf-layout/kfgqpc-v2-layout-1421h-print"),
    text: await sourceFor(hafsPath, "KFGQPC Hafs script, Word by Word", "https://qul.tarteel.ai/resources/quran-script/kfgqpc-hafs-script-word-by-word"),
  });

  await mkdir(resolve(".staging/generated"), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(layout)}\n`, "utf8");
  console.log(`Wrote ${layout.words.length} words on ${layout.pages.length} pages to ${outputPath}.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unable to build the glyph layout.");
  process.exitCode = 1;
}
