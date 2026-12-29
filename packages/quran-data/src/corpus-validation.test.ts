import { describe, expect, it } from "vitest";
import {
  extractTopLevelKeys,
  formatCorpusIssue,
  KNOWN_MISSING_GLOSS_KEYS,
  validateAudioReferences,
  validateBoundaryStarts,
  validateJuzRanges,
  validateLibraryManifest,
  validatePerSurahEdition,
  validateRecordedChecksum,
  validateSurahMetadata,
  validateVerseKeyedResource,
  validateWordByWord,
  type WordByWordValidation,
} from "./corpus-validation";

/**
 * Negative fixtures for companion/metadata validation (#13, ADR-015).
 * All fixtures are synthetic (tiny fake surah counts, invented placeholder
 * text); no canonical corpus file is read or mutated here. Each corrupted
 * fixture must fail with a diagnostic naming resource + stable identifier.
 */
const COUNTS = [3, 2]; // synthetic corpus: 1:1..1:3, 2:1..2:2

function invariants(issues: { invariant: string }[]): string[] {
  return issues.map((entry) => entry.invariant);
}

describe("extractTopLevelKeys", () => {
  it("keeps duplicate keys that JSON.parse would collapse", () => {
    expect(extractTopLevelKeys('{"1":"a","1":"b","2":"c"}')).toEqual(["1", "1", "2"]);
  });

  it("ignores braces, quotes and key-like text inside string values", () => {
    const raw = JSON.stringify({
      "1": 'text with {"2": "nested"} and a "quote"',
      "2": "plain",
    });
    expect(extractTopLevelKeys(raw)).toEqual(["1", "2"]);
  });
});

describe("validateVerseKeyedResource", () => {
  const complete: Array<[string, string]> = [
    ["1:1", "a"],
    ["1:2", "b"],
    ["1:3", "c"],
    ["2:1", "d"],
    ["2:2", "e"],
  ];

  it("accepts a complete aligned resource", () => {
    expect(
      validateVerseKeyedResource("translation:test", complete, {
        counts: COUNTS,
      }),
    ).toEqual([]);
  });

  it("rejects a missing ayah by stable identity", () => {
    const issues = validateVerseKeyedResource(
      "translation:test",
      complete.filter(([key]) => key !== "1:2"),
      { counts: COUNTS },
    );
    expect(invariants(issues)).toContain("verse-key-present");
    expect(formatCorpusIssue(issues[0]!)).toContain("translation:test 1:2");
  });

  it("rejects a duplicate key", () => {
    const issues = validateVerseKeyedResource("translation:test", [...complete, ["2:2", "again"]], {
      counts: COUNTS,
    });
    expect(invariants(issues)).toContain("verse-key-unique");
  });

  it("rejects orphan and malformed keys", () => {
    const issues = validateVerseKeyedResource(
      "translation:test",
      [...complete, ["2:3", "orphan"], ["x", "malformed"]],
      { counts: COUNTS },
    );
    expect(issues.filter((entry) => entry.invariant === "verse-key-in-range")).toHaveLength(2);
  });

  it("rejects empty and non-string text without dumping content", () => {
    const issues = validateVerseKeyedResource(
      "translation:test",
      complete.map(([key, value]) =>
        key === "1:1" ? [key, "  "] : key === "1:2" ? [key, 7] : [key, value],
      ) as Array<[string, unknown]>,
      { counts: COUNTS },
    );
    expect(invariants(issues)).toEqual(
      expect.arrayContaining(["verse-text-present", "verse-text-type"]),
    );
  });
});

