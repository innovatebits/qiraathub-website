import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { SHARD_BASE_PATH } from "@qiraathub/quran-data/shards";
import { createQuranStore, type ShardReader } from "@qiraathub/quran-data/store";

/**
 * Quran text, translations, word glosses and search, read one surah at a time. On Cloudflare the shards are static assets
 * fetched through the ASSETS binding (they are not compiled into the Worker, whose cold-start CPU was the cause of
 * intermittent 503s); under Node (`next dev`, `next build` prerendering, tests) they are read from `public/`.
 * `/_quran-data/*` is in `run_worker_first` (wrangler.jsonc) so the Worker can refuse direct public requests for it.
 */
interface AssetFetcher {
  fetch(request: Request): Promise<Response>;
}

function getAssets(): AssetFetcher | undefined {
  try {
    return (getCloudflareContext().env as { ASSETS?: AssetFetcher }).ASSETS;
  } catch {
    return undefined; // not running in a Worker
  }
}

const readShard: ShardReader = async (path) => {
  const assets = getAssets();
  if (assets) {
    const response = await assets.fetch(new Request(`https://assets.invalid/${SHARD_BASE_PATH}/${path}`));
    if (!response.ok) throw new Error(`Quran data ${path} is unavailable (${response.status}).`);
    return response.json();
  }

  const [{ readFile }, { join }] = await Promise.all([import("node:fs/promises"), import("node:path")]);
  return JSON.parse(await readFile(join(process.cwd(), "public", SHARD_BASE_PATH, path), "utf8")) as unknown;
};

export const quranStore = createQuranStore(readShard);
