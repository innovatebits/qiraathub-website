import { SURAH_AYAH_COUNTS } from "./index";

/**
 * Companion-resource and metadata integrity validation (#13, ADR-015).
 *
 * Pure, deterministic, read-only checks over already-parsed data (the CLI in
 * scripts/validate-quran-data.ts owns file IO). Every check joins resources by
 * stable `surah:ayah` (and word-position) identity, never by array position,
 * and every failure names the resource, a stable identifier and the violated
 * invariant without dumping resource content.
 *
 * Scope honesty: this is structural/alignment validation. A pass is NOT
 * canonical text equivalence (no approved independent reference comparison
 * exists yet), NOT scholarly correctness and NOT rights clearance (#9).
 * Missing companion content is reported, never invented or filled.
 */

export interface CorpusIssue {
  /** Resource being validated, e.g. `translation:a-j-arberry`. */
  resource: string;
  /** Stable identity: `surah:ayah`, `surah:ayah:word`, or a resource-level id. */
  id: string;
  invariant: string;
  message: string;
}

export function formatCorpusIssue(issue: CorpusIssue): string {
  return `[${issue.invariant}] ${issue.resource} ${issue.id}: ${issue.message}`;
}

function issue(resource: string, id: string, invariant: string, message: string): CorpusIssue {
  return { resource, id, invariant, message };
}

/** All 6,236 canonical verse keys in order, from the pinned per-surah counts. */
export function canonicalVerseKeys(counts: readonly number[] = SURAH_AYAH_COUNTS): string[] {
  return counts.flatMap((count, index) =>
    Array.from({ length: count }, (_, ayah) => `${index + 1}:${ayah + 1}`),
  );
}

const VERSE_KEY = /^([1-9]\d*):([1-9]\d*)$/u;

export function parseVerseKey(
  key: string,
  counts: readonly number[] = SURAH_AYAH_COUNTS,
): { surah: number; ayah: number } | undefined {
  const match = VERSE_KEY.exec(key);
  if (!match) return undefined;
  const surah = Number(match[1]);
  const ayah = Number(match[2]);
  const count = counts[surah - 1];
  if (count === undefined || ayah > count) return undefined;
  return { surah, ayah };
}

/**
 * Top-level keys of a raw JSON object text, in file order, duplicates kept.
 * JSON.parse silently collapses duplicate keys (last wins), so duplicate
 * detection for flat verse maps must scan the raw text. String-aware: braces
 * and quotes inside string values do not affect depth or key detection.
 */
export function extractTopLevelKeys(raw: string): string[] {
  const keys: string[] = [];
  let depth = 0;
  let index = 0;
  while (index < raw.length) {
    const char = raw[index]!;
    if (char === '"') {
      let end = index + 1;
      let value = "";
      while (end < raw.length && raw[end] !== '"') {
        if (raw[end] === "\\") {
          value += raw[end + 1] ?? "";
          end += 2;
        } else {
          value += raw[end];
          end += 1;
        }
      }
      // A depth-1 string followed by `:` is a key; a depth-1 string value is not.
      let next = end + 1;
      while (next < raw.length && /\s/u.test(raw[next]!)) next += 1;
      if (depth === 1 && raw[next] === ":") keys.push(value);
      index = end + 1;
    } else {
      if (char === "{" || char === "[") depth += 1;
      if (char === "}" || char === "]") depth -= 1;
      index += 1;
    }
  }
  return keys;
}

export interface VerseKeyedOptions {
  /** Allow empty-string values (not used by shipped editions; tafsir uses back-references). */
  allowEmpty?: boolean;
  counts?: readonly number[];
}

/**
 * A verse-keyed companion resource (translation, transliteration, bundled
 * companion) must carry exactly the canonical verse keys: no missing, no
 * duplicate, no orphan/out-of-range key, and non-empty text per ayah.
 * `entries` is an entry list (not a record) so duplicates are detectable;
 * the CLI builds it from raw files via extractTopLevelKeys + parsed values.
 */
