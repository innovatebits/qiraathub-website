import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SURAH_AYAH_COUNTS } from "./index";
import {
  compareConstantsToReference,
  compareCorpusStructure,
  StructureReferenceSchema,
  validateStructureReference,
  type StructureReference,
} from "./structure-reference";

const referencePath = new URL(
  "./data/reference/tanzil-uthmani-1.1-structure.json",
  import.meta.url,
);
const corpusPath = new URL("./data/quran.json", import.meta.url);

const reference = StructureReferenceSchema.parse(
  JSON.parse(readFileSync(referencePath, "utf8")),
);

function syntheticCorpus() {
  return {
    surahs: SURAH_AYAH_COUNTS.map((count, index) => ({
      number: index + 1,
      ayahs: Array.from({ length: count }, (_, i) => ({ number: i + 1 })),
    })),
  };
}

const invariants = (issues: { invariant: string }[]) =>
  issues.map((issue) => issue.invariant);

describe("structure reference manifest (#13)", () => {
  it("is structure-only, carries provenance and contains no text", () => {
    expect(reference.status).toBe("candidate-structure-only");
    expect(reference.reference.textIncluded).toBe(false);
    expect(reference.reference.sha256).toHaveLength(64);
    expect(Object.keys(reference)).not.toContain("surahs");
  });

  it("is internally consistent: 114 surahs summing to 6,236 ayahs", () => {
    expect(validateStructureReference(reference)).toEqual([]);
  });

  it("agrees with the SURAH_AYAH_COUNTS constants", () => {
    expect(compareConstantsToReference(reference)).toEqual([]);
  });

  it("agrees with the checked-in corpus structure", () => {
    const corpus = JSON.parse(readFileSync(corpusPath, "utf8"));
    expect(compareCorpusStructure(corpus, reference)).toEqual([]);
  });
});

describe("structure comparison rejects corrupted fixtures", () => {
  it("accepts a complete synthetic corpus", () => {
    expect(compareCorpusStructure(syntheticCorpus(), reference)).toEqual([]);
  });

  it("reports a missing ayah by stable identity", () => {
    const corpus = syntheticCorpus();
    corpus.surahs[1]!.ayahs.splice(9, 1); // removes 2:10
    const issues = compareCorpusStructure(corpus, reference);
    expect(issues).toContainEqual(
      expect.objectContaining({ id: "2:10", invariant: "ayah-present" }),
    );
    expect(invariants(issues)).toContain("ayah-count");
  });

  it("reports a duplicate ayah", () => {
    const corpus = syntheticCorpus();
    corpus.surahs[0]!.ayahs[3]!.number = 3; // 1:4 becomes a second 1:3
    const issues = compareCorpusStructure(corpus, reference);
    expect(issues).toContainEqual(
      expect.objectContaining({ id: "1:3", invariant: "ayah-unique" }),
    );
    expect(issues).toContainEqual(
      expect.objectContaining({ id: "1:4", invariant: "ayah-present" }),
    );
  });

  it("reports an out-of-range extra ayah", () => {
    const corpus = syntheticCorpus();
    corpus.surahs[0]!.ayahs.push({ number: 8 });
    const issues = compareCorpusStructure(corpus, reference);
    expect(issues).toContainEqual(
      expect.objectContaining({ id: "1:8", invariant: "ayah-in-range" }),
    );
    expect(invariants(issues)).toContain("ayah-count");
  });

  it("reports reordered ayahs without relying on array position for identity", () => {
    const corpus = syntheticCorpus();
    const ayahs = corpus.surahs[0]!.ayahs;
    [ayahs[0], ayahs[1]] = [ayahs[1]!, ayahs[0]!];
    const issues = compareCorpusStructure(corpus, reference);
    expect(invariants(issues)).toEqual(["ayah-order"]);
  });

  it("reports a missing, duplicated or out-of-range surah", () => {
    const missing = syntheticCorpus();
    missing.surahs.splice(113, 1);
    expect(compareCorpusStructure(missing, reference)).toContainEqual(
      expect.objectContaining({ id: "114:*", invariant: "surah-present" }),
    );

    const duplicated = syntheticCorpus();
    duplicated.surahs.push({ ...duplicated.surahs[0]! });
    expect(invariants(compareCorpusStructure(duplicated, reference))).toContain(
      "surah-unique",
    );

    const extra = syntheticCorpus();
    extra.surahs.push({ number: 115, ayahs: [{ number: 1 }] });
    expect(compareCorpusStructure(extra, reference)).toContainEqual(
      expect.objectContaining({ id: "115:*", invariant: "surah-in-range" }),
    );
  });

  it("reports reordered surahs", () => {
    const corpus = syntheticCorpus();
    [corpus.surahs[4], corpus.surahs[5]] = [
      corpus.surahs[5]!,
      corpus.surahs[4]!,
    ];
    expect(invariants(compareCorpusStructure(corpus, reference))).toContain(
      "surah-order",
    );
  });

  it("detects a tampered reference or a constants mismatch", () => {
    const tampered: StructureReference = {
      ...reference,
      surahAyahCounts: reference.surahAyahCounts.map((count, i) =>
        i === 1 ? count + 1 : count,
      ),
    };
    expect(invariants(validateStructureReference(tampered))).toContain(
      "ayah-total",
    );
    expect(compareConstantsToReference(tampered)).toContainEqual(
      expect.objectContaining({
        id: "2:*",
        invariant: "constants-vs-reference",
      }),
    );
  });

  it("does not read or require Quran text", () => {
    const corpus = syntheticCorpus();
    expect(JSON.stringify(corpus)).not.toContain("text");
    expect(compareCorpusStructure(corpus, reference)).toEqual([]);
  });
});
