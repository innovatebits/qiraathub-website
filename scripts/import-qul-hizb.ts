import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { UNKNOWN_QURAN_RIGHTS_REVIEW } from "@qiraathub/quran-data";
import { parseHizbResource, parseQulBoundaryRows } from "@qiraathub/quran-data/hizb";

/**
 * Usage: bun run import:quran-hizb <hizb.json> <rub.json> [--out <file>]
 * Files: QUL "Hizb" (https://qul.tarteel.ai/resources/quran-metadata/hizb) and "Rub"
 * (https://qul.tarteel.ai/resources/quran-metadata/rub), JSON format. Writes packages/quran-data/src/data/hizb-rub.json.
 */
const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const out = outIndex >= 0 ? args.splice(outIndex, 2)[1] : undefined;
const [hizbPath, rubPath] = args;

try {
  if (!hizbPath || !rubPath) throw new Error("Usage: import:quran-hizb <hizb.json> <rub.json> [--out <file>]");
  const [hizbBytes, rubBytes] = await Promise.all([readFile(resolve(hizbPath)), readFile(resolve(rubPath))]);
  const hizbs = parseQulBoundaryRows(JSON.parse(hizbBytes.toString("utf8")) as unknown, ["hizb_number", "number", "id"]);
  const rubs = parseQulBoundaryRows(JSON.parse(rubBytes.toString("utf8")) as unknown, ["rub_number", "number", "id"]);
  const resource = parseHizbResource({
    source: {
      source: "Quranic Universal Library (QUL)",
      edition: "Quran metadata: Hizb (resource 111) and Rub (resource 103)",
      license: null,
      url: "https://qul.tarteel.ai/resources/quran-metadata/hizb",
      sha256: createHash("sha256").update(hizbBytes).update(rubBytes).digest("hex"),
      verifiedAt: new Date().toISOString(),
      rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
    },
    hizbs,
    rubs,
  });
  const target = resolve(out ?? "packages/quran-data/src/data/hizb-rub.json");
  await writeFile(target, `${JSON.stringify(resource, null, 2)}\n`, "utf8");
  console.log(`Imported ${resource.hizbs.length} hizbs and ${resource.rubs.length} rubs into ${target}.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unable to import QUL hizb data.");
  process.exitCode = 1;
}