export function validateVerseKeyedResource(
  resource: string,
  entries: ReadonlyArray<readonly [string, unknown]>,
  options: VerseKeyedOptions = {},
): CorpusIssue[] {
  const counts = options.counts ?? SURAH_AYAH_COUNTS;
  const issues: CorpusIssue[] = [];
  const seen = new Map<string, number>();
  for (const [key, value] of entries) {
    seen.set(key, (seen.get(key) ?? 0) + 1);
    if (!parseVerseKey(key, counts)) {
      issues.push(
        issue(resource, key, "verse-key-in-range", "Key is not a canonical surah:ayah identity."),
      );
      continue;
    }
    if (typeof value !== "string") {
      issues.push(issue(resource, key, "verse-text-type", "Entry is not a string."));
    } else if (!options.allowEmpty && value.trim() === "") {
      issues.push(issue(resource, key, "verse-text-present", "Entry text is empty."));
    }
  }
  for (const [key, occurrences] of seen) {
    if (occurrences > 1) {
      issues.push(issue(resource, key, "verse-key-unique", `Key appears ${occurrences} times.`));
    }
  }
  for (const key of canonicalVerseKeys(counts)) {
    if (!seen.has(key)) {
      issues.push(issue(resource, key, "verse-key-present", "Ayah entry is missing."));
    }
  }
  return issues;
}

/**
 * One shipped per-surah edition directory (public translations,
 * transliterations, tafsirs): exactly one file per surah, each holding
 * exactly that surah's ayah keys. `files` maps surah number to its raw
 * top-level keys and parsed record; a missing file is an absent map entry.
 *
 * Tafsir editions group commentary: an entry is either non-empty text or an
 * integer back-reference to the earlier ayah in the same surah whose text
 * covers it. `pinnedReferenceCount` records the reviewed number of such
 * back-references so silent coverage changes (filled or dropped commentary)
 * fail until the pin is updated with provenance.
 */
export function validatePerSurahEdition(
  resource: string,
  files: ReadonlyMap<number, { rawKeys: readonly string[]; record: Record<string, unknown> }>,
  options: {
    kind: "text" | "tafsir";
    pinnedReferenceCount?: number;
    counts?: readonly number[];
  },
): CorpusIssue[] {
  const counts = options.counts ?? SURAH_AYAH_COUNTS;
  const issues: CorpusIssue[] = [];
  let referenceCount = 0;

  for (const surah of files.keys()) {
    if (surah < 1 || surah > counts.length) {
      issues.push(
        issue(
          resource,
          `${surah}:*`,
          "surah-file-in-range",
          "Edition has a file for a surah outside the corpus.",
        ),
      );
    }
  }

  counts.forEach((count, index) => {
    const surah = index + 1;
    const file = files.get(surah);
    if (!file) {
      issues.push(
        issue(resource, `${surah}:*`, "surah-file-present", "Edition is missing this surah file."),
      );
      return;
    }
    const seen = new Map<string, number>();
    for (const key of file.rawKeys) seen.set(key, (seen.get(key) ?? 0) + 1);
    for (const [key, occurrences] of seen) {
      if (occurrences > 1) {
        issues.push(
          issue(
            resource,
            `${surah}:${key}`,
            "verse-key-unique",
            `Key appears ${occurrences} times in the surah file.`,
          ),
        );
      }
    }
    for (let ayah = 1; ayah <= count; ayah += 1) {
      const id = `${surah}:${ayah}`;
      if (!seen.has(String(ayah))) {
        issues.push(issue(resource, id, "verse-key-present", "Ayah entry is missing."));
        continue;
      }
      const value = file.record[String(ayah)];
      if (options.kind === "text") {
        if (typeof value !== "string" || value.trim() === "") {
          issues.push(issue(resource, id, "verse-text-present", "Entry is not non-empty text."));
        }
      } else if (typeof value === "string") {
        if (value.trim() === "") {
          issues.push(
            issue(
              resource,
              id,
              "tafsir-entry-present",
              "Tafsir entry is empty text; grouped commentary must use a back-reference.",
            ),
          );
        }
      } else if (typeof value === "number" && Number.isInteger(value)) {
        referenceCount += 1;
        if (value < 1 || value >= ayah) {
          issues.push(
            issue(
              resource,
              id,
              "tafsir-reference-range",
              `Back-reference ${value} does not point to an earlier ayah in this surah.`,
            ),
          );
        } else if (typeof file.record[String(value)] !== "string") {
          issues.push(
            issue(
              resource,
              id,
              "tafsir-reference-target",
              `Back-reference target ${surah}:${value} does not hold commentary text.`,
            ),
          );
        }
      } else {
        issues.push(
          issue(
            resource,
            id,
            "tafsir-entry-type",
            "Tafsir entry is neither text nor an integer back-reference.",
          ),
        );
      }
    }
    for (const key of seen.keys()) {
      const ayah = Number(key);
      if (!Number.isInteger(ayah) || ayah < 1 || ayah > count) {
        issues.push(
          issue(
            resource,
            `${surah}:${key}`,
            "verse-key-in-range",
            "Key is outside this surah's ayah range.",
          ),
        );
      }
    }
  });

  if (
    options.pinnedReferenceCount !== undefined &&
    referenceCount !== options.pinnedReferenceCount
  ) {
    issues.push(
      issue(
        resource,
        "edition",
        "tafsir-reference-count",
        `Edition has ${referenceCount} grouped-commentary back-references, pinned baseline is ${options.pinnedReferenceCount}. Update the pin only with a reviewed source change.`,
      ),
    );
  }
  return issues;
}

