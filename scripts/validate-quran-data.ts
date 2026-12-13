import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  sourceChecksumMatches,
  validateQuranCorpus,
} from "@qiraathub/quran-data";
import { getJuzIndex } from "@qiraathub/quran-data/juz";
import {
  compareConstantsToReference,
  compareCorpusStructure,
  formatStructureIssue,
  StructureReferenceSchema,
  validateStructureReference,
} from "@qiraathub/quran-data/structure-reference";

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
  }
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message
      : "Unable to read or validate the Quran corpus.",
  );
  process.exitCode = 1;
}
