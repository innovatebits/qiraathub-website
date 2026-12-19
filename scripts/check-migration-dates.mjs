#!/usr/bin/env node
/**
 * Phase 1 gate: a Supabase migration filename must not be dated in the future.
 *
 * Future-dated migrations (the repo reached 20261220 on a 16 Dec head) break
 * the mental model that filename order == authored order and make hosted
 * `supabase db push` history hard to reason about. New migrations must use
 * the actual authoring date (UTC).
 *
 * GRANDFATHERED lists migrations that were already merged/applied before this
 * gate existed. Renaming an applied migration is more dangerous than the
 * future date, so they stay; do not add new entries without an ADR note.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";

const GRANDFATHERED = new Set(["20261220000000_contact_rpc_service_role_only.sql"]);

const dir = join(process.cwd(), "supabase", "migrations");
const today = new Date().toISOString().slice(0, 10).replaceAll("-", "");
let failed = false;

for (const file of readdirSync(dir).sort()) {
  const match = file.match(/^(\d{8})(\d{6})_.+\.sql$/);
  if (!match) {
    console.error(`migration filename does not match YYYYMMDDHHMMSS_name.sql: ${file}`);
    failed = true;
    continue;
  }
  if (match[1] > today && !GRANDFATHERED.has(file)) {
    console.error(
      `migration ${file} is dated ${match[1]}, after today (${today}). ` +
        "Rename it to the actual authoring date before merging.",
    );
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(`migration dates OK (today=${today}, grandfathered=${GRANDFATHERED.size})`);
