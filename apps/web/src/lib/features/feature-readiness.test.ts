import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildFeatureFlags,
  featureFlags,
  protectedCapabilities,
} from "./features";

const REPO_ROOT = path.resolve(__dirname, "../../../../..");
const READINESS_PATH = path.join(REPO_ROOT, "docs/FEATURE_READINESS.md");
const PR_TEMPLATE_PATH = path.join(REPO_ROOT, ".github/PULL_REQUEST_TEMPLATE.md");
const ISSUE_TEMPLATE_PATH = path.join(
  REPO_ROOT,
  ".github/ISSUE_TEMPLATE/feature_readiness.yml",
);
const MATRIX_PATH = path.join(REPO_ROOT, "docs/CAPABILITY_MATRIX.md");
const MVP_SCOPE_PATH = path.join(REPO_ROOT, "docs/MVP_SCOPE.md");
const FLAGS_PATH = path.join(REPO_ROOT, "docs/feature-flags.md");

function read(file: string) {
  return fs.readFileSync(file, "utf8");
}

describe("feature readiness gate (#94)", () => {
  const readiness = read(READINESS_PATH);

  it("records the full lifecycle and release authority", () => {
    for (const status of [
      "Not started",
      "In progress",
      "Implemented, not verified",
      "Ready for release",
      "Released",
      "Disabled / rolled back",
      "Deprecated",
    ]) {
      expect(readiness).toContain(status);
    }

    for (const reference of [
      "#93",
      "#94",
      "#74",
      "#73",
      "ADR-010",
      "CAPABILITY_MATRIX.md",
      "MVP_SCOPE.md",
    ]) {
      expect(readiness).toContain(reference);
    }

    for (const section of [
      "Lifecycle Status",
      "Required Record for Every Feature Issue",
      "Definition of Ready for Release",
      "Current Enablement Decision",
      "Enforcement Boundaries",
      "Required Flag Tests",
      "Milestone Readiness Review",
      "Release Record and Rollback",
      "Drift Protection",
    ]) {
      expect(readiness).toContain(section);
    }
  });

  it("keeps the core reader protected and every optional capability off", () => {
    for (const capability of protectedCapabilities) {
      expect(readiness).toContain(`\`${capability}\``);
    }
    for (const flag of Object.keys(featureFlags)) {
      expect(readiness).toContain(`\`${flag}\``);
    }

    const defaults = buildFeatureFlags({});
    for (const [flag, enabled] of Object.entries(defaults)) {
      expect(enabled, `${flag} must default off`).toBe(false);
    }

    expect(readiness).toContain("Core guest Quran reading is protected");
    expect(readiness).toContain("No optional capability is **Ready for release**");
  });

  it("requires readiness checks in the pull request workflow", () => {
    const template = read(PR_TEMPLATE_PATH);
    expect(template).toContain("Feature readiness (#94)");
    expect(template).toContain("docs/FEATURE_READINESS.md");
    expect(template).toContain("does not promote a capability solely because");
    expect(template).toContain("approved release milestone");
    expect(template).toContain("default off");
    expect(template).toContain("UI, route and server/data boundaries");
    expect(template).toContain("Flag-enabled and flag-disabled behavior");
    expect(template).toContain("Guest Quran reading");
    expect(template).toContain("Disable/rollback steps");
  });

  it("captures the required feature issue record", () => {
    const template = read(ISSUE_TEMPLATE_PATH);
    for (const id of [
      "capability",
      "lifecycle",
      "parent_phase_epic",
      "target_milestone",
      "owner",
      "dependencies",
      "scope",
      "acceptance_criteria",
      "test_plan",
      "evidence",
      "feature_flag",
      "default_state",
      "specialist_gates",
      "rollback",
    ]) {
      expect(template).toContain(`id: ${id}`);
    }
    expect(template).toContain("Ready for release");
    expect(template).toContain("guest Quran reading");
  });

  it("maps the capability inventory to the #94 lifecycle", () => {
    const matrix = read(MATRIX_PATH);
    expect(matrix).toContain("FEATURE_READINESS.md");
    expect(matrix).toContain("Mapping to the #94 lifecycle");
    expect(matrix).toContain("Implemented, not verified");
    expect(matrix).toContain("Ready for release only when");
    expect(matrix).toContain("A capability whose milestone association cannot be verified is not Ready for release");
  });

  it("records the exact MVP enablement disposition", () => {
    const scope = read(MVP_SCOPE_PATH);
    expect(scope).toContain(
      "MVP feature set: enabled in code (ADR-022), release evidence pending",
    );
    expect(scope).toContain("Protected guest capabilities");
    expect(scope).toContain("Optional capabilities enabled in code, release evidence pending");
    expect(scope).toContain("Explicitly deferred beyond MVP");
    expect(scope).toContain("FEATURE_READINESS.md");

    for (const capability of protectedCapabilities) {
      expect(scope).toContain(`\`${capability}\``);
    }
    for (const flag of Object.keys(featureFlags)) {
      expect(scope).toContain(`\`${flag}\``);
    }
  });

  it("points the flag inventory at the readiness decision", () => {
    const flags = read(FLAGS_PATH);
    expect(flags).toContain("FEATURE_READINESS.md");
    expect(flags).toContain("no optional capability is Ready for release");
    expect(flags).toContain("any capability enabled in code is an owner decision");
  });
});
