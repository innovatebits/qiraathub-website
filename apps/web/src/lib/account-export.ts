import type { Database } from "@qiraathub/database";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type Bookmark = Database["public"]["Tables"]["bookmarks"]["Row"];
type ReadingProgress = Database["public"]["Tables"]["reading_progress"]["Row"];
type UserNote = Database["public"]["Tables"]["user_notes"]["Row"];
type ReadingDay = Database["public"]["Tables"]["reading_days"]["Row"];
type PlanEnrollment = Database["public"]["Tables"]["learning_plan_enrollments"]["Row"];

export type AccountExportInput = {
  user: { id: string; email: string | null };
  profile: Profile | null;
  bookmarks: Bookmark[];
  notes: UserNote[];
  progress: ReadingProgress | null;
  readingDays?: ReadingDay[];
  learningPlans?: PlanEnrollment[];
  exportedAt: Date;
};

/**
 * Builds the user's data export. Only the user's own records are included, and internal sync bookkeeping
 * (operation ids, soft-delete flags) is left out.
 */
export function buildAccountExport({ user, profile, bookmarks, notes, progress, readingDays = [], learningPlans = [], exportedAt }: AccountExportInput) {
  return {
    exportedAt: exportedAt.toISOString(),
    format: "qiraathub-account-export-v1",
    account: { id: user.id, email: user.email },
    profile: profile
      ? {
          preferredLanguage: profile.preferred_language,
          readerPreferences: profile.reader_preferences,
          createdAt: profile.created_at,
          updatedAt: profile.updated_at,
        }
      : null,
    bookmarks: bookmarks.map((bookmark) => ({
      surah: bookmark.surah_number,
      ayah: bookmark.ayah_number,
      createdAt: bookmark.created_at,
    })),
    notes: notes.map((note) => ({
      surah: note.surah_number,
      ayah: note.ayah_number,
      content: note.content,
      createdAt: note.created_at,
      updatedAt: note.updated_at,
    })),
    readingProgress: progress
      ? { surah: progress.surah_number, ayah: progress.ayah_number, updatedAt: progress.updated_at }
      : null,
    readingHistory: readingDays.map((day) => ({ day: day.day, ayahsRead: day.ayahs_read, secondsRead: day.seconds_read })),
    learningPlans: learningPlans.map((plan) => ({
      plan: plan.plan_slug,
      startedAt: plan.started_at,
      currentDay: plan.current_day,
      completedAt: plan.completed_at,
    })),
  };
}

export function exportFileName(date: Date): string {
  return `qiraathub-export-${date.toISOString().slice(0, 10)}.json`;
}

export const DELETE_CONFIRMATION_WORD = "DELETE";

/** The user must type the confirmation word exactly (ignoring surrounding spaces) to delete their account. */
export function isDeleteConfirmed(value: unknown): boolean {
  return typeof value === "string" && value.trim() === DELETE_CONFIRMATION_WORD;
}
