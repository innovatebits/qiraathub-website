/**
 * Offline personal-data repository (Phase 3C split by entity; ADR-029 freezes the synced
 * entity inventory). Import from here; the entity modules under ./repository/ are the
 * implementation and ./repository/database.ts holds the shared IndexedDB infrastructure.
 * Only the pre-split public surface is re-exported.
 */
export {
  OFFLINE_DATABASE_NAME,
  type OfflineBookmarkRecord,
  type OfflineNoteRecord,
  type OfflineProgressRecord,
  type OfflinePersonalSyncOperation,
  type QuarantineReason,
  type QuarantinedOperation,
  type SyncNoticeKind,
  type SyncNotice,
  type OfflinePersonalData,
} from "./repository/database";
export { saveLocalBookmark, getOwnerBookmarks, storeRemoteBookmark } from "./repository/bookmarks";
export {
  saveLocalNote,
  deleteLocalNote,
  getOwnerNotes,
  storeRemoteNote,
  resolveNoteConflict,
  type NoteOperation,
  type NoteConflictOutcome,
} from "./repository/notes";
export { saveLocalProgress, getOwnerProgress, storeRemoteProgress } from "./repository/progress";
export {
  getOwnerOutbox,
  quarantineOutboxOperation,
  getOwnerQuarantine,
  getOwnerNotices,
  dismissNotice,
  retryQuarantinedOperation,
  discardQuarantinedOperation,
  acknowledgeOutboxOperation,
  type RetryQuarantinedOutcome,
} from "./repository/outbox";
export {
  getOwnerOfflineData,
  reconcileOwnerRecordsAbsentFromRemote,
  clearOwnerOfflineData,
  countOwnerPendingChanges,
  clearOwnerOfflineDataIfNoPending,
  resetOfflineDatabaseForTests,
} from "./repository/owner-data";
