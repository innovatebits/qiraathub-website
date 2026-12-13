import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../../../..");
const checklist = fs.readFileSync(
  path.join(REPO_ROOT, "docs/RELEASE_CHECKLIST.md"),
  "utf8",
);
const envExample = fs.readFileSync(
  path.join(REPO_ROOT, ".env.example"),
  "utf8",
);

// The release checklist (#74) must keep its structure and stay in step with the environment surface.
describe("release checklist (#74)", () => {
  it("keeps every required section and states it is not a go-live decision", () => {
    for (const heading of [
      "## 1. Decision rule",
      "## 2. Release gates",
      "## 3. Smoke tests",
      "## 4. Environment and configuration matrix",
      "## 5. Release record template",
      "## 6. Rollback procedure",
      "## 7. Release notes and versioning",
      "## 8. Decisions that need the owner",
    ]) {
      expect(checklist).toContain(heading);
    }
    expect(checklist).toContain("No go-live decision has been made");
  });

  it("gives every gate an owner, evidence requirement and pass rule", () => {
    const gateRows = checklist
      .split("\n")
      .filter((line) => /^\| G\d+\s*\|/.test(line));
    expect(gateRows.length).toBeGreaterThanOrEqual(17);
    for (const row of gateRows) {
      const cells = row
        .split("|")
        .map((cell) => cell.trim())
        .filter(Boolean);
      expect(cells).toHaveLength(6);
      for (const cell of cells) expect(cell.length).toBeGreaterThan(0);
    }
  });

  it("lists every non-flag environment variable from .env.example", () => {
    const names = [...envExample.matchAll(/^([A-Z][A-Z0-9_]+)=/gm)]
      .map((match) => match[1]!)
      .filter((name) => !name.startsWith("NEXT_PUBLIC_FEATURE_"));
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(checklist).toContain(`\`${name}\``);
  });

  it("counts the feature flags it points to", () => {
    const flags = new Set(
      envExample.match(/^NEXT_PUBLIC_FEATURE_[A-Z_]+(?==)/gm),
    );
    expect(checklist).toContain(
      `${flags.size} \`NEXT_PUBLIC_FEATURE_*\` flags`,
    );
  });
});
