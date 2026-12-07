import {
  MAX_SUPERSEDED_OPERATIONS,
  PersonalSyncOperationSchema,
  type PersonalSyncOperation,
} from "@qiraathub/shared";

export const OFFLINE_DATABASE_NAME = "qiraathub-offline-v1";
const DATABASE_VERSION = 2;

type StoreName = "bookmarks" | "notes" | "progress" | "outbox";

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

export interface OfflinePersonalData {
  bookmarks: OfflineBookmarkRecord[];
  notes: OfflineNoteRecord[];
  progress: OfflineProgressRecord | null;
}

let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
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
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Unable to open offline data."));
    request.onblocked = () => reject(new Error("Offline data upgrade is blocked by another tab."));
  });

  return databasePromise;
}

function runTransaction<T>(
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
        transaction.onerror = () => reject(transaction.error ?? new Error("Offline data operation failed."));
        transaction.onabort = () => reject(transaction.error ?? new Error("Offline data operation was aborted."));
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

function now() {
  return new Date().toISOString();
}

function newId() {
  return crypto.randomUUID();
}

function bookmarkKey(ownerId: string, surahNumber: number, ayahNumber: number) {
  return `${ownerId}:${surahNumber}:${ayahNumber}`;
}

function noteKey(ownerId: string, clientId: string) {
  return `${ownerId}:${clientId}`;
}

function validateOperation(operation: PersonalSyncOperation) {
  return PersonalSyncOperationSchema.parse(operation);
}

function queueRecord<T>(
  store: "bookmarks" | "notes" | "progress",
  record: T,
  recordKey: string,
  operation: PersonalSyncOperation,
): Promise<T> {
  return runTransaction([store, "outbox"], "readwrite", (transaction, setResult) => {
    const outbox = transaction.objectStore("outbox");
    const recordStore = transaction.objectStore(store);
    const queued = outbox.index("byRecordKey").getAll(recordKey);
    const existing = recordStore.get(recordKey);
    let queuedReady = false;
    let existingReady = false;
    const proceed = () => {
      if (!queuedReady || !existingReady) return;
      const previous = (queued.result as OfflinePersonalSyncOperation[]).filter(
        (queuedOperation) => queuedOperation.ownerId === operation.ownerId,
      );
      for (const old of previous) outbox.delete(old.operationId);
      outbox.put({
        ...withLineage(operation, previous, existing.result as { syncOperationId?: string } | undefined),
        recordKey,
      } satisfies OfflinePersonalSyncOperation);
      recordStore.put(record);
      setResult(record);
    };
    queued.onsuccess = () => {
      queuedReady = true;
      proceed();
    };
    existing.onsuccess = () => {
      existingReady = true;
      proceed();
    };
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
 */
function withLineage<T extends PersonalSyncOperation>(
  operation: T,
  previous: OfflinePersonalSyncOperation[],
  existing: { syncOperationId?: string } | undefined,
): T {
  if (operation.type === "progress-upsert") return operation;

  const chain = [...previous].sort((left, right) => Date.parse(left.changedAt) - Date.parse(right.changedAt));
  const oldest = chain[0];
  const base =
    oldest === undefined ? existing?.syncOperationId : "baseOperationId" in oldest ? oldest.baseOperationId : undefined;
  const superseded = chain.flatMap((old) => [...(("supersedes" in old && old.supersedes) || []), old.operationId]);
  const supersedes = superseded.slice(-MAX_SUPERSEDED_OPERATIONS);

  return {
    ...operation,
    ...(base ? { baseOperationId: base } : {}),
    ...(supersedes.length > 0 ? { supersedes } : {}),
  };
}

export function saveLocalBookmark(
  ownerId: string,
  surahNumber: number,
  ayahNumber: number,
  isDeleted = false,
) {
  const key = bookmarkKey(ownerId, surahNumber, ayahNumber);
  const operationId = newId();
  const changedAt = now();
  const operation = validateOperation({
    type: isDeleted ? "bookmark-delete" : "bookmark-upsert",
    operationId,
    ownerId,
    changedAt,
    surahNumber,
    ayahNumber,
  });
  const record: OfflineBookmarkRecord = {
    key,
    ownerId,
    surahNumber,
    ayahNumber,
    clientUpdatedAt: changedAt,
    syncOperationId: operationId,
    isDeleted,
  };
  return queueRecord("bookmarks", record, key, operation);
}

export function saveLocalNote(
  ownerId: string,
  surahNumber: number,
  ayahNumber: number,
  content: string,
  clientId = newId(),
) {
  const key = noteKey(ownerId, clientId);
  const operationId = newId();
  const changedAt = now();
  const operation = validateOperation({
    type: "note-upsert",
    operationId,
    ownerId,
    changedAt,
    clientId,
    surahNumber,
    ayahNumber,
    content,
  });
  if (operation.type !== "note-upsert") throw new Error("Invalid offline note operation.");
  const record: OfflineNoteRecord = {
    key,
    ownerId,
    clientId,
    surahNumber,
    ayahNumber,
    content: operation.content,
    clientUpdatedAt: changedAt,
    syncOperationId: operationId,
    isDeleted: false,
  };
  return queueRecord("notes", record, key, operation);
}

export function deleteLocalNote(record: OfflineNoteRecord) {
  const operationId = newId();
  const changedAt = now();
  const operation = validateOperation({
    type: "note-delete",
    operationId,
    ownerId: record.ownerId,
    changedAt,
    clientId: record.clientId,
    surahNumber: record.surahNumber,
    ayahNumber: record.ayahNumber,
  });
  return queueRecord(
    "notes",
    { ...record, content: "", clientUpdatedAt: changedAt, syncOperationId: operationId, isDeleted: true },
    record.key,
    operation,
  );
}

export function saveLocalProgress(ownerId: string, surahNumber: number, ayahNumber: number) {
  const key = ownerId;
  const operationId = newId();
  const changedAt = now();
  const operation = validateOperation({
    type: "progress-upsert",
    operationId,
    ownerId,
    changedAt,
    surahNumber,
    ayahNumber,
  });
  const record: OfflineProgressRecord = {
    key,
    ownerId,
    surahNumber,
    ayahNumber,
    clientUpdatedAt: changedAt,
    syncOperationId: operationId,
  };
  return queueRecord("progress", record, key, operation);
}

export function getOwnerBookmarks(ownerId: string): Promise<OfflineBookmarkRecord[]> {
  return runTransaction(["bookmarks"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("bookmarks").index("byOwnerId").getAll(ownerId);
    request.onsuccess = () => setResult(request.result as OfflineBookmarkRecord[]);
  });
}

export function getOwnerNotes(ownerId: string): Promise<OfflineNoteRecord[]> {
  return runTransaction(["notes"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("notes").index("byOwnerId").getAll(ownerId);
    request.onsuccess = () => setResult(request.result as OfflineNoteRecord[]);
  });
}

export function getOwnerProgress(ownerId: string): Promise<OfflineProgressRecord | undefined> {
  return runTransaction(["progress"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("progress").get(ownerId);
    request.onsuccess = () => setResult(request.result as OfflineProgressRecord | undefined);
  });
}

export function getOwnerOutbox(ownerId: string): Promise<OfflinePersonalSyncOperation[]> {
  return runTransaction(["outbox"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("outbox").index("byOwnerId").getAll(ownerId);
    request.onsuccess = () => setResult(request.result as OfflinePersonalSyncOperation[]);
  });
}

export function acknowledgeOutboxOperation(operationId: string) {
  return runTransaction(["outbox"], "readwrite", (transaction, setResult) => {
    transaction.objectStore("outbox").delete(operationId);
    setResult(undefined);
  });
}

export type NoteOperation = Extract<PersonalSyncOperation, { type: "note-upsert" | "note-delete" }>;

export type NoteConflictOutcome =
  | { outcome: "kept-both"; copyClientId: string }
  | { outcome: "kept-server-version" }
  | { outcome: "already-replaced" };

/**
 * Settles a note edit that the server did not apply because the note had been changed since the edit was based on it
 * (ADR-020 step 2, ADR-019 decision 4: keep both versions).
 *
 * In ONE transaction: the server version is stored under the original id, the conflicting operation leaves the outbox,
 * and for an edit the device's text is saved as a NEW note (new id, queued as a create) so nothing the user wrote is
 * lost. A delete that conflicts is not applied: the server version stays and there is nothing to copy.
 *
 * If the operation is no longer in the outbox, the user has edited the note again meanwhile (the newer operation took
 * its place and carries the same base), so nothing is touched here; the newer operation is settled when it syncs.
 */
export function resolveNoteConflict(
  operation: NoteOperation,
  serverRecord: OfflineNoteRecord,
  copyClientId = newId(),
): Promise<NoteConflictOutcome> {
  return runTransaction(["notes", "outbox"], "readwrite", (transaction, setResult) => {
    const outbox = transaction.objectStore("outbox");
    const notes = transaction.objectStore("notes");
    const queued = outbox.get(operation.operationId);
    queued.onsuccess = () => {
      if (!queued.result) {
        setResult({ outcome: "already-replaced" });
        return;
      }
      outbox.delete(operation.operationId);
      notes.put(serverRecord);
      if (operation.type === "note-delete") {
        setResult({ outcome: "kept-server-version" });
        return;
      }
      const changedAt = now();
      const copyOperation = validateOperation({
        type: "note-upsert",
        operationId: newId(),
        ownerId: operation.ownerId,
        changedAt,
        clientId: copyClientId,
        surahNumber: operation.surahNumber,
        ayahNumber: operation.ayahNumber,
        content: operation.content,
      });
      const copyKey = noteKey(operation.ownerId, copyClientId);
      outbox.put({ ...copyOperation, recordKey: copyKey } satisfies OfflinePersonalSyncOperation);
      notes.put({
        key: copyKey,
        ownerId: operation.ownerId,
        clientId: copyClientId,
        surahNumber: operation.surahNumber,
        ayahNumber: operation.ayahNumber,
        content: operation.content,
        clientUpdatedAt: changedAt,
        syncOperationId: copyOperation.operationId,
        isDeleted: false,
      } satisfies OfflineNoteRecord);
      setResult({ outcome: "kept-both", copyClientId });
    };
  });
}

export function storeRemoteBookmark(record: OfflineBookmarkRecord) {
  return runTransaction(["bookmarks"], "readwrite", (transaction, setResult) => {
    transaction.objectStore("bookmarks").put(record);
    setResult(record);
  });
}

export function storeRemoteNote(record: OfflineNoteRecord) {
  return runTransaction(["notes"], "readwrite", (transaction, setResult) => {
    transaction.objectStore("notes").put(record);
    setResult(record);
  });
}

export function storeRemoteProgress(record: OfflineProgressRecord) {
  return runTransaction(["progress"], "readwrite", (transaction, setResult) => {
    transaction.objectStore("progress").put(record);
    setResult(record);
  });
}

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
    ["bookmarks", "notes", "outbox"],
    "readwrite",
    (transaction, setResult) => {
      const removed = { bookmarks: 0, notes: 0 };
      const queued = transaction.objectStore("outbox").index("byOwnerId").getAll(ownerId);
      queued.onsuccess = () => {
        const pendingKeys = new Set(
          (queued.result as OfflinePersonalSyncOperation[]).map((operation) => operation.recordKey),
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
    },
  );
}

/** Removes every locally stored personal record (bookmarks, notes, progress, queued changes) for one owner. */
export function clearOwnerOfflineData(ownerId: string): Promise<void> {
  return runTransaction<void>(["bookmarks", "notes", "progress", "outbox"], "readwrite", (transaction, setResult) => {
    for (const store of ["bookmarks", "notes", "outbox"] as const) {
      const objectStore = transaction.objectStore(store);
      const request = objectStore.index("byOwnerId").getAllKeys(ownerId);
      request.onsuccess = () => {
        for (const key of request.result) objectStore.delete(key);
      };
    }
    transaction.objectStore("progress").delete(ownerId);
    setResult(undefined);
  });
}

/** Number of queued changes for this owner that have not been acknowledged by the server. */
export async function countOwnerPendingChanges(ownerId: string): Promise<number> {
  return runTransaction<number>(["outbox"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("outbox").index("byOwnerId").count(ownerId);
    request.onsuccess = () => setResult(request.result);
  });
}

/**
 * Clears the owner's local personal data only if nothing is waiting to sync, deciding and deleting in ONE
 * transaction so a change queued from another tab cannot slip in between the check and the delete. Returns whether
 * it cleared, and the queued-change count when it did not (ADR-019, sign-out).
 */
export function clearOwnerOfflineDataIfNoPending(ownerId: string): Promise<{ cleared: boolean; pending: number }> {
  return runTransaction<{ cleared: boolean; pending: number }>(
    ["bookmarks", "notes", "progress", "outbox"],
    "readwrite",
    (transaction, setResult) => {
      const count = transaction.objectStore("outbox").index("byOwnerId").count(ownerId);
      count.onsuccess = () => {
        if (count.result > 0) {
          setResult({ cleared: false, pending: count.result });
          return;
        }
        for (const store of ["bookmarks", "notes"] as const) {
          const objectStore = transaction.objectStore(store);
          const keys = objectStore.index("byOwnerId").getAllKeys(ownerId);
          keys.onsuccess = () => {
            for (const key of keys.result) objectStore.delete(key);
          };
        }
        transaction.objectStore("progress").delete(ownerId);
        setResult({ cleared: true, pending: 0 });
      };
    },
  );
}

export async function resetOfflineDatabaseForTests() {
  if (databasePromise) {
    const database = await databasePromise;
    database.close();
    databasePromise = undefined;
  }

  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(OFFLINE_DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Unable to reset offline data."));
    request.onblocked = () => reject(new Error("Offline database reset is blocked."));
  });
}