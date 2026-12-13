import { describe, expect, it } from "vitest";
import { buildAccountExport, exportFileName, isDeleteConfirmed } from "./account-export";

const exportedAt = new Date("2026-12-04T10:00:00.000Z");

describe("buildAccountExport", () => {
  it("includes the user's data and leaves out sync internals", () => {
    const result = buildAccountExport({
      user: { id: "u1", email: "reader@example.test" },
      profile: {
        id: "u1",
        preferred_language: "en",
        reader_preferences: { fontSize: 20 },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-02T00:00:00Z",
      } as never,
      bookmarks: [
        { surah_number: 1, ayah_number: 2, created_at: "c", client_id: "secret", is_deleted: false, last_operation_id: "op" },
      ] as never,
      notes: [
        { surah_number: 2, ayah_number: 3, content: "Note", created_at: "c", updated_at: "u", client_id: "secret", last_operation_id: "op" },
      ] as never,
      progress: { surah_number: 5, ayah_number: 6, updated_at: "p", last_operation_id: "op" } as never,
      exportedAt,
    });

    expect(result.format).toBe("qiraathub-account-export-v1");
    expect(result.exportedAt).toBe("2026-12-04T10:00:00.000Z");
    expect(result.account).toEqual({ id: "u1", email: "reader@example.test" });
    expect(result.bookmarks).toEqual([{ surah: 1, ayah: 2, createdAt: "c" }]);
    expect(result.notes[0]).toMatchObject({ surah: 2, ayah: 3, content: "Note" });
    expect(result.readingProgress).toEqual({ surah: 5, ayah: 6, updatedAt: "p" });
    const json = JSON.stringify(result);
    expect(json).not.toContain("secret");
    expect(json).not.toContain("last_operation_id");
    expect(json).not.toContain("op\"");
  });

  it("exports reading history and learning plans, and defaults them to empty", () => {
    const base = { user: { id: "u1", email: null }, profile: null, bookmarks: [], notes: [], progress: null, exportedAt };
    expect(buildAccountExport(base).readingHistory).toEqual([]);
    expect(buildAccountExport(base).learningPlans).toEqual([]);
    const result = buildAccountExport({
      ...base,
      readingDays: [{ user_id: "u1", day: "2026-12-14", ayahs_read: 4, seconds_read: 90, created_at: "c", updated_at: "u" }],
      learningPlans: [{ id: "x", user_id: "u1", plan_slug: "quran-in-30-days", started_at: "s", current_day: 3, completed_at: null, updated_at: "u" }],
    });
    expect(result.readingHistory).toEqual([{ day: "2026-12-14", ayahsRead: 4, secondsRead: 90 }]);
    expect(result.learningPlans).toEqual([{ plan: "quran-in-30-days", startedAt: "s", currentDay: 3, completedAt: null }]);
    expect(JSON.stringify(result)).not.toContain("user_id");
  });

  it("handles an account with no data", () => {
    const result = buildAccountExport({
      user: { id: "u1", email: null },
      profile: null,
      bookmarks: [],
      notes: [],
      progress: null,
      exportedAt,
    });
    expect(result.profile).toBeNull();
    expect(result.readingProgress).toBeNull();
    expect(result.bookmarks).toEqual([]);
  });
});

describe("exportFileName", () => {
  it("is dated", () => {
    expect(exportFileName(exportedAt)).toBe("qiraathub-export-2026-12-04.json");
  });
});

describe("isDeleteConfirmed", () => {
  it("requires the exact word", () => {
    expect(isDeleteConfirmed("DELETE")).toBe(true);
    expect(isDeleteConfirmed("  DELETE ")).toBe(true);
    expect(isDeleteConfirmed("delete")).toBe(false);
    expect(isDeleteConfirmed("")).toBe(false);
    expect(isDeleteConfirmed(null)).toBe(false);
  });
});
