#!/usr/bin/env node
/**
 * Phase 3B2 guard: apps/web/src/lib is being regrouped into feature
 * subfolders (site/ done in 3B2a; auth/reader/personal/offline follow).
 * No NEW flat files may land at the lib root: every root .ts file must be
 * on the allowlist below, which only shrinks as batches move files into
 * feature folders. Runs inside `bun run lint` (CI) from the repo root;
 * paths resolve from this script, not the cwd, so it also works when
 * invoked from apps/web.
 */
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const libDir = join(repoRoot, "apps/web/src/lib");

// Remaining flat files awaiting their 3B2 batch. Shrink-only.
const ALLOWLIST = new Set([
  "account-export.test.ts",
  "account-export.ts",
  "account-gate.ts",
  "account-identity.test.ts",
  "account-identity.ts",
  "analytics-env.ts",
  "analytics.test.ts",
  "analytics.ts",
  "auth-email-templates.test.ts",
  "auth-errors.test.ts",
  "auth-errors.ts",
  "auth-oauth.test.ts",
  "auth-oauth.ts",
  "ayah-locations.ts",
  "backup-recovery.test.ts",
  "brand-audit.test.ts",
  "capability-matrix.test.ts",
  "child-safeguarding.test.ts",
  "client-ip.ts",
  "contact.test.ts",
  "contact.ts",
  "dev-mushaf.test.ts",
  "dev-mushaf.ts",
  "dialog-focus.ts",
  "editorial-workflow.test.ts",
  "error-recovery.test.ts",
  "error-recovery.ts",
  "extra-translation.test.ts",
  "extra-translation.ts",
  "feature-availability.test.ts",
  "feature-availability.ts",
  "feature-config-snapshot.test.ts",
  "feature-readiness.test.ts",
  "features.test.ts",
  "features.ts",
  "feedback.test.ts",
  "feedback.ts",
  "glyph-data.test.ts",
  "glyph-data.ts",
  "glyph-font.ts",
  "guest-access.test.ts",
  "home-content.ts",
  "last-position.test.ts",
  "last-position.ts",
  "learning-plans.test.ts",
  "learning-plans.ts",
  "mvp-scope.test.ts",
  "observability.test.ts",
  "observability.ts",
  "personal-ayah-store.ts",
  "personal-data.ts",
  "popular.ts",
  "quran-bundle-guard.test.ts",
  "quran-store.ts",
  "rate-limit.test.ts",
  "rate-limit.ts",
  "reader-acceptance-matrix.test.ts",
  "reader-display.test.ts",
  "reader-display.ts",
  "reader-events.ts",
  "reading-data.ts",
  "reading-goal.test.ts",
  "reading-goal.ts",
  "reading-recorder.test.ts",
  "reading-recorder.ts",
  "reading-stats.test.ts",
  "reading-stats.ts",
  "release-checklist.test.ts",
  "report-client-error.ts",
  "search-response.test.ts",
  "search-response.ts",
  "security-headers.test.ts",
  "security-headers.ts",
  "surah-search.test.ts",
  "surah-search.ts",
  "switcher-data.test.ts",
  "switcher-data.ts",
  "use-auth-session.ts",
  "use-reading-goal.ts",
  "use-record-reading.ts",
  "verse-nav.test.ts",
  "verse-nav.ts",
  "verse-of-the-day.test.ts",
  "verse-of-the-day.ts",
  "verse-resource-types.test.ts",
  "verse-resource-types.ts",
  "version.ts",
  "voice-search.test.ts",
  "voice-search.ts",
  "zod-config.ts",
]);

const flat = readdirSync(libDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
  .map((entry) => entry.name)
  .sort();
const violations = flat.filter((name) => !ALLOWLIST.has(name));
const stale = [...ALLOWLIST].filter((name) => !flat.includes(name));
if (violations.length > 0 || stale.length > 0) {
  for (const name of violations) {
    console.error(
      `check-lib-structure: new flat file apps/web/src/lib/${name} — put it in a feature subfolder (site/, auth/, reader/, personal/, offline/) instead.`,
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
