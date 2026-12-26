#!/usr/bin/env node
/**
 * Reader-route cold-start / load check (Phase 2E).
 *
 * The regression this guards: intermittent 503s from Worker cold-start CPU
 * (see apps/web/src/lib/reader/quran-store.ts). Run against a deployed origin:
 *
 *   BASE_URL=https://qiraathub.app bun run load:check
 *
 * Each route is fetched sequentially (first hit may be cold) then in a small
 * concurrent burst. Fails (exit 1) on any non-200 or a route whose slowest
 * response exceeds LOAD_CHECK_BUDGET_MS (default 5000). This is a smoke/load
 * sanity check, not a benchmark: record results in the release notes.
 */
const base = (process.env.BASE_URL ?? "http://127.0.0.1:3300").replace(/\/$/u, "");
const budgetMs = Number(process.env.LOAD_CHECK_BUDGET_MS ?? 5000);
const routes = [
  "/",
  "/quran",
  "/surah/1",
  "/surah/2",
  "/surah/36",
  "/search?q=mercy",
  "/api/health",
];

async function timedFetch(path) {
  const started = performance.now();
  const response = await fetch(`${base}${path}`, { redirect: "manual" });
  await response.arrayBuffer();
  return { path, status: response.status, ms: Math.round(performance.now() - started) };
}

let failed = false;
for (const route of routes) {
  const cold = await timedFetch(route);
  const burst = await Promise.all(Array.from({ length: 5 }, () => timedFetch(route)));
  const slowest = Math.max(cold.ms, ...burst.map((result) => result.ms));
  const statuses = [cold, ...burst].map((result) => result.status);
  const ok = statuses.every((status) => status === 200) && slowest <= budgetMs;
  if (!ok) failed = true;
  console.log(
    `${ok ? "OK  " : "FAIL"} ${route} cold=${cold.ms}ms slowest=${slowest}ms statuses=${statuses.join(",")}`,
  );
}

if (failed) {
  console.error(`Load check failed (budget ${budgetMs}ms per route, all 200 required).`);
  process.exit(1);
}
console.log("Load check passed.");
