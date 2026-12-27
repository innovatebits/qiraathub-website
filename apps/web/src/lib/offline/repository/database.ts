/**
 * Offline personal-data repository, split by entity (Phase 3C). This module is the shared
 * IndexedDB infrastructure: database schema, transactions, record types and the outbox
 * queueing/lineage rules every entity module builds on. The synced entity inventory is
 * frozen by ADR-029 and pinned in ../sync-contract.ts.
 */
import {
  MAX_SUPERSEDED_OPERATIONS,
  PersonalSyncOperationSchema,
  type PersonalSyncOperation,
} from "@qiraathub/shared";

export const OFFLINE_DATABASE_NAME = "qiraathub-offline-v1";

export const DATABASE_VERSION = 4;

export type StoreName = "bookmarks" | "notes" | "progress" | "outbox" | "quarantine" | "notices";

export interface OfflineBookmarkRecord {
  key: string;
  ownerId: string;
  surahNumber: number;
  ayahNumber: number;
  clientUpdatedAt: string;
  syncOperationId: string;
  isDeleted: boolean;
}

export interface OfflineNoteRecord {
  key: string;
  ownerId: string;
  clientId: string;
  surahNumber: number;
  ayahNumber: number;
  content: string;
  clientUpdatedAt: string;
  syncOperationId: string;
  isDeleted: boolean;
}

export interface OfflineProgressRecord {
  key: string;
  ownerId: string;
  surahNumber: number;
  ayahNumber: number;
  clientUpdatedAt: string;
  syncOperationId: string;
}

export type OfflinePersonalSyncOperation = PersonalSyncOperation & { recordKey: string };

/**
 * A queued change the server permanently rejected (ADR-020 step 2b). It leaves the outbox so it cannot block the changes
 * behind it, but it is kept whole, never dropped: the user's data is still here and nothing deletes it except an
 * explicit discard or removing the owner's local data. `reason` holds only an error code, never a server message.
 */
export type QuarantineReason = { kind: "rejected"; code: string };

export type QuarantinedOperation = OfflinePersonalSyncOperation & {
  quarantinedAt: string;
  reason: QuarantineReason;
};

/**
 * Something the user should be told about a note after a sync (ADR-020 step 2c): the device kept two versions, or a
 * delete was not applied because another device had changed the note. Informational: it is not a pending change, never
 * blocks sign-out, and the user can dismiss it. It carries ids and positions only, never note text.
 */
export type SyncNoticeKind = "note-kept-both" | "delete-not-applied";

export interface SyncNotice {
  id: string;
  ownerId: string;
  kind: SyncNoticeKind;
  /** The note the other device changed (it keeps its id). */
  noteClientId: string;
  /** The new note that holds this device's text, for "note-kept-both". */
  copyClientId?: string;
  /** True when the other device had deleted the note, so this device's edit came back as a new note. */
  serverDeleted?: boolean;
  surahNumber: number;
  ayahNumber: number;
  createdAt: string;
}

export interface OfflinePersonalData {
  bookmarks: OfflineBookmarkRecord[];
  notes: OfflineNoteRecord[];
  progress: OfflineProgressRecord | null;
}

let databasePromise: Promise<IDBDatabase> | undefined;

export function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is not available in this browser."));
  }
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(OFFLINE_DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (database.objectStoreNames.contains("publicQuran")) {
        database.deleteObjectStore("publicQuran");
      }
      if (!database.objectStoreNames.contains("bookmarks")) {
        const bookmarks = database.createObjectStore("bookmarks", { keyPath: "key" });
        bookmarks.createIndex("byOwnerId", "ownerId");
      }
      if (!database.objectStoreNames.contains("notes")) {
        const notes = database.createObjectStore("notes", { keyPath: "key" });
        notes.createIndex("byOwnerId", "ownerId");
      }
      if (!database.objectStoreNames.contains("progress")) {
        database.createObjectStore("progress", { keyPath: "key" });
      }
      if (!database.objectStoreNames.contains("outbox")) {
        const outbox = database.createObjectStore("outbox", { keyPath: "operationId" });
        outbox.createIndex("byOwnerId", "ownerId");
        outbox.createIndex("byRecordKey", "recordKey");
      }
      if (!database.objectStoreNames.contains("notices")) {
        const notices = database.createObjectStore("notices", { keyPath: "id" });
        notices.createIndex("byOwnerId", "ownerId");
      }
      if (!database.objectStoreNames.contains("quarantine")) {
        const quarantine = database.createObjectStore("quarantine", { keyPath: "operationId" });
        quarantine.createIndex("byOwnerId", "ownerId");
        quarantine.createIndex("byRecordKey", "recordKey");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Unable to open offline data."));
    request.onblocked = () => reject(new Error("Offline data upgrade is blocked by another tab."));
  });

  return databasePromise;
}

