#!/usr/bin/env node
/**
 * Phase 1: single source of truth for the release version.
 *
 * The root package.json `version` is the release version (see CHANGELOG.md
 * and docs/DEPLOYMENT.md). Workspace packages are private and consumed via
 * `workspace:*`, so they do not carry their own version; if one reappears it
 * must equal the root version. This gate fails CI on drift instead of
 * relying on remembering to bump seven files.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
if (!/^\d+\.\d+\.\d+$/.test(root.version ?? "")) {
  console.error(`root package.json version is not semver: ${root.version}`);
  process.exit(1);
}

let failed = false;
for (const base of ["apps", "packages"]) {
  for (const entry of readdirSync(join(process.cwd(), base))) {
    const path = join(base, entry, "package.json");
    let pkg;
    try {
      pkg = JSON.parse(readFileSync(join(process.cwd(), path), "utf8"));
    } catch {
      continue;
    }
    if (pkg.version !== undefined && pkg.version !== root.version) {
      console.error(`${path} version ${pkg.version} != root version ${root.version}`);
      failed = true;
    }
  }
}

// Phase 2: the runtime version constant (health endpoint, error-tracking
// release, service-worker cache version) must mirror the root version.
try {
  const versionTs = readFileSync(
    join(process.cwd(), "apps/web/src/lib/platform/version.ts"),
    "utf8",
  );
  const match = versionTs.match(/APP_VERSION = "([^"]+)"/u);
  if (!match || match[1] !== root.version) {
    console.error(
      `apps/web/src/lib/platform/version.ts APP_VERSION ${match?.[1]} != root version ${root.version}`,
    );
    failed = true;
  }
} catch {
  console.error("apps/web/src/lib/platform/version.ts is missing");
  failed = true;
}

if (failed) process.exit(1);
console.log(`version sync OK (root version ${root.version} is the single source of truth)`);
