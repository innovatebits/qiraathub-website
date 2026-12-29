import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  sourceChecksumMatches,
  validateQuranCorpus,
} from "@qiraathub/quran-data";
import { QURAN_AUDIO_RECITERS } from "@qiraathub/quran-data/audio";
import {
  extractTopLevelKeys,
  formatCorpusIssue,
  validateAudioReferences,
  validateBoundaryStarts,
  validateJuzRanges,
  validateLibraryManifest,
  validatePerSurahEdition,
  validateRecordedChecksum,
  validateSurahMetadata,
  validateVerseKeyedResource,
  validateWordByWord,
  type CorpusIssue,
} from "@qiraathub/quran-data/corpus-validation";
import { getJuzIndex } from "@qiraathub/quran-data/juz";
import {
  compareConstantsToReference,
  compareCorpusStructure,
  formatStructureIssue,
  StructureReferenceSchema,
  validateStructureReference,
} from "@qiraathub/quran-data/structure-reference";

/**
 * Corpus integrity validation (#13, ADR-015). Deterministic and read-only:
 * this script never writes, normalizes or repairs corpus data.
 *
 * Beyond the Arabic corpus structure/source-checksum baseline, it validates
 * companion-resource alignment (bundled companions plus every shipped
 * per-surah translation/transliteration/tafsir edition), word-by-word
 * position integrity with the three pinned known gloss gaps, Juz/Hizb/Rub/
 * page boundary consistency, surah metadata, library manifests, recorded
 * checksums for in-repo source exports, and audio reference shape.
 *
 * A pass is structural/alignment evidence only: NOT canonical text
 * equivalence (no approved independent reference comparison yet), NOT
 * scholarly correctness and NOT rights clearance (#9).
 */

const [corpusArgument, sourceArgument] = process.argv.slice(2);
const corpusPath = resolve(
  corpusArgument ?? "packages/quran-data/src/data/quran.json",
);
const sourcePath = resolve(
  sourceArgument ?? "packages/quran-data/src/data/source/uthmani-simple.json",
);
const referencePath = resolve(
  "packages/quran-data/src/data/reference/tanzil-uthmani-1.1-structure.json",
);
const dataDir = resolve("packages/quran-data/src/data");
const publicDir = resolve("apps/web/public");

/**
 * Reviewed grouped-commentary back-reference counts per shipped tafsir
 * edition (measured from the shipped data 2026-12-30). A change means
 * commentary coverage changed; update only with a reviewed source change.
 */
const PINNED_TAFSIR_REFERENCE_COUNTS: Record<string, number> = {
  "abridged-explanation": 20,
  "ibn-kathir": 4334,
  jalalayn: 0,
  "maarif-ul-quran": 3159,
};

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8")) as unknown;
}

async function sha256OfFile(path: string): Promise<string> {
  return createHash("sha256")
    .update(await readFile(path))
    .digest("hex");
}

