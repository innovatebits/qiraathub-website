import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../../../../..");
const runbook = fs.readFileSync(
  path.join(REPO_ROOT, "docs/BACKUP_AND_RECOVERY.md"),
  "utf8",
);

// The runbook (#75) must keep its structure and must not present proposals or the local drill as
// approved objectives or a hosted restore.
describe("backup and recovery runbook (#75)", () => {
  it("keeps every required section", () => {
    for (const heading of [
      "## 1. What needs a backup and what does not",
      "## 2. Proposed recovery objectives (not approved)",
      "## 3. Manual export procedure",
      "## 4. Restore sequence",
      "## 6. Drill record",
      "## 7. Incident triggers, authority and escalation",
      "## 8. Decisions and gaps for the owner",
    ]) {
      expect(runbook).toContain(heading);
    }
  });

  it("states what the drill and the objectives are not", () => {
    expect(runbook).toContain("proposals, not approved targets");
    expect(runbook).toContain("No hosted project was backed up or restored");
    expect(runbook).toContain("no SLA is claimed");
    expect(runbook).toContain("What this does not show");
  });

  it("covers every account-owned table from the migrations", () => {
    const migrations = fs
      .readdirSync(path.join(REPO_ROOT, "supabase/migrations"))
      .map((file) =>
        fs.readFileSync(
          path.join(REPO_ROOT, "supabase/migrations", file),
          "utf8",
        ),
      )
      .join("\n");
    const tables = [
      ...migrations.matchAll(
        /create table (?:if not exists )?public\.([a-z_]+)/gi,
      ),
    ].map((match) => match[1]!);
    expect(tables.length).toBeGreaterThan(0);
    for (const table of new Set(tables)) expect(runbook).toContain(table);
  });
});
