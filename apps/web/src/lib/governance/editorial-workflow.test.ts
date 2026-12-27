import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CONTENT_CLASSES,
  EDITORIAL_STATES,
} from "@qiraathub/quran-data/editorial";

const REPO_ROOT = path.resolve(__dirname, "../../../../..");
const doc = fs.readFileSync(
  path.join(REPO_ROOT, "docs/EDITORIAL_WORKFLOW.md"),
  "utf8",
);

// The workflow doc (#76) must keep its structure, list every state and content class the contract
// defines, and keep saying that the contract is not wired and rights are not a runtime gate.
describe("editorial workflow doc (#76)", () => {
  it("keeps every required section", () => {
    for (const heading of [
      "## 1. What exists today, and one finding",
      "## 2. Content classes, source of truth and proposed review",
      "## 3. Lifecycle and transitions",
      "## 4. Required resource record",
      "## 5. Corrections and withdrawal",
      "## 6. What meeting #76 fully would still take",
      "## 7. Decisions for the owner",
    ]) {
      expect(doc).toContain(heading);
    }
  });

  it("names every lifecycle state defined in code", () => {
    for (const state of EDITORIAL_STATES) expect(doc).toContain(`\`${state}\``);
  });

  it("covers every content class defined in code", () => {
    expect(CONTENT_CLASSES.length).toBeGreaterThan(0);
    const section = doc.split("## 2.")[1]!.split("## 3.")[0]!;
    expect(section.match(/^\| (?!Class|---)/gm)?.length).toBe(
      CONTENT_CLASSES.length,
    );
  });

  it("is honest about its status", () => {
    expect(doc).toContain("proposals, not approved policy");
    expect(doc).toContain("nothing calls it at runtime yet");
    expect(doc).toContain("rights are not a runtime gate");
  });

  it("does not claim a runtime rights gate anywhere in the architecture docs", () => {
    const architecture = fs.readFileSync(
      path.join(REPO_ROOT, "docs/architecture.md"),
      "utf8",
    );
    expect(architecture).not.toContain(
      "rights-managed content checks its intended use",
    );
  });
});
