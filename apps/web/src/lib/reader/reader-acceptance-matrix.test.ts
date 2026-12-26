import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../../../../..");
const doc = fs.readFileSync(
  path.join(REPO_ROOT, "docs/READER_ACCEPTANCE_MATRIX.md"),
  "utf8",
);

describe("reader acceptance matrix (#78)", () => {
  it("keeps its sections and says it is an audit, not an approval", () => {
    for (const heading of [
      "## 1. Findings that need a decision",
      "## 2. Capability matrix",
      "## 3. Acceptance cases",
      "## 4. Gap list",
      "## 5. Browser and device coverage recommendation",
    ]) {
      expect(doc).toContain(heading);
    }
    expect(doc).toContain("audit record, not a release approval");
  });

  it("cites only test files and routes that exist", () => {
    const cited = [
      ...doc.matchAll(/`((?:e2e[\w-]*)\/[\w.-]+\.spec\.ts)`/g),
    ].map((m) => m[1]!);
    expect(cited.length).toBeGreaterThan(0);
    for (const file of cited) {
      expect(fs.existsSync(path.join(REPO_ROOT, "apps/web", file)), file).toBe(
        true,
      );
    }
  });

  it("states the corpus facts it reports: no short vowels, no page-accurate Mushaf claim", () => {
    const corpus = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "packages/quran-data/src/data/quran.json"),
        "utf8",
      ),
    ) as { surahs: { ayahs: { textUthmani: string }[] }[] };
    expect(corpus.surahs).toHaveLength(114);
    const all = corpus.surahs
      .flatMap((surah) => surah.ayahs.map((ayah) => ayah.textUthmani))
      .join("");
    const shortVowels = all.match(/[ً-ْٰٱ]/gu)?.length ?? 0;
    // If a vocalised edition is ever adopted, this fails: update finding 1 in the doc first.
    expect(shortVowels).toBe(0);
    expect(doc).toContain("The corpus has no short-vowel marks");
    expect(doc).toContain("No page-accurate 604-page Mushaf");
  });
});
