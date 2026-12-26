// Builds the compact per-ayah QPC V2 glyph dataset the web app ships (read at runtime, no file system needed).
// Input:  .staging/generated/glyph-layout.json (from `bun run scripts/import-qul-glyph-layout.ts`).
// Output: apps/web/src/data/glyph-words.json
//   { "<surah>": { "<ayah>": { "g": "glyph glyph ...", "p": [page per word] } } }
// The page fonts are copied separately to apps/web/public/fonts/qpc-v2/p<page>.woff2.
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { RawLayout } from "../apps/web/src/lib/reader/dev-mushaf";

const layout = JSON.parse(await readFile(resolve(".staging/generated/glyph-layout.json"), "utf8")) as RawLayout;

const pageOfWord = new Uint16Array(layout.words.length + 1);
for (const page of layout.pages) {
  for (const line of page.lines) {
    if (line.type !== "ayah" || line.firstWordId === null || line.lastWordId === null) continue;
    for (let id = line.firstWordId; id <= line.lastWordId; id += 1) pageOfWord[id] = page.page;
  }
}

const out: Record<string, Record<string, { g: string[]; p: number[] }>> = {};
for (const word of layout.words) {
  const page = pageOfWord[word.id];
  if (!page) throw new Error(`Word ${word.id} has no page`);
  const ayah = ((out[word.surah] ??= {})[word.ayah] ??= { g: [], p: [] });
  ayah.g.push(word.glyph);
  ayah.p.push(page);
}

const compact: Record<string, Record<string, { g: string; p: number[] }>> = {};
let ayahs = 0;
for (const [surah, byAyah] of Object.entries(out)) {
  compact[surah] = {};
  for (const [ayah, value] of Object.entries(byAyah)) {
    if (value.g.some((glyph) => /\s/u.test(glyph))) throw new Error(`Glyph with whitespace at ${surah}:${ayah}`);
    compact[surah]![ayah] = { g: value.g.join(" "), p: value.p };
    ayahs += 1;
  }
}
if (Object.keys(compact).length !== 114 || ayahs !== 6236) throw new Error(`Unexpected shape: ${Object.keys(compact).length} surahs, ${ayahs} ayahs`);

await writeFile(resolve("apps/web/src/data/glyph-words.json"), JSON.stringify(compact));
console.log(`Wrote ${ayahs} ayahs, ${layout.words.length} words.`);
