import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { SHARD_BASE_PATH } from "../packages/quran-data/src/shards";
import { buildShardFiles } from "../packages/quran-data/src/shards-build";

// Served as static assets by the app (and read from disk under Node). Regenerated from packages/quran-data/src/data.
const outDir = resolve("apps/web/public", SHARD_BASE_PATH);
await rm(outDir, { recursive: true, force: true });

const files = buildShardFiles();
let bytes = 0;
for (const [path, value] of Object.entries(files)) {
  const target = join(outDir, path);
  await mkdir(dirname(target), { recursive: true });
  const json = JSON.stringify(value);
  bytes += json.length;
  await writeFile(target, json, "utf8");
}
console.log(`Generated ${Object.keys(files).length} files (${(bytes / 1e6).toFixed(1)} MB) in ${outDir}.`);