describe("validatePerSurahEdition", () => {
  function edition(
    surah1: Record<string, unknown>,
    surah2: Record<string, unknown> = { "1": "d", "2": "e" },
  ) {
    return new Map([
      [1, { rawKeys: Object.keys(surah1), record: surah1 }],
      [2, { rawKeys: Object.keys(surah2), record: surah2 }],
    ]);
  }

  it("accepts a complete text edition", () => {
    expect(
      validatePerSurahEdition("translation:test", edition({ "1": "a", "2": "b", "3": "c" }), {
        kind: "text",
        counts: COUNTS,
      }),
    ).toEqual([]);
  });

  it("rejects a missing surah file, missing ayah and orphan key", () => {
    const files = edition({ "1": "a", "2": "b", "9": "orphan" });
    files.delete(2);
    const issues = validatePerSurahEdition("translation:test", files, {
      kind: "text",
      counts: COUNTS,
    });
    expect(invariants(issues)).toEqual(
      expect.arrayContaining(["surah-file-present", "verse-key-present", "verse-key-in-range"]),
    );
  });

  it("rejects duplicate keys inside a surah file", () => {
    const files = edition({ "1": "a", "2": "b", "3": "c" });
    files.get(1)!.rawKeys = ["1", "1", "2", "3"];
    const issues = validatePerSurahEdition("translation:test", files, {
      kind: "text",
      counts: COUNTS,
    });
    expect(invariants(issues)).toContain("verse-key-unique");
  });

  it("accepts tafsir grouped commentary via back-reference", () => {
    expect(
      validatePerSurahEdition("tafsir:test", edition({ "1": "commentary", "2": 1, "3": "more" }), {
        kind: "tafsir",
        pinnedReferenceCount: 1,
        counts: COUNTS,
      }),
    ).toEqual([]);
  });

  it("rejects tafsir back-references that point forward or at non-text", () => {
    const forward = validatePerSurahEdition(
      "tafsir:test",
      edition({ "1": 2, "2": "text", "3": "more" }),
      { kind: "tafsir", counts: COUNTS },
    );
    expect(invariants(forward)).toContain("tafsir-reference-range");

    const chained = validatePerSurahEdition(
      "tafsir:test",
      edition({ "1": "text", "2": 1, "3": 2 }),
      { kind: "tafsir", counts: COUNTS },
    );
    expect(invariants(chained)).toContain("tafsir-reference-target");
  });

  it("rejects empty tafsir text and silent coverage change vs the pin", () => {
    const empty = validatePerSurahEdition(
      "tafsir:test",
      edition({ "1": " ", "2": "b", "3": "c" }),
      { kind: "tafsir", counts: COUNTS },
    );
    expect(invariants(empty)).toContain("tafsir-entry-present");

    const filled = validatePerSurahEdition(
      "tafsir:test",
      edition({ "1": "a", "2": "b", "3": "c" }),
      { kind: "tafsir", pinnedReferenceCount: 1, counts: COUNTS },
    );
    expect(invariants(filled)).toContain("tafsir-reference-count");
  });
});

describe("boundary validation", () => {
  it("accepts strictly increasing boundaries from 1:1", () => {
    expect(
      validateBoundaryStarts(
        "metadata:hizb",
        [
          { number: 1, start: "1:1" },
          { number: 2, start: "2:1" },
        ],
        2,
        COUNTS,
      ),
    ).toEqual([]);
  });

  it("rejects wrong count, bad first boundary, backwards and out-of-range starts", () => {
    const issues = validateBoundaryStarts(
      "metadata:hizb",
      [
        { number: 1, start: "1:2" },
        { number: 3, start: "1:1" },
        { number: 4, start: "9:9" },
      ],
      2,
      COUNTS,
    );
    expect(invariants(issues)).toEqual(
      expect.arrayContaining([
        "boundary-count",
        "boundary-first",
        "boundary-monotonic",
        "boundary-numbering",
        "boundary-in-range",
      ]),
    );
  });

  it("accepts contiguous Juz ranges tiling the corpus", () => {
    // Synthetic counts cannot make 30 ranges; use real-shaped tiling via
    // 30 ranges over the real counts is covered by the CLI on shipped data.
    // Here a gap/overlap must fail even with the wrong total.
    const issues = validateJuzRanges(
      [
        { number: 1, start: { surah: 1, ayah: 1 }, end: { surah: 1, ayah: 2 } },
        { number: 2, start: { surah: 2, ayah: 1 }, end: { surah: 2, ayah: 2 } },
      ],
      COUNTS,
    );
    expect(invariants(issues)).toContain("juz-count");
    expect(invariants(issues)).toContain("juz-contiguous");
  });

  it("rejects a Juz range whose end precedes its start", () => {
    const issues = validateJuzRanges(
      [{ number: 1, start: { surah: 1, ayah: 3 }, end: { surah: 1, ayah: 1 } }],
      COUNTS,
    );
    expect(invariants(issues)).toEqual(
      expect.arrayContaining(["juz-range-order", "juz-first", "juz-last"]),
    );
  });
});

