import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { featureConfig, type FeatureFlag } from "./features";

/**
 * Flag-consumer guard (#94/#112).
 *
 * A flag nobody reads is not a safety switch: flipping it off changes
 * nothing, so it must not be presented as an availability control.
 * Every flag in `featureConfig` must be referenced by application code
 * outside the registry and tests, except the explicitly recorded
 * unconsumed set below. Wiring one of those flags (or adding a new
 * unconsumed flag) fails this test until the record is updated, so the
 * gap can neither grow silently nor be claimed fixed without code.
 *
 * Recorded 2026-12-30: the three homepage-section flags have no
 * consumer in the current home shell (only `homeLearningPaths` is read,
 * for metadata copy). They are enabled under ADR-022, so nothing is
 * wrongly hidden today, but disabling them would not hide any section.
 * Owner: #94/#110 — wire them to real sections or remove the flags in a
 * reviewed change; do not flip values as a substitute.
 */
const UNCONSUMED_FLAGS: FeatureFlag[] = [
  "homePersonalization",
  "homeResourceDiscovery",
  "homeTrustContent",
];

const SRC_ROOT = path.resolve(__dirname, "../..");
const REGISTRY = path.join(__dirname, "features.ts");

function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectSourceFiles(full));
    else if (/\.(ts|tsx)$/u.test(entry.name) && !/\.test\.(ts|tsx)$/u.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe("feature flag consumers (#94/#112)", () => {
  const corpus = collectSourceFiles(SRC_ROOT)
    .filter((file) => file !== REGISTRY)
    .map((file) => fs.readFileSync(file, "utf8"))
    .join("\n");

  it("every flag is read by application code, except the recorded unconsumed set", () => {
    const unconsumed = (Object.keys(featureConfig) as FeatureFlag[]).filter(
      (flag) => !new RegExp(`\\b${flag}\\b`, "u").test(corpus),
    );
    expect(unconsumed.sort()).toEqual([...UNCONSUMED_FLAGS].sort());
  });

  it("the unconsumed record names only real flags", () => {
    for (const flag of UNCONSUMED_FLAGS) expect(featureConfig).toHaveProperty(flag);
  });
});