interface Boundary {
  number: number;
  start: string;
}

/**
 * Ordered boundary starts (hizb, rub, page starts): exact count, sequential
 * numbering, first boundary at 1:1, strictly increasing canonical starts.
 * This checks internal consistency only; boundary correctness against an
 * authoritative edition remains a provenance/review matter.
 */
export function validateBoundaryStarts(
  resource: string,
  boundaries: readonly Boundary[],
  expectedCount: number,
  counts: readonly number[] = SURAH_AYAH_COUNTS,
): CorpusIssue[] {
  const issues: CorpusIssue[] = [];
  if (boundaries.length !== expectedCount) {
    issues.push(
      issue(
        resource,
        "boundaries",
        "boundary-count",
        `Expected ${expectedCount} boundaries, found ${boundaries.length}.`,
      ),
    );
  }
  let previous: { surah: number; ayah: number } | undefined;
  boundaries.forEach((boundary, index) => {
    const id = `${resource}#${boundary.number}`;
    if (boundary.number !== index + 1) {
      issues.push(
        issue(
          resource,
          id,
          "boundary-numbering",
          `Boundary at position ${index + 1} is numbered ${boundary.number}.`,
        ),
      );
    }
    const parsed = parseVerseKey(boundary.start, counts);
    if (!parsed) {
      issues.push(
        issue(
          resource,
          boundary.start,
          "boundary-in-range",
          "Boundary start is not a canonical surah:ayah identity.",
        ),
      );
      return;
    }
    if (index === 0 && boundary.start !== "1:1") {
      issues.push(
        issue(resource, boundary.start, "boundary-first", "First boundary must start at 1:1."),
      );
    }
    if (
      previous &&
      (parsed.surah < previous.surah ||
        (parsed.surah === previous.surah && parsed.ayah <= previous.ayah))
    ) {
      issues.push(
        issue(
          resource,
          boundary.start,
          "boundary-monotonic",
          "Boundary starts must strictly increase through the corpus.",
        ),
      );
    }
    previous = parsed;
  });
  return issues;
}

export interface JuzRange {
  number: number;
  start: { surah: number; ayah: number };
  end: { surah: number; ayah: number };
}

