import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { buildHeaderData } from "../packages/quran-data/src/header-data-build";

const outPath = resolve("packages/quran-data/src/generated/header-data.json");
await mkdir(dirname(outPath), { recursive: true });
await writeFile(outPath, `${JSON.stringify(buildHeaderData(), null, 2)}\n`, "utf8");
console.log(`Generated header data at ${outPath}.`);
