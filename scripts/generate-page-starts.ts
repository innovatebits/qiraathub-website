// Derives the 604-page "first verse on each page" index from the staged QUL page layout.
// Input:  .staging/generated/glyph-layout.json (git-ignored; run `bun run scripts/import-qul-glyph-layout.ts` first).
// Output: packages/quran-data/src/data/page-starts.json (committed: page number + surah:ayah only, no text or fonts).
// Rights for the QUL layout are unconfirmed; the output records that status and must be reviewed before release.
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { UNKNOWN_QURAN_RIGHTS_REVIEW } from "@qiraathub/quran-data";
import { derivePageStarts, parseQuranPageResource } from "@qiraathub/quran-data/pages";

const inputPath = resolve(".staging/generated/glyph-layout.json");
const outputPath = resolve("packages/quran-data/src/data/page-starts.json");

const layout = JSON.parse(await readFile(inputPath, "utf8")) as Parameters<typeof derivePageStarts>[0] & {
  layoutSource: { source: string; edition: string; url: string };
};

const resource = parseQuranPageResource({
  provenance: {
    sourceName: layout.layoutSource.source,
    sourceUrl: layout.layoutSource.url,
    edition: layout.layoutSource.edition,
    derivation: "Surah and ayah of the first word on each page's first ayah line. Page numbers and verse keys only.",
    retrievedOn: new Date().toISOString().slice(0, 10),
    license: null,
    licenseStatus: "unknown",
    rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  pages: derivePageStarts(layout),
});

await writeFile(outputPath, `${JSON.stringify(resource, null, 2)}\n`, "utf8");
console.log(`Wrote ${resource.pages.length} page starts to ${outputPath}`);
