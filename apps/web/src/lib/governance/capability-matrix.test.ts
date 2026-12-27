import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { featureFlags, protectedCapabilities } from "../features/features";

const REPO_ROOT = path.resolve(__dirname, "../../../../..");
const MATRIX_PATH = path.join(REPO_ROOT, "docs/CAPABILITY_MATRIX.md");
const APP_ROOT = path.join(REPO_ROOT, "apps/web/src/app");

function collectAppRoutes(dir: string, prefix = ""): string[] {
  const routes: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      routes.push(
        ...collectAppRoutes(
          path.join(dir, entry.name),
          `${prefix}/${entry.name}`,
        ),
      );
    } else if (/^(page|route)\.(ts|tsx)$/u.test(entry.name)) {
      routes.push(prefix || "/");
    }
  }
  return routes.sort();
}

describe("capability matrix traceability (#73)", () => {
  const matrix = fs.readFileSync(MATRIX_PATH, "utf8");

  it("inventories every protected capability", () => {
    for (const capability of protectedCapabilities) {
      expect(matrix).toContain(`\`${capability}\``);
    }
  });

  it("inventories every optional feature flag", () => {
    for (const flag of Object.keys(featureFlags)) {
      expect(matrix).toContain(`\`${flag}\``);
    }
  });

  it("inventories every App Router page and API route", () => {
    const routes = collectAppRoutes(APP_ROOT);
    expect(routes.length).toBeGreaterThan(0);
    for (const route of routes) {
      expect(matrix).toContain(`\`${route}\``);
    }
  });

  it("inventories generated and operational surfaces", () => {
    for (const surface of [
      "/sitemap.xml",
      "/robots.txt",
      "/manifest.webmanifest",
      "/sw.js",
      "/offline.html",
      "/surah-headers/*",
      "/og-image.png",
    ]) {
      expect(matrix).toContain(surface);
    }
  });

  it("records the required audit deliverables", () => {
    for (const section of [
      "Route & Surface Inventory",
      "Content Source Inventory & Rights Status",
      "Traceability Map",
      "Documentation Consistency Check",
      "Discrepancy Register",
      "Proposed Issue Hygiene",
      "Roadmap Status Summary",
      "Drift Protection",
    ]) {
      expect(matrix).toContain(section);
    }

    for (const reference of [
      "docs/CONTENT_RIGHTS_REGISTER.md",
      "docs/feature-flags.md",
      "ADR-001",
      "ADR-014",
      "#73",
      "#74",
      "#93",
      "#94",
    ]) {
      expect(matrix).toContain(reference);
    }
  });

  it("reconciles enablement dispositions to ADR-022 all-on (#111)", () => {
    expect(matrix).toContain("ADR-022");
    expect(matrix).toContain("39 of 42 flags `true`");
    for (const stale of [
      "optional flags off",
      "every optional flag defaults `false`",
      "Keep off until",
      "code present but off",
      "pages exist but off",
    ]) {
      expect(matrix).not.toContain(stale);
    }
  });

  it("keeps rights status separate and records that no admin UI exists", () => {
    expect(matrix).toContain("Technical state");
    expect(matrix).toContain("Rights status");
    expect(matrix).toContain("Administrative/operational UI");
    expect(matrix).toContain("none exists on `main`");
  });
});