export function runTransaction<T>(
  stores: StoreName[],
  mode: IDBTransactionMode,
  run: (transaction: IDBTransaction, setResult: (value: T) => void) => void,
): Promise<T> {
  return openDatabase().then(
    (database) =>
      new Promise<T>((resolve, reject) => {
        const transaction = database.transaction(stores, mode);
        let result: T;
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = () =>
          reject(transaction.error ?? new Error("Offline data operation failed."));
        transaction.onabort = () =>
          reject(transaction.error ?? new Error("Offline data operation was aborted."));
        try {
          run(transaction, (value) => {
            result = value;
          });
        } catch (error) {
          transaction.abort();
          reject(error);
        }
      }),
  );
}

export function now() {
  return new Date().toISOString();
}

export function newId() {
  return crypto.randomUUID();
}

export function bookmarkKey(ownerId: string, surahNumber: number, ayahNumber: number) {
  return `${ownerId}:${surahNumber}:${ayahNumber}`;
}

export function noteKey(ownerId: string, clientId: string) {
  return `${ownerId}:${clientId}`;
}

export function validateOperation(operation: PersonalSyncOperation) {
  return PersonalSyncOperationSchema.parse(operation);
}

export function queueRecord<T>(
  store: "bookmarks" | "notes" | "progress",
  record: T,
  recordKey: string,
  operation: PersonalSyncOperation,
): Promise<T> {
  return runTransaction([store, "outbox", "quarantine"], "readwrite", (transaction, setResult) => {
    const outbox = transaction.objectStore("outbox");
    const recordStore = transaction.objectStore(store);
    const queued = outbox.index("byRecordKey").getAll(recordKey);
    const existing = recordStore.get(recordKey);
    const rejected = transaction.objectStore("quarantine").index("byRecordKey").getAll(recordKey);
    let ready = 0;
    const proceed = () => {
      ready += 1;
      if (ready < 3) return;
      const previous = (queued.result as OfflinePersonalSyncOperation[]).filter(
        (queuedOperation) => queuedOperation.ownerId === operation.ownerId,
      );
      for (const old of previous) outbox.delete(old.operationId);
      outbox.put({
        ...withLineage(
          operation,
          previous,
          existing.result as { syncOperationId?: string } | undefined,
          (rejected.result as QuarantinedOperation[]).filter(
            (item) => item.ownerId === operation.ownerId,
          ),
        ),
        recordKey,
      } satisfies OfflinePersonalSyncOperation);
      recordStore.put(record);
      setResult(record);
    };
    queued.onsuccess = proceed;
    existing.onsuccess = proceed;
    rejected.onsuccess = proceed;
  });
}

/**
 * Adds the lineage of a bookmark or note edit (ADR-020, step 1): `baseOperationId`, the last server version the
 * device saw, and `supersedes`, the queued operations this one replaces.
 *
 * The base needs no stored field. A record with no queued operation is, by construction, in the acknowledged state
 * (every local save queues an operation in the same transaction; only server replies and snapshots store a record
 * without one), so its `syncOperationId` is the server version. With an operation already queued, the OLDEST base is
 * kept, because the first edit of a chain is the one made against a server version. Operations queued before this
 * existed have no base, so they stay without one (treated as a create, as today). Reading progress carries no lineage.
 *
 * One exception to "a record with no queued operation is acknowledged": a quarantined operation (step 2b) leaves its
 * unacknowledged id on the local record. While the record still carries that id, the base is the quarantined
 * operation's own base (the server never saw it), not the record's id.
 */
export function withLineage<T extends PersonalSyncOperation>(
  operation: T,
  previous: OfflinePersonalSyncOperation[],
  existing: { syncOperationId?: string } | undefined,
  rejected: QuarantinedOperation[] = [],
): T {
  if (operation.type === "progress-upsert") return operation;

  const chain = [...previous].sort(
    (left, right) => Date.parse(left.changedAt) - Date.parse(right.changedAt),
  );
  const oldest = chain[0];
  const unacknowledged = rejected
    .filter((item) => item.operationId === existing?.syncOperationId)
    .sort((left, right) => Date.parse(left.changedAt) - Date.parse(right.changedAt))[0];
  const baseWithoutQueue = unacknowledged
    ? "baseOperationId" in unacknowledged
      ? unacknowledged.baseOperationId
      : undefined
    : existing?.syncOperationId;
  const base =
    oldest === undefined
      ? baseWithoutQueue
      : "baseOperationId" in oldest
        ? oldest.baseOperationId
        : undefined;
  const superseded = chain.flatMap((old) => [
    ...(("supersedes" in old && old.supersedes) || []),
    old.operationId,
  ]);
  const supersedes = superseded.slice(-MAX_SUPERSEDED_OPERATIONS);

  return {
    ...operation,
    ...(base ? { baseOperationId: base } : {}),
    ...(supersedes.length > 0 ? { supersedes } : {}),
  };
}

/** Closes the cached connection so tests can delete the database. */
export async function closeOfflineDatabaseForTests() {
  if (databasePromise) {
    const database = await databasePromise;
    database.close();
    databasePromise = undefined;
  }
}