describe("validateWordByWord", () => {
  // Synthetic corpus 1:1..1:3, 2:1..2:2 with 2 words per verse and one
  // synthetic pinned gap at 1:2:1 (the real pin is asserted separately).
  const PIN = ["1:2:1"];
  function fixture(): {
    data: WordByWordValidation;
    shards: Map<number, string[]>;
  } {
    const wordCountsByVerse: Record<string, number> = {};
    const markerWordNumbersByVerse: Record<string, number> = {};
    const shards = new Map<number, string[]>();
    COUNTS.forEach((count, index) => {
      const surah = index + 1;
      const keys: string[] = [];
      for (let ayah = 1; ayah <= count; ayah += 1) {
        wordCountsByVerse[`${surah}:${ayah}`] = 2;
        markerWordNumbersByVerse[`${surah}:${ayah}`] = 3;
        keys.push(`${ayah}:1`, `${ayah}:2`, `${ayah}:3`);
      }
      shards.set(surah, keys);
    });
    shards.set(
      1,
      shards.get(1)!.filter((key) => key !== "2:1"),
    );
    return {
      data: {
        wordPositionCount: 10,
        verseMarkerCount: 5,
        englishGlossCount: 9,
        englishEntryCount: 14,
        wordCountsByVerse,
        markerWordNumbersByVerse,
        missingGlossKeys: [...PIN],
      },
      shards,
    };
  }
  const validate = (data: WordByWordValidation, shards: Map<number, string[]>) =>
    validateWordByWord(data, shards, COUNTS, PIN);

  it("pins exactly the three documented known gloss gaps", () => {
    expect(KNOWN_MISSING_GLOSS_KEYS).toEqual(["2:181:4", "8:6:5", "13:37:9"]);
  });

  it("accepts the synthetic corpus with its pinned gap unfilled", () => {
    const { data, shards } = fixture();
    expect(validate(data, shards)).toEqual([]);
  });

  it("rejects an extra missing gloss in the shards", () => {
    const { data, shards } = fixture();
    shards.set(
      1,
      shards.get(1)!.filter((key) => key !== "3:2"),
    );
    const issues = validate(data, shards);
    expect(invariants(issues)).toContain("gloss-present");
    expect(issues.find((entry) => entry.invariant === "gloss-present")?.id).toBe("1:3:2");
  });

  it("rejects a pinned known gap being silently filled", () => {
    const { data, shards } = fixture();
    shards.set(1, [...shards.get(1)!, "2:1"]);
    const issues = validate(data, shards);
    expect(invariants(issues)).toContain("known-missing-glosses");
  });

  it("rejects a missing verse marker and an out-of-range gloss key", () => {
    const { data, shards } = fixture();
    shards.set(2, [...shards.get(2)!.filter((key) => key !== "1:3"), "1:9"]);
    const issues = validate(data, shards);
    expect(invariants(issues)).toEqual(
      expect.arrayContaining(["gloss-present", "gloss-key-in-range"]),
    );
  });

  it("rejects recorded missing gaps that differ from the pin", () => {
    const { data, shards } = fixture();
    data.missingGlossKeys = [];
    const issues = validate(data, shards);
    expect(invariants(issues)).toContain("known-missing-glosses");
  });

  it("rejects inconsistent totals and marker positions", () => {
    const { data, shards } = fixture();
    data.wordPositionCount = 999;
    data.markerWordNumbersByVerse["1:1"] = 2;
    const issues = validate(data, shards);
    expect(invariants(issues)).toEqual(
      expect.arrayContaining(["word-position-total", "verse-marker-position"]),
    );
  });
});

