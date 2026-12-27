import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSecurityHeaders } from "../platform/security-headers";

const REPO_ROOT = path.resolve(__dirname, "../../../../..");
const doc = fs.readFileSync(
  path.join(REPO_ROOT, "docs/CHILD_SAFEGUARDING_AND_LEARNER_PRIVACY.md"),
  "utf8",
);
const migrationsDir = path.join(REPO_ROOT, "supabase/migrations");
const migrations = fs
  .readdirSync(migrationsDir)
  .map((file) => fs.readFileSync(path.join(migrationsDir, file), "utf8"))
  .join("\n");

// #77: the product must not start collecting age, guardian or location data without this
// document (and its legal review) changing first. These tests fail on that drift.
describe("child safeguarding requirements (#77)", () => {
  it("keeps every required section and states it is not legal advice or an approval", () => {
    for (const heading of [
      "## 1. What the product does today",
      "## 2. Proposed requirements",
      "## 3. Personal-data inventory",
      "## 4. Gates before any child-facing flow",
      "## 5. Decisions needed",
    ]) {
      expect(doc).toContain(heading);
    }
    expect(doc).toContain("not legal advice and approves nothing");
    expect(doc).toContain(
      "No legal review, safeguarding review or educator review has taken place",
    );
  });

  it("has unique, contiguous requirement IDs", () => {
    const ids = [...doc.matchAll(/\*\*R-(\d{2})\*\*/g)].map((match) =>
      Number(match[1]),
    );
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(ids.map((_, index) => index + 1));
  });

  it("collects no age, guardian, school, phone, address or location columns", () => {
    const columns = [
      ...migrations.matchAll(
        /^\s{2}([a-z_]+)\s+(?:text|uuid|smallint|integer|int|date|timestamptz|jsonb|boolean)\b/gim,
      ),
    ].map((match) => match[1]!);
    expect(columns.length).toBeGreaterThan(0);
    const forbidden =
      /(birth|dob|^age$|_age$|guardian|parent|school|phone|address|latitude|longitude|location)/;
    expect(columns.filter((column) => forbidden.test(column))).toEqual([]);
  });

  it("denies camera, microphone and geolocation by default", () => {
    const policy =
      buildSecurityHeaders().find(
        (header) => header.key === "Permissions-Policy",
      )?.value ?? "";
    for (const feature of ["camera=()", "microphone=()", "geolocation=()"])
      expect(policy).toContain(feature);
  });

  it("flags the privacy-page consent wording instead of claiming a consent mechanism", () => {
    const privacy = fs.readFileSync(
      path.join(REPO_ROOT, "apps/web/src/app/privacy/page.tsx"),
      "utf8",
    );
    if (privacy.includes("without appropriate consent")) {
      expect(doc).toContain("Mismatch for legal review");
    }
  });
});
