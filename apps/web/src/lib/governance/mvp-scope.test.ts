import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../../../../..");
const MVP_SCOPE_PATH = path.join(REPO_ROOT, "docs/MVP_SCOPE.md");

const SCOPE_ISSUES = [
  9, 10, 11, 13, 14, 17, 35, 36, 39, 40, 73, 74, 75, 76, 78, 79, 81, 84, 92,
  93, 94, 95, 109, 110, 111, 112, 126,
];

const ACCEPTANCE_CRITERIA = Array.from(
  { length: 14 },
  (_, index) => `AC-${String(index + 1).padStart(2, "0")}`,
);

describe("MVP scope record (#93)", () => {
  const scope = fs.readFileSync(MVP_SCOPE_PATH, "utf8");

  it("records every auditable scope section", () => {
    for (const section of [
      "Product Promise",
      "Scope Principles",
      "MVP Ticket Set",
      "Governance, Prerequisites and Historical Assignments",
      "Explicit Non-Goals",
      "Acceptance Criteria and Current Status",
      "Dependencies and Release Gates",
      "Authentication, Language and Monetization Boundaries",
      "Milestone Management Record",
      "Release Record Requirements",
      "Exit Criteria for #93",
      "Documents That Must Agree",
    ]) {
      expect(scope).toContain(section);
    }
  });

  it("references the approved issue set and governance tickets", () => {
    for (const issue of SCOPE_ISSUES) {
      expect(scope).toContain(`#${issue}`);
    }
  });

  it("keeps all fourteen acceptance criteria with an explicit status", () => {
    const statuses = [
      "Met",
      "In progress",
      "Partially met",
      "Not met",
      "Blocked",
      "Not started",
    ];
    for (const criterion of ACCEPTANCE_CRITERIA) {
      const row = scope
        .split("\n")
        .find((line) => line.startsWith(`| ${criterion} |`));
      expect(row, `missing ${criterion}`).toBeDefined();
      expect(
        statuses.some((status) => row?.includes(`**${status}**`)),
        `${criterion} has no explicit status`,
      ).toBe(true);
    }
  });

  it("reconciles enablement dispositions to ADR-022 all-on (#111)", () => {
    expect(scope).toContain("ADR-022");
    expect(scope).toContain("39 of 42 flags `true`");
    for (const stale of [
      "optional capabilities default off",
      "Flags (all default `false`)",
      "disabled in MVP pending release evidence",
      "remains disabled even if its implementation issue is closed",
    ]) {
      expect(scope).not.toContain(stale);
    }
  });

  it("records the reconciled milestone boundary and release authority", () => {
    expect(scope).toMatch(/\| GitHub milestone\s+\| `MVP`/u);
    expect(scope).toMatch(/\| Due date\s+\| None/u);
    expect(scope).toContain("#94");
    expect(scope).toContain("#74");
    expect(scope).toContain("CAPABILITY_MATRIX.md");
  });

  it("keeps post-MVP and non-goal issues out of the MVP set", () => {
    for (const nonGoal of [
      "#12",
      "#18",
      "#19",
      "#60",
      "#61",
      "#62",
      "#82",
      "#83",
      "#85",
      "#58",
      "#59",
      "#63",
      "#72",
      "#80",
      "#86",
      "#87",
      "#89",
      "#90",
      "#96",
      "#97",
      "#98",
      "#101",
      "#106",
      "#107",
      "#110",
      "#116",
    ]) {
      expect(scope).toContain(nonGoal);
    }
    expect(scope).toContain("intentionally **not** in the `MVP` milestone");
  });
});
