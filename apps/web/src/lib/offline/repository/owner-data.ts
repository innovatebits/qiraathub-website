import {
  closeOfflineDatabaseForTests,
  OFFLINE_DATABASE_NAME,
  runTransaction,
  type OfflinePersonalData,
  type OfflinePersonalSyncOperation,
  type QuarantinedOperation,
} from "./database";
import { getOwnerBookmarks } from "./bookmarks";
import { getOwnerNotes } from "./notes";
import { getOwnerProgress } from "./progress";

export async function getOwnerOfflineData(ownerId: string): Promise<OfflinePersonalData> {
  const [bookmarks, notes, progress] = await Promise.all([
    getOwnerBookmarks(ownerId),
    getOwnerNotes(ownerId),
    getOwnerProgress(ownerId),
  ]);

  return {
    bookmarks: bookmarks.filter((bookmark) => !bookmark.isDeleted),
    notes: notes.filter((note) => !note.isDeleted),
    progress: progress ?? null,
  };
}

/**
 * Removes this owner's local bookmarks and notes that a complete server snapshot no longer contains, but only those
 * with no queued change. Deciding and removing happen in ONE transaction, so an edit saved from another tab at the
 * same moment is either seen as queued (and kept) or committed after this transaction (and unaffected). Reading
 * progress is one row per user and is never reconciled here. The caller must pass a snapshot that was read completely
 * and while the session was verified; an incomplete one would remove live records (ADR-019, decision 1, gap 4).
 */
export function reconcileOwnerRecordsAbsentFromRemote(
  ownerId: string,
  remoteBookmarkKeys: ReadonlySet<string>,
  remoteNoteKeys: ReadonlySet<string>,
): Promise<{ bookmarks: number; notes: number }> {
  return runTransaction<{ bookmarks: number; notes: number }>(
    ["bookmarks", "notes", "outbox", "quarantine"],
    "readwrite",
    (transaction, setResult) => {
      const removed = { bookmarks: 0, notes: 0 };
      const queued = transaction.objectStore("outbox").index("byOwnerId").getAll(ownerId);
      const rejected = transaction.objectStore("quarantine").index("byOwnerId").getAll(ownerId);
      let ready = 0;
      const decide = () => {
        ready += 1;
        if (ready < 2) return;
        const pendingKeys = new Set(
          [
            ...(queued.result as OfflinePersonalSyncOperation[]),
            ...(rejected.result as QuarantinedOperation[]),
          ].map((operation) => operation.recordKey),
        );
        const targets = [
          { store: "bookmarks", remoteKeys: remoteBookmarkKeys },
          { store: "notes", remoteKeys: remoteNoteKeys },
        ] as const;
        for (const { store, remoteKeys } of targets) {
          const objectStore = transaction.objectStore(store);
          const records = objectStore.index("byOwnerId").getAll(ownerId);
          records.onsuccess = () => {
            for (const record of records.result as { key: string }[]) {
              if (remoteKeys.has(record.key) || pendingKeys.has(record.key)) continue;
              objectStore.delete(record.key);
              removed[store] += 1;
            }
          };
        }
        setResult(removed);
      };
      queued.onsuccess = decide;
      rejected.onsuccess = decide;
    },
  );
}

/** Removes every locally stored personal record (bookmarks, notes, progress, queued changes) for one owner. */

export function clearOwnerOfflineData(ownerId: string): Promise<void> {
  return runTransaction<void>(
    ["bookmarks", "notes", "progress", "outbox", "quarantine", "notices"],
    "readwrite",
    (transaction, setResult) => {
      for (const store of ["bookmarks", "notes", "outbox", "quarantine", "notices"] as const) {
        const objectStore = transaction.objectStore(store);
        const request = objectStore.index("byOwnerId").getAllKeys(ownerId);
        request.onsuccess = () => {
          for (const key of request.result) objectStore.delete(key);
        };
      }
      transaction.objectStore("progress").delete(ownerId);
      setResult(undefined);
    },
  );
}

/**
 * Number of changes for this owner that the server has not accepted: queued ones and quarantined ones. A quarantined
 * change is still the only copy of the user's work, so it counts as waiting (sign-out must not wipe it silently).
 */
export async function countOwnerPendingChanges(ownerId: string): Promise<number> {
  return runTransaction<number>(["outbox", "quarantine"], "readonly", (transaction, setResult) => {
    const queued = transaction.objectStore("outbox").index("byOwnerId").count(ownerId);
    const rejected = transaction.objectStore("quarantine").index("byOwnerId").count(ownerId);
    let ready = 0;
    const done = () => {
      ready += 1;
      if (ready === 2) setResult(queued.result + rejected.result);
    };
    queued.onsuccess = done;
    rejected.onsuccess = done;
  });
}

/**
 * Clears the owner's local personal data only if nothing is waiting to sync, deciding and deleting in ONE
 * transaction so a change queued from another tab cannot slip in between the check and the delete. Returns whether
 * it cleared, and the queued-change count when it did not (ADR-019, sign-out).
 */
export function clearOwnerOfflineDataIfNoPending(
  ownerId: string,
): Promise<{ cleared: boolean; pending: number }> {
  return runTransaction<{ cleared: boolean; pending: number }>(
    ["bookmarks", "notes", "progress", "outbox", "quarantine", "notices"],
    "readwrite",
    (transaction, setResult) => {
      const queued = transaction.objectStore("outbox").index("byOwnerId").count(ownerId);
      const rejected = transaction.objectStore("quarantine").index("byOwnerId").count(ownerId);
      let ready = 0;
      const decide = () => {
        ready += 1;
        if (ready < 2) return;
        const pending = queued.result + rejected.result;
        if (pending > 0) {
          setResult({ cleared: false, pending });
          return;
        }
        for (const store of ["bookmarks", "notes"] as const) {
          const objectStore = transaction.objectStore(store);
          const keys = objectStore.index("byOwnerId").getAllKeys(ownerId);
          keys.onsuccess = () => {
            for (const key of keys.result) objectStore.delete(key);
          };
        }
        const notices = transaction.objectStore("notices");
        const noticeKeys = notices.index("byOwnerId").getAllKeys(ownerId);
        noticeKeys.onsuccess = () => {
          for (const key of noticeKeys.result) notices.delete(key);
        };
        transaction.objectStore("progress").delete(ownerId);
        setResult({ cleared: true, pending: 0 });
      };
      queued.onsuccess = decide;
      rejected.onsuccess = decide;
    },
  );
}

export async function resetOfflineDatabaseForTests() {
  await closeOfflineDatabaseForTests();

  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(OFFLINE_DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Unable to reset offline data."));
    request.onblocked = () => reject(new Error("Offline database reset is blocked."));
  });
}
