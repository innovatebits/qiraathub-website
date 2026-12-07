import { describe, expect, it } from "vitest";
import { describeNotice, describeQuarantined } from "./attention-copy";
import { attentionCount, displayStatusForSyncRun } from "./sync-status";

describe("displayStatusForSyncRun", () => {
  it("reports synced only for a completed run", () => {
    expect(displayStatusForSyncRun({ status: "synced" })).toBe("synced");
    for (const status of ["offline", "different-user", "backoff"] as const) {
      expect(displayStatusForSyncRun({ status })).toBe("pending");
    }
  });
});

describe("attentionCount", () => {
  it("is zero for a run with nothing to report", () => {
    expect(attentionCount({ status: "synced" })).toBe(0);
  });

  it("adds the changes set aside and the note conflicts settled", () => {
    expect(attentionCount({ status: "synced", quarantined: 2 })).toBe(2);
    expect(attentionCount({ status: "synced", conflicts: 1 })).toBe(1);
    expect(attentionCount({ status: "synced", quarantined: 2, conflicts: 3 })).toBe(5);
  });
});

describe("the placeholder wording", () => {
  const base = { id: "n", ownerId: "o", noteClientId: "c", surahNumber: 2, ayahNumber: 255, createdAt: "2026-01-01T00:00:00.000Z" };

  it("names the place and what happened for each kind of notice", () => {
    expect(describeNotice({ ...base, kind: "delete-not-applied" })).toContain("Surah 2, ayah 255");
    expect(describeNotice({ ...base, kind: "delete-not-applied" })).toContain("kept");
    expect(describeNotice({ ...base, kind: "note-kept-both" })).toContain("Both versions were kept");
    expect(describeNotice({ ...base, kind: "note-kept-both", serverDeleted: true })).toContain("deleted on another device");
  });

  it("says a quarantined change is still on the device", () => {
    const text = describeQuarantined({
      type: "bookmark-upsert",
      operationId: "x",
      ownerId: "o",
      changedAt: "2026-01-01T00:00:00.000Z",
      surahNumber: 1,
      ayahNumber: 7,
      recordKey: "o:1:7",
      quarantinedAt: "2026-01-01T00:00:00.000Z",
      reason: { kind: "rejected", code: "23514" },
    });
    expect(text).toContain("Surah 1, ayah 7");
    expect(text).toContain("still on this device");
    expect(text).not.toContain("23514");
  });
});