/** Juz ranges: 30 contiguous ranges tiling 1:1 through 114:6 with no gap or overlap. */
export function validateJuzRanges(
  ranges: readonly JuzRange[],
  counts: readonly number[] = SURAH_AYAH_COUNTS,
): CorpusIssue[] {
  const resource = "metadata:juz";
  const issues: CorpusIssue[] = [];
  if (ranges.length !== 30) {
    issues.push(
      issue(resource, "juzs", "juz-count", `Expected 30 Juz ranges, found ${ranges.length}.`),
    );
  }
  const nextAyah = (point: { surah: number; ayah: number }) =>
    point.ayah < (counts[point.surah - 1] ?? 0)
      ? { surah: point.surah, ayah: point.ayah + 1 }
      : { surah: point.surah + 1, ayah: 1 };
  ranges.forEach((range, index) => {
    const id = `juz:${range.number}`;
    if (range.number !== index + 1) {
      issues.push(
        issue(
          resource,
          id,
          "juz-numbering",
          `Range at position ${index + 1} is numbered ${range.number}.`,
        ),
      );
    }
    for (const [label, point] of [
      ["start", range.start],
      ["end", range.end],
    ] as const) {
      if (!parseVerseKey(`${point.surah}:${point.ayah}`, counts)) {
        issues.push(
          issue(
            resource,
            `${point.surah}:${point.ayah}`,
            "juz-in-range",
            `Juz ${label} is not a canonical surah:ayah identity.`,
          ),
        );
      }
    }
    if (
      range.end.surah < range.start.surah ||
      (range.end.surah === range.start.surah && range.end.ayah < range.start.ayah)
    ) {
      issues.push(issue(resource, id, "juz-range-order", "Juz end precedes its start."));
    }
    const previous = ranges[index - 1];
    if (previous) {
      const expected = nextAyah(previous.end);
      if (range.start.surah !== expected.surah || range.start.ayah !== expected.ayah) {
        issues.push(
          issue(
            resource,
            `${range.start.surah}:${range.start.ayah}`,
            "juz-contiguous",
            `Juz ${range.number} must start at ${expected.surah}:${expected.ayah}, immediately after Juz ${previous.number} ends.`,
          ),
        );
      }
    }
  });
  const first = ranges[0];
  const last = ranges[ranges.length - 1];
  if (first && (first.start.surah !== 1 || first.start.ayah !== 1)) {
    issues.push(issue(resource, "juz:1", "juz-first", "First Juz must start at 1:1."));
  }
  const lastSurah = counts.length;
  const lastAyah = counts[lastSurah - 1];
  if (last && (last.end.surah !== lastSurah || last.end.ayah !== lastAyah)) {
    issues.push(
      issue(
        resource,
        `juz:${last.number}`,
        "juz-last",
        `Last Juz must end at ${lastSurah}:${lastAyah}.`,
      ),
    );
  }
  return issues;
}

/**
 * The three documented missing English glosses in the QUL word-by-word
 * source (resource 92). They are explicit known gaps: the validator fails if
 * any other position lacks a gloss, and fails if one of these is silently
 * filled without a reviewed provenance change updating this pin.
 */
export const KNOWN_MISSING_GLOSS_KEYS = ["2:181:4", "8:6:5", "13:37:9"] as const;

export interface WordByWordValidation {
  wordPositionCount: number;
  verseMarkerCount: number;
  englishEntryCount: number;
  englishGlossCount: number;
  wordCountsByVerse: Record<string, number>;
  markerWordNumbersByVerse: Record<string, number>;
  missingGlossKeys: string[];
}

/**
 * Word-by-word position integrity against the recorded validation data and
 * the shipped gloss shards. `glossKeysBySurah` maps surah number to the
 * shard's gloss keys (`ayah:position`, where position wordCount+1 is the
 * verse marker entry). Word positions are stable identities; a missing
 * gloss is a known gap to report, never content to invent.
 */