async function validateCompanionsAndMetadata(): Promise<CorpusIssue[]> {
  const issues: CorpusIssue[] = [];

  // Bundled companions (Saheeh International + Tajweed transliteration):
  // exact verse-key alignment and recorded source-export checksums.
  const companions = (await readJson(join(dataDir, "companions.json"))) as {
    translations: Array<{
      id: string;
      source: { sha256?: unknown };
      verses: Record<string, unknown>;
    }>;
    transliterations: Array<{
      id: string;
      source: { sha256?: unknown };
      verses: Record<string, unknown>;
    }>;
  };
  const companionSourceFiles: Record<string, string> = {
    "saheeh-international": "source/saheeh-international-simple.json",
    "english-transliteration-tajweed":
      "source/english-transliteration-tajweed-simple.json",
  };
  for (const [kind, resources] of [
    ["translation", companions.translations],
    ["transliteration", companions.transliterations],
  ] as const) {
    for (const resource of resources) {
      issues.push(
        ...validateVerseKeyedResource(
          `${kind}:${resource.id}`,
          Object.entries(resource.verses),
        ),
      );
      const sourceFile = companionSourceFiles[resource.id];
      if (sourceFile) {
        issues.push(
          ...validateRecordedChecksum(
            `${kind}:${resource.id}`,
            "source-export",
            resource.source.sha256,
            await sha256OfFile(join(dataDir, sourceFile)),
          ),
        );
      }
    }
  }

  // Shipped per-surah editions + their library manifests. Manifest ids and
  // shipped directories must agree exactly; every edition must align to the
  // 6,236 canonical verse keys.
  const editionKinds = [
    {
      resource: "translation",
      manifest: "translation-library.json",
      directory: "translations",
      kind: "text" as const,
    },
    {
      resource: "transliteration",
      manifest: "transliteration-library.json",
      directory: "transliterations",
      kind: "text" as const,
    },
    {
      resource: "tafsir",
      manifest: "tafsir-library.json",
      directory: "tafsir",
      kind: "tafsir" as const,
    },
  ];
  for (const { resource, manifest, directory, kind } of editionKinds) {
    const library = (await readJson(join(dataDir, manifest))) as {
      sources: Array<{ id: string; source: Record<string, unknown> }>;
    };
    const shippedIds = (
      await readdir(join(publicDir, directory), { withFileTypes: true })
    )
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    issues.push(
      ...validateLibraryManifest(
        `${resource}-library`,
        library.sources,
        shippedIds,
      ),
    );
    for (const id of shippedIds) {
      const editionDir = join(publicDir, directory, id);
      const files = new Map<
        number,
        { rawKeys: string[]; record: Record<string, unknown> }
      >();
      const fileNames = await readdir(editionDir);
      for (const fileName of fileNames) {
        const match = /^(\d+)\.json$/u.exec(fileName);
        if (!match) {
          issues.push({
            resource: `${resource}:${id}`,
            id: fileName,
            invariant: "surah-file-name",
            message: "Edition directory contains a non-surah file.",
          });
          continue;
        }
        const raw = await readFile(join(editionDir, fileName), "utf8");
        files.set(Number(match[1]), {
          rawKeys: extractTopLevelKeys(raw),
          record: JSON.parse(raw) as Record<string, unknown>,
        });
      }
      issues.push(
        ...validatePerSurahEdition(`${resource}:${id}`, files, {
          kind,
          pinnedReferenceCount:
            kind === "tafsir" ? PINNED_TAFSIR_REFERENCE_COUNTS[id] : undefined,
        }),
      );
      if (kind === "tafsir" && !(id in PINNED_TAFSIR_REFERENCE_COUNTS)) {
        issues.push({
          resource: `${resource}:${id}`,
          id: "edition",
          invariant: "tafsir-reference-count",
          message:
            "Shipped tafsir edition has no pinned back-reference baseline; record one from a reviewed source change.",
        });
      }
    }
    console.log(
      `Validated ${shippedIds.length} shipped ${resource} editions against the 6,236 canonical verse keys.`,
    );
  }

  // Word-by-word positions, pinned known gloss gaps, shipped gloss shards.
  const wordByWord = (await readJson(
    join(dataDir, "word-by-word-validation.json"),
  )) as Parameters<typeof validateWordByWord>[0];
  const glossKeysBySurah = new Map<number, string[]>();
  for (let surah = 1; surah <= 114; surah += 1) {
    const shard = (await readJson(
      join(publicDir, "_quran-data", "surah", `${surah}.json`),
    )) as { glosses: Record<string, unknown> };
    glossKeysBySurah.set(surah, Object.keys(shard.glosses));
  }
  issues.push(...validateWordByWord(wordByWord, glossKeysBySurah));
  console.log(
    "Validated word-by-word positions and gloss shards (3 pinned known gloss gaps: 2:181:4, 8:6:5, 13:37:9).",
  );

  // Metadata boundaries and surah metadata.
  const juz = (await readJson(join(dataDir, "juz-boundaries.json"))) as {
    juzs: Parameters<typeof validateJuzRanges>[0];
  };
  issues.push(...validateJuzRanges(juz.juzs));
  const hizb = (await readJson(join(dataDir, "hizb-rub.json"))) as {
    hizbs: Array<{ number: number; start: string }>;
    rubs: Array<{ number: number; start: string }>;
    source: { sha256?: unknown };
  };
  issues.push(
    ...validateBoundaryStarts("metadata:hizb", hizb.hizbs, 60),
    ...validateBoundaryStarts("metadata:rub", hizb.rubs, 240),
  );
  const pages = (await readJson(join(dataDir, "page-starts.json"))) as {
    pages: Array<{ page: number; surah: number; ayah: number }>;
  };
  issues.push(
    ...validateBoundaryStarts(
      "metadata:page-starts",
      pages.pages.map((page) => ({
        number: page.page,
        start: `${page.surah}:${page.ayah}`,
      })),
      604,
    ),
  );
  const surahMetadata = (await readJson(
    join(dataDir, "surah-metadata.json"),
  )) as {
    source: { sha256?: unknown };
    surahs: Parameters<typeof validateSurahMetadata>[0];
  };
  issues.push(...validateSurahMetadata(surahMetadata.surahs));
  const surahInfo = (await readJson(join(dataDir, "surah-info.json"))) as {
    source: { sha256?: unknown };
    surahs: Array<{ number: number; shortText: string }>;
  };
  surahInfo.surahs.forEach((row, index) => {
    if (row.number !== index + 1 || !row.shortText?.trim()) {
      issues.push({
        resource: "metadata:surah-info",
        id: `${row.number}:*`,
        invariant: "surah-info-row",
        message: "Surah info rows must be ordered 1..114 with non-empty text.",
      });
    }
  });
  if (surahInfo.surahs.length !== 114) {
    issues.push({
      resource: "metadata:surah-info",
      id: "surahs",
      invariant: "surah-info-count",
      message: `Expected 114 surah info rows, found ${surahInfo.surahs.length}.`,
    });
  }
  console.log(
    "Validated Juz (30), Hizb (60), Rub (240) and page-start (604) boundaries and surah metadata.",
  );

  // Recorded checksums for source exports held in the repo. Library-edition
  // source exports are not in the repo, so their recorded hashes are checked
  // for presence/format in the manifest validation above, not re-verified.
  const checksumPairs: Array<{
    resource: string;
    recorded: unknown;
    file: string;
  }> = [
    {
      resource: "metadata:surah",
      recorded: surahMetadata.source.sha256,
      file: "source/quran-metadata-surah-name.json",
    },
    {
      resource: "word-by-word:english",
      recorded: (
        (await readJson(join(dataDir, "word-by-word-source.json"))) as {
          source: { sha256?: unknown };
        }
      ).source.sha256,
      file: "source/english-wbw-translation.json",
    },
    {
      resource: "tafsir:qul-abridged-explanation",
      recorded: (
        (await readJson(join(dataDir, "tafsir-source.json"))) as {
          source: { sha256?: unknown };
        }
      ).source.sha256,
      file: "source/abridged-explanation-of-the-quran.json",
    },
    {
      resource: "metadata:surah-headers",
      recorded: (
        (await readJson(join(dataDir, "surah-header-source.json"))) as {
          sha256?: unknown;
        }
      ).sha256,
      file: "source/surah-name-header-svg.zip",
    },
  ];
  for (const pair of checksumPairs) {
    issues.push(
      ...validateRecordedChecksum(
        pair.resource,
        "source-export",
        pair.recorded,
        await sha256OfFile(join(dataDir, pair.file)),
      ),
    );
  }
  // Checksum presence/format where metadata records one (exports not in repo).
  for (const [resource, recorded] of [
    ["metadata:hizb", hizb.source.sha256],
    ["metadata:surah-info", surahInfo.source.sha256],
  ] as const) {
    if (typeof recorded !== "string" || !/^[0-9a-f]{64}$/u.test(recorded)) {
      issues.push({
        resource,
        id: "source-export",
        invariant: "checksum-recorded",
        message: "Recorded SHA-256 is missing or malformed.",
      });
    }
  }

  issues.push(...validateAudioReferences(QURAN_AUDIO_RECITERS));
  console.log(
    `Validated ${QURAN_AUDIO_RECITERS.length} audio reciter references (shape only; availability and rights not inferred).`,
  );

  return issues;
}

