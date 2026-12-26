import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * reader.ts and study.ts compile the whole Quran corpus, translations and tafsir (~6 MB of JSON) into whatever imports
 * them. Doing that in the Worker costs hundreds of ms of CPU per cold start and caused intermittent 503s, so the app must
 * use catalog.ts (light) and quranStore (shards) instead. Type-only imports are erased and are fine.
 */
const FORBIDDEN = /import\s+(?!type\b)[^;]*?from\s+["']@qiraathub\/quran-data\/(reader|study|study-import|shards-build)["']/u;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/u.test(entry.name) && !/\.test\.(ts|tsx)$/u.test(entry.name) ? [path] : [];
  });
}

describe("Worker bundle guard", () => {
  it("no app source imports the in-bundle Quran reader or study modules as values", () => {
    const root = join(__dirname, "..", "..");
    const offenders = sourceFiles(root).filter((file) => new RegExp(FORBIDDEN.source, "u").test(readFileSync(file, "utf8")));
    expect(offenders.map((file) => relative(root, file))).toEqual([]);
  });
});