export function validateWordByWord(
  data: WordByWordValidation,
  glossKeysBySurah: ReadonlyMap<number, readonly string[]>,
  counts: readonly number[] = SURAH_AYAH_COUNTS,
  knownMissingGlossKeys: readonly string[] = KNOWN_MISSING_GLOSS_KEYS,
): CorpusIssue[] {
  const resource = "word-by-word:english";
  const issues: CorpusIssue[] = [];
  const verseKeys = canonicalVerseKeys(counts);

  let positionTotal = 0;
  for (const key of verseKeys) {
    const wordCount = data.wordCountsByVerse[key];
    if (!Number.isInteger(wordCount) || (wordCount ?? 0) < 1) {
      issues.push(
        issue(resource, key, "word-count-present", "Verse has no positive recorded word count."),
      );
      continue;
    }
    positionTotal += wordCount!;
    if (data.markerWordNumbersByVerse[key] !== wordCount! + 1) {
      issues.push(
        issue(
          resource,
          key,
          "verse-marker-position",
          `Verse marker must sit at word position ${wordCount! + 1}.`,
        ),
      );
    }
  }
  for (const key of Object.keys(data.wordCountsByVerse)) {
    if (!parseVerseKey(key, counts)) {
      issues.push(
        issue(
          resource,
          key,
          "word-count-key-in-range",
          "Word-count key is not a canonical surah:ayah identity.",
        ),
      );
    }
  }
  if (positionTotal !== data.wordPositionCount) {
    issues.push(
      issue(
        resource,
        "positions",
        "word-position-total",
        `Per-verse word counts sum to ${positionTotal}, recorded wordPositionCount is ${data.wordPositionCount}.`,
      ),
    );
  }
  const expectedMarkers = counts.reduce((total, count) => total + count, 0);
  if (data.verseMarkerCount !== expectedMarkers) {
    issues.push(
      issue(
        resource,
        "markers",
        "verse-marker-total",
        `Recorded verseMarkerCount is ${data.verseMarkerCount}, expected ${expectedMarkers}.`,
      ),
    );
  }
  const recordedMissing = [...data.missingGlossKeys].sort();
  const pinnedMissing = [...knownMissingGlossKeys].sort();
  if (JSON.stringify(recordedMissing) !== JSON.stringify(pinnedMissing)) {
    issues.push(
      issue(
        resource,
        "missing-glosses",
        "known-missing-glosses",
        `Recorded missing gloss keys [${recordedMissing.join(", ")}] differ from the pinned known gaps [${pinnedMissing.join(", ")}]. Update the pin only with a reviewed provenance change; never invent a gloss.`,
      ),
    );
  }
  if (data.englishGlossCount !== data.wordPositionCount - pinnedMissing.length) {
    issues.push(
      issue(
        resource,
        "glosses",
        "gloss-total",
        `Recorded englishGlossCount ${data.englishGlossCount} is not wordPositionCount minus the ${pinnedMissing.length} known gaps.`,
      ),
    );
  }
  if (data.englishEntryCount !== data.englishGlossCount + data.verseMarkerCount) {
    issues.push(
      issue(
        resource,
        "entries",
        "gloss-entry-total",
        "Recorded englishEntryCount is not glosses plus verse markers.",
      ),
    );
  }

  // Shipped shards must carry exactly the recorded positions: every word
  // position glossed except the pinned gaps, plus one marker per verse.
  const pinned = new Set<string>(pinnedMissing);
  let shardEntries = 0;
  counts.forEach((count, index) => {
    const surah = index + 1;
    const keys = glossKeysBySurah.get(surah);
    if (!keys) {
      issues.push(
        issue(
          resource,
          `${surah}:*`,
          "gloss-shard-present",
          "Gloss shard for this surah is missing.",
        ),
      );
      return;
    }
    shardEntries += keys.length;
    const seen = new Set<string>();
    for (const key of keys) {
      if (seen.has(key)) {
        issues.push(
          issue(
            resource,
            `${surah}:${key}`,
            "gloss-key-unique",
            "Gloss key appears more than once in the shard.",
          ),
        );
      }
      seen.add(key);
      const [ayahText, positionText] = key.split(":");
      const ayah = Number(ayahText);
      const position = Number(positionText);
      const wordCount = data.wordCountsByVerse[`${surah}:${ayah}`];
      if (
        !Number.isInteger(ayah) ||
        ayah < 1 ||
        ayah > count ||
        !Number.isInteger(position) ||
        position < 1 ||
        wordCount === undefined ||
        position > wordCount + 1
      ) {
        issues.push(
          issue(
            resource,
            `${surah}:${key}`,
            "gloss-key-in-range",
            "Gloss key is outside the verse's recorded word positions plus marker.",
          ),
        );
      }
    }
    for (let ayah = 1; ayah <= count; ayah += 1) {
      const wordCount = data.wordCountsByVerse[`${surah}:${ayah}`];
      if (wordCount === undefined) continue;
      for (let position = 1; position <= wordCount + 1; position += 1) {
        const id = `${surah}:${ayah}:${position}`;
        const present = seen.has(`${ayah}:${position}`);
        if (!present && !pinned.has(id)) {
          issues.push(
            issue(
              resource,
              id,
              "gloss-present",
              position === wordCount + 1
                ? "Verse marker entry is missing from the shard."
                : "Word position has no gloss and is not a pinned known gap.",
            ),
          );
        }
        if (present && pinned.has(id)) {
          issues.push(
            issue(
              resource,
              id,
              "known-missing-glosses",
              "Pinned known gap now carries a gloss. Filling it requires a reviewed provenance change updating the pin; glosses must never be invented.",
            ),
          );
        }
      }
    }
  });
  if (shardEntries !== data.englishEntryCount) {
    issues.push(
      issue(
        resource,
        "entries",
        "gloss-shard-total",
        `Shards carry ${shardEntries} gloss/marker entries, recorded englishEntryCount is ${data.englishEntryCount} (glosses present plus verse markers; known gaps carry no entry).`,
      ),
    );
  }
  return issues;
}

