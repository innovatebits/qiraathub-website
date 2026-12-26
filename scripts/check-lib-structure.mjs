#!/usr/bin/env node
/**
 * Phase 3B2 guard: apps/web/src/lib is grouped into feature subfolders
 * (site/ 3B2a, reader/ 3B2b, auth/ + personal/ 3B2c, platform/ +
 * features/ + governance/ 3B2d; offline/ and supabase/ already grouped).
 * No flat files may land at the lib root: the allowlist is empty and
 * stays empty. Runs inside `bun run lint` (CI) from the repo root;
 * paths resolve from this script, not the cwd, so it also works when
 * invoked from apps/web.
 */
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const libDir = join(repoRoot, "apps/web/src/lib");

// No flat lib-root files remain (3B2d). Keep empty.
const ALLOWLIST = new Set([]);

const flat = readdirSync(libDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
  .map((entry) => entry.name)
  .sort();
const violations = flat.filter((name) => !ALLOWLIST.has(name));
const stale = [...ALLOWLIST].filter((name) => !flat.includes(name));
if (violations.length > 0 || stale.length > 0) {
  for (const name of violations) {
    console.error(
      `check-lib-structure: new flat file apps/web/src/lib/${name} — put it in a feature subfolder (site/, auth/, reader/, personal/, offline/, platform/, features/, governance/, supabase/) instead.`,
    );
  }
  for (const name of stale) {
    console.error(
      `check-lib-structure: allowlist entry ${name} no longer exists at lib root — remove it from scripts/check-lib-structure.mjs (allowlist only shrinks).`,
    );
  }
  process.exit(1);
}
console.log(`check-lib-structure: ${flat.length} flat lib files, all allowlisted.`);