try {
  const corpusBytes = await readFile(corpusPath);
  const parsedCorpus: unknown = JSON.parse(corpusBytes.toString("utf8"));
  const result = validateQuranCorpus(parsedCorpus);

  if (!result.success) {
    for (const issue of result.error.issues) {
      console.error(`${issue.path.join(".") || "corpus"}: ${issue.message}`);
    }
    process.exitCode = 1;
  } else {
    console.log(
      `Validated ${result.data.surahs.length} surahs and 6,236 ayahs.`,
    );
  }

  if (result.success) {
    console.log(`Validated ${getJuzIndex().length} contiguous Juz ranges.`);
    const reference = StructureReferenceSchema.parse(
      JSON.parse(await readFile(referencePath, "utf8")),
    );
    const structureIssues = [
      ...validateStructureReference(reference),
      ...compareConstantsToReference(reference),
      ...compareCorpusStructure(result.data, reference),
    ];
    if (structureIssues.length > 0) {
      for (const issue of structureIssues)
        console.error(formatStructureIssue(issue));
      process.exitCode = 1;
    } else {
      console.log(
        "Structure cross-check passed against the candidate reference (surah/ayah identity and counts only; not canonical text equivalence).",
      );
    }
    const sourceBytes = await readFile(sourcePath);
    const actualChecksum = createHash("sha256")
      .update(sourceBytes)
      .digest("hex");
    if (!sourceChecksumMatches(result.data.source.sha256, actualChecksum)) {
      console.error(`Source checksum mismatch for ${sourcePath}.`);
      process.exitCode = 1;
    } else {
      console.log(`Source checksum verified: ${actualChecksum}`);
    }

    const companionIssues = await validateCompanionsAndMetadata();
    if (companionIssues.length > 0) {
      for (const issue of companionIssues)
        console.error(formatCorpusIssue(issue));
      console.error(
        `Companion/metadata validation failed with ${companionIssues.length} issue(s).`,
      );
      process.exitCode = 1;
    } else {
      console.log(
        "Companion/metadata validation passed (alignment and structure only; not canonical equivalence, scholarly correctness or rights clearance).",
      );
    }
  }
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message
      : "Unable to read or validate the Quran corpus.",
  );
  process.exitCode = 1;
}