export interface LibrarySource {
  id: string;
  source: {
    source?: unknown;
    edition?: unknown;
    url?: unknown;
    sha256?: unknown;
  };
}

/**
 * Library manifest integrity: unique edition ids, recorded source/edition/
 * URL/SHA-256 for every edition, and exact agreement between manifest ids
 * and the shipped edition directories. The recorded checksums identify the
 * source exports; where the export itself is not in the repo the hash
 * cannot be re-verified here and must not be treated as verified content.
 */
export function validateLibraryManifest(
  resource: string,
  sources: readonly LibrarySource[],
  shippedIds: readonly string[],
): CorpusIssue[] {
  const issues: CorpusIssue[] = [];
  const ids = new Map<string, number>();
  for (const entry of sources) {
    ids.set(entry.id, (ids.get(entry.id) ?? 0) + 1);
    const { source } = entry;
    if (typeof source.source !== "string" || source.source.trim() === "") {
      issues.push(issue(resource, entry.id, "manifest-source", "Source is not recorded."));
    }
    if (typeof source.edition !== "string" || source.edition.trim() === "") {
      issues.push(issue(resource, entry.id, "manifest-edition", "Edition is not recorded."));
    }
    if (typeof source.url !== "string" || !source.url.startsWith("https://")) {
      issues.push(
        issue(resource, entry.id, "manifest-url", "Source URL is not recorded as https."),
      );
    }
    if (typeof source.sha256 !== "string" || !/^[0-9a-f]{64}$/u.test(source.sha256)) {
      issues.push(
        issue(resource, entry.id, "manifest-checksum", "Recorded SHA-256 is missing or malformed."),
      );
    }
  }
  for (const [id, occurrences] of ids) {
    if (occurrences > 1) {
      issues.push(
        issue(resource, id, "manifest-id-unique", `Edition id appears ${occurrences} times.`),
      );
    }
  }
  const shipped = new Set(shippedIds);
  for (const id of ids.keys()) {
    if (!shipped.has(id)) {
      issues.push(
        issue(resource, id, "manifest-shipped", "Manifest edition has no shipped directory."),
      );
    }
  }
  for (const id of shipped) {
    if (!ids.has(id)) {
      issues.push(
        issue(
          resource,
          id,
          "manifest-recorded",
          "Shipped edition directory has no manifest entry.",
        ),
      );
    }
  }
  return issues;
}

/** A recorded checksum must match the bytes of the in-repo source export. */
export function validateRecordedChecksum(
  resource: string,
  id: string,
  recorded: unknown,
  actualSha256: string,
): CorpusIssue[] {
  if (typeof recorded !== "string" || !/^[0-9a-f]{64}$/u.test(recorded)) {
    return [issue(resource, id, "checksum-recorded", "Recorded SHA-256 is missing or malformed.")];
  }
  if (recorded !== actualSha256) {
    return [
      issue(
        resource,
        id,
        "checksum-mismatch",
        "Source export bytes do not match the recorded SHA-256. Report and re-import from a reviewed source; do not edit the export or the checksum to force a match.",
      ),
    ];
  }
  return [];
}

