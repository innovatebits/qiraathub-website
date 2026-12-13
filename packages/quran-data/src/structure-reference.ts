import { z } from "zod";
import {
  EXPECTED_AYAH_COUNT,
  EXPECTED_SURAH_COUNT,
  SURAH_AYAH_COUNTS,
} from "./index";

/**
 * Structure-only cross-check of the corpus against an independently sourced manifest (#13, ADR-015).
 *
 * It compares surah/ayah identity and counts only. It never reads, compares, normalizes or repairs
 * Quran text, so a pass is NOT evidence of canonical text equivalence or of rights clearance.
 * Identity is checked by surah and ayah numbers, never by array position.
 */
export const StructureReferenceSchema = z
  .object({
    schemaVersion: z.literal(1),
    status: z.literal("candidate-structure-only"),
    statusNote: z.string().min(1),
    reference: z
      .object({
        name: z.string().min(1),
        publisher: z.string().min(1),
        url: z.string().url(),
        attribution: z.string().min(1),
        artifact: z.string().min(1),
        retrievedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        sha256: z.string().regex(/^[0-9a-f]{64}$/),
        textIncluded: z.literal(false),
      })
      .strict(),
    totalAyahs: z.number().int().positive(),
    surahAyahCounts: z.array(z.number().int().positive()),
  })
  .strict();

export type StructureReference = z.infer<typeof StructureReferenceSchema>;

export interface StructureIssue {
  /** Stable identity: `surah:ayah`, `surah:*` for a whole surah, or `reference`/`constants`. */
  id: string;
  invariant: string;
  message: string;
}

interface CorpusLike {
  surahs: ReadonlyArray<{
    number: number;
    ayahs: ReadonlyArray<{ number: number }>;
  }>;
}

export function validateStructureReference(
  reference: StructureReference,
): StructureIssue[] {
  const issues: StructureIssue[] = [];
  const counts = reference.surahAyahCounts;
  if (counts.length !== EXPECTED_SURAH_COUNT) {
    issues.push({
      id: "reference",
      invariant: "surah-count",
      message: `Reference lists ${counts.length} surahs, expected ${EXPECTED_SURAH_COUNT}.`,
    });
  }
  const sum = counts.reduce((total, count) => total + count, 0);
  if (sum !== reference.totalAyahs || sum !== EXPECTED_AYAH_COUNT) {
    issues.push({
      id: "reference",
      invariant: "ayah-total",
      message: `Reference per-surah counts sum to ${sum}; declared ${reference.totalAyahs}, expected ${EXPECTED_AYAH_COUNT}.`,
    });
  }
  return issues;
}

/** The hand-maintained constants must agree with the independent reference. */
export function compareConstantsToReference(
  reference: StructureReference,
): StructureIssue[] {
  const issues: StructureIssue[] = [];
  SURAH_AYAH_COUNTS.forEach((expected, index) => {
    const referenceCount = reference.surahAyahCounts[index];
    if (referenceCount !== expected) {
      issues.push({
        id: `${index + 1}:*`,
        invariant: "constants-vs-reference",
        message: `SURAH_AYAH_COUNTS has ${expected} ayahs, reference has ${referenceCount ?? "none"}.`,
      });
    }
  });
  return issues;
}

export function compareCorpusStructure(
  corpus: CorpusLike,
  reference: StructureReference,
): StructureIssue[] {
  const issues: StructureIssue[] = [];
  const bySurah = new Map<number, CorpusLike["surahs"][number][]>();
  for (const surah of corpus.surahs) {
    bySurah.set(surah.number, [...(bySurah.get(surah.number) ?? []), surah]);
  }

  reference.surahAyahCounts.forEach((expectedCount, index) => {
    const surahNumber = index + 1;
    const matches = bySurah.get(surahNumber) ?? [];
    if (matches.length === 0) {
      issues.push({
        id: `${surahNumber}:*`,
        invariant: "surah-present",
        message: "Surah is missing.",
      });
      return;
    }
    if (matches.length > 1) {
      issues.push({
        id: `${surahNumber}:*`,
        invariant: "surah-unique",
        message: `Surah appears ${matches.length} times.`,
      });
    }

    const ayahNumbers = matches[0]!.ayahs.map((ayah) => ayah.number);
    const seen = new Set<number>();
    for (const number of ayahNumbers) {
      if (seen.has(number)) {
        issues.push({
          id: `${surahNumber}:${number}`,
          invariant: "ayah-unique",
          message: "Ayah number appears more than once.",
        });
      }
      seen.add(number);
      if (!Number.isInteger(number) || number < 1 || number > expectedCount) {
        issues.push({
          id: `${surahNumber}:${number}`,
          invariant: "ayah-in-range",
          message: `Ayah number is outside 1..${expectedCount}.`,
        });
      }
    }
    for (let number = 1; number <= expectedCount; number += 1) {
      if (!seen.has(number)) {
        issues.push({
          id: `${surahNumber}:${number}`,
          invariant: "ayah-present",
          message: "Ayah is missing.",
        });
      }
    }
    if (ayahNumbers.length !== expectedCount) {
      issues.push({
        id: `${surahNumber}:*`,
        invariant: "ayah-count",
        message: `Surah has ${ayahNumbers.length} ayah records, reference has ${expectedCount}.`,
      });
    }
    const sorted = [...ayahNumbers].sort((a, b) => a - b);
    if (ayahNumbers.some((number, position) => number !== sorted[position])) {
      issues.push({
        id: `${surahNumber}:*`,
        invariant: "ayah-order",
        message: "Ayah records are not in ascending number order.",
      });
    }
  });

  for (const surahNumber of bySurah.keys()) {
    if (surahNumber < 1 || surahNumber > reference.surahAyahCounts.length) {
      issues.push({
        id: `${surahNumber}:*`,
        invariant: "surah-in-range",
        message: "Surah number is outside the reference.",
      });
    }
  }
  const surahOrder = corpus.surahs.map((surah) => surah.number);
  if (
    surahOrder.some(
      (number, position) => position > 0 && number < surahOrder[position - 1]!,
    )
  ) {
    issues.push({
      id: "corpus",
      invariant: "surah-order",
      message: "Surah records are not in ascending number order.",
    });
  }
  return issues;
}

export function formatStructureIssue(issue: StructureIssue): string {
  return `[${issue.invariant}] ${issue.id}: ${issue.message}`;
}