describe("manifest and checksum validation", () => {
  const source = {
    source: "Example Library",
    edition: "Example edition",
    url: "https://example.invalid/resource",
    sha256: "a".repeat(64),
  };

  it("accepts a manifest agreeing with shipped directories", () => {
    expect(
      validateLibraryManifest("translation-library", [{ id: "example", source }], ["example"]),
    ).toEqual([]);
  });

  it("rejects duplicate ids, missing provenance and manifest/directory drift", () => {
    const issues = validateLibraryManifest(
      "translation-library",
      [
        { id: "example", source },
        { id: "example", source: { ...source, sha256: "nope", url: "http://x" } },
        { id: "unshipped", source },
      ],
      ["example", "unrecorded"],
    );
    expect(invariants(issues)).toEqual(
      expect.arrayContaining([
        "manifest-id-unique",
        "manifest-checksum",
        "manifest-url",
        "manifest-shipped",
        "manifest-recorded",
      ]),
    );
  });

  it("rejects a checksum mismatch and a malformed recorded checksum", () => {
    expect(
      invariants(
        validateRecordedChecksum(
          "translation:example",
          "source-export",
          "a".repeat(64),
          "b".repeat(64),
        ),
      ),
    ).toEqual(["checksum-mismatch"]);
    expect(
      invariants(
        validateRecordedChecksum("translation:example", "source-export", undefined, "b".repeat(64)),
      ),
    ).toEqual(["checksum-recorded"]);
    expect(
      validateRecordedChecksum(
        "translation:example",
        "source-export",
        "a".repeat(64),
        "a".repeat(64),
      ),
    ).toEqual([]);
  });
});

describe("surah metadata and audio references", () => {
  it("accepts consistent surah metadata", () => {
    expect(
      validateSurahMetadata(
        [
          {
            number: 1,
            ayahCount: 3,
            revelationOrder: 2,
            revelationPlace: "makkah",
            nameTransliteration: "One",
            nameSimple: "One",
            nameArabic: "x",
          },
          {
            number: 2,
            ayahCount: 2,
            revelationOrder: 1,
            revelationPlace: "madinah",
            nameTransliteration: "Two",
            nameSimple: "Two",
            nameArabic: "y",
          },
        ],
        COUNTS,
      ),
    ).toEqual([]);
  });

  it("rejects ayah-count drift, duplicated revelation order and bad place", () => {
    const row = {
      number: 1,
      ayahCount: 99,
      revelationOrder: 1,
      revelationPlace: "elsewhere",
      nameTransliteration: "",
      nameSimple: "One",
      nameArabic: "x",
    };
    const issues = validateSurahMetadata([row, { ...row, number: 2, ayahCount: 2 }], COUNTS);
    expect(invariants(issues)).toEqual(
      expect.arrayContaining([
        "surah-ayah-count",
        "revelation-order",
        "revelation-place",
        "surah-name-present",
      ]),
    );
  });

  it("accepts well-formed reciter references and rejects malformed ones", () => {
    const reciter = {
      identifier: "ar.example",
      englishName: "Example",
      arabicName: "x",
      bitrate: 128,
    };
    expect(validateAudioReferences([reciter])).toEqual([]);
    const issues = validateAudioReferences([
      reciter,
      { ...reciter, bitrate: 96 },
      { ...reciter, identifier: "bad id", englishName: " " },
    ]);
    expect(invariants(issues)).toEqual(
      expect.arrayContaining([
        "audio-identifier-unique",
        "audio-bitrate",
        "audio-identifier",
        "audio-reciter-name",
      ]),
    );
    expect(invariants(validateAudioReferences([]))).toEqual(["audio-reciters-present"]);
  });
});
