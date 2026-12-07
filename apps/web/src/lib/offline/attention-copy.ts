import type { QuarantinedOperation, SyncNotice } from "./repository";

/**
 * PLACEHOLDER WORDING (ADR-020 step 2c). Every user-facing string about a sync conflict or a change that could not be
 * saved is here, in one file, so the owner can reword it without touching behaviour. Nothing in this file has been
 * approved. Plain language, no blame, and it always says that nothing was lost.
 */
export const attentionCopy = {
  heading: "Needs your attention",
  intro: "Some changes could not be saved the usual way. Nothing has been lost.",
  statusHint: "Some changes need your attention.",
  statusHintLink: "See what happened",
  dismiss: "Dismiss",
  retry: "Try again",
  discard: "Discard",
  discardConfirm: "Discard this change? It will be deleted from this device and cannot be recovered.",
  discardConfirmYes: "Yes, discard",
  discardConfirmNo: "Keep it",
  retryNewerEdit: "You have edited this since, so the older change was not sent again.",
  retryNotFound: "This change is no longer on this device.",
  working: "Working…",
  couldNotUpdate: "We could not update this just now. Please try again.",
} as const;

function where(item: { surahNumber: number; ayahNumber: number }) {
  return `Surah ${item.surahNumber}, ayah ${item.ayahNumber}`;
}

export function describeNotice(notice: SyncNotice): string {
  if (notice.kind === "delete-not-applied") {
    return `${where(notice)}: you deleted a note here, but it was changed on another device first, so it was kept.`;
  }
  return notice.serverDeleted
    ? `${where(notice)}: a note you edited here was deleted on another device. Your edit was kept as a new note.`
    : `${where(notice)}: a note was changed on another device and on this one. Both versions were kept as separate notes.`;
}

const KIND_LABEL: Record<QuarantinedOperation["type"], string> = {
  "bookmark-upsert": "a bookmark",
  "bookmark-delete": "removing a bookmark",
  "note-upsert": "a note",
  "note-delete": "deleting a note",
  "progress-upsert": "your reading position",
};

export function describeQuarantined(item: QuarantinedOperation): string {
  return `${where(item)}: the server did not accept ${KIND_LABEL[item.type]}. It is still on this device.`;
}