export interface SurahMetadataRow {
  number: number;
  ayahCount: number;
  revelationOrder: number;
  revelationPlace: string;
  nameTransliteration: string;
  nameSimple: string;
  nameArabic: string;
}

/** Surah metadata: 114 ordered rows, ayah counts agreeing with the corpus, revelation order a permutation. */
export function validateSurahMetadata(
  rows: readonly SurahMetadataRow[],
  counts: readonly number[] = SURAH_AYAH_COUNTS,
): CorpusIssue[] {
  const resource = "metadata:surah";
  const issues: CorpusIssue[] = [];
  if (rows.length !== counts.length) {
    issues.push(
      issue(
        resource,
        "surahs",
        "surah-metadata-count",
        `Expected ${counts.length} rows, found ${rows.length}.`,
      ),
    );
  }
  const revelationOrders = new Set<number>();
  rows.forEach((row, index) => {
    const surah = index + 1;
    if (row.number !== surah) {
      issues.push(
        issue(
          resource,
          `${row.number}:*`,
          "surah-metadata-order",
          `Row at position ${surah} is numbered ${row.number}.`,
        ),
      );
    }
    if (row.ayahCount !== counts[index]) {
      issues.push(
        issue(
          resource,
          `${surah}:*`,
          "surah-ayah-count",
          `Metadata ayahCount ${row.ayahCount} disagrees with corpus count ${counts[index]}.`,
        ),
      );
    }
    if (
      !Number.isInteger(row.revelationOrder) ||
      row.revelationOrder < 1 ||
      row.revelationOrder > counts.length ||
      revelationOrders.has(row.revelationOrder)
    ) {
      issues.push(
        issue(
          resource,
          `${surah}:*`,
          "revelation-order",
          "Revelation order is duplicated or out of range.",
        ),
      );
    }
    revelationOrders.add(row.revelationOrder);
    if (row.revelationPlace !== "makkah" && row.revelationPlace !== "madinah") {
      issues.push(
        issue(
          resource,
          `${surah}:*`,
          "revelation-place",
          "Revelation place is not makkah or madinah.",
        ),
      );
    }
    for (const [field, value] of [
      ["nameTransliteration", row.nameTransliteration],
      ["nameSimple", row.nameSimple],
      ["nameArabic", row.nameArabic],
    ] as const) {
      if (typeof value !== "string" || value.trim() === "") {
        issues.push(issue(resource, `${surah}:*`, "surah-name-present", `${field} is empty.`));
      }
    }
  });
  return issues;
}

export interface AudioReciter {
  identifier: string;
  englishName: string;
  arabicName: string;
  bitrate: number;
}

/**
 * Audio reference metadata shape only: unique well-formed reciter
 * identifiers and supported bitrates. Availability and rights are never
 * inferred from a reference; no network probe runs in validation.
 */
export function validateAudioReferences(reciters: readonly AudioReciter[]): CorpusIssue[] {
  const resource = "audio:reciters";
  const issues: CorpusIssue[] = [];
  if (reciters.length === 0) {
    issues.push(
      issue(resource, "reciters", "audio-reciters-present", "No reciter references are recorded."),
    );
  }
  const seen = new Set<string>();
  for (const reciter of reciters) {
    if (!/^ar\.[a-z0-9]+$/u.test(reciter.identifier)) {
      issues.push(
        issue(resource, reciter.identifier, "audio-identifier", "Reciter identifier is malformed."),
      );
    }
    if (seen.has(reciter.identifier)) {
      issues.push(
        issue(
          resource,
          reciter.identifier,
          "audio-identifier-unique",
          "Reciter identifier is duplicated.",
        ),
      );
    }
    seen.add(reciter.identifier);
    if (![64, 128, 192].includes(reciter.bitrate)) {
      issues.push(
        issue(
          resource,
          reciter.identifier,
          "audio-bitrate",
          `Bitrate ${reciter.bitrate} is not a supported CDN bitrate.`,
        ),
      );
    }
    if (!reciter.englishName?.trim() || !reciter.arabicName?.trim()) {
      issues.push(
        issue(resource, reciter.identifier, "audio-reciter-name", "Reciter name is empty."),
      );
    }
  }
  return issues;
}
