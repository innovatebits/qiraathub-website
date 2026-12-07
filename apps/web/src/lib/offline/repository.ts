import {
  MAX_SUPERSEDED_OPERATIONS,
  PersonalSyncOperationSchema,
  type PersonalSyncOperation,
} from "@qiraathub/shared";

export const OFFLINE_DATABASE_NAME = "qiraathub-offline-v1";
const DATABASE_VERSION = 4;

type StoreName = "bookmarks" | "notes" | "progress" | "outbox" | "quarantine" | "notices";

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
export type QuarantinedOperation = OfflinePersonalSyncOperation & { quarantinedAt: string; reason: QuarantineReason };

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
          (rejected.result as QuarantinedOperation[]).filter((item) => item.ownerId === operation.ownerId),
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
function withLineage<T extends PersonalSyncOperation>(
  operation: T,
  previous: OfflinePersonalSyncOperation[],
  existing: { syncOperationId?: string } | undefined,
  rejected: QuarantinedOperation[] = [],
): T {
  if (operation.type === "progress-upsert") return operation;

  const chain = [...previous].sort((left, right) => Date.parse(left.changedAt) - Date.parse(right.changedAt));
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
    oldest === undefined ? baseWithoutQueue : "baseOperationId" in oldest ? oldest.baseOperationId : undefined;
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

/**
 * Moves one queued operation to the quarantine list in ONE transaction, so it is never in neither place. Returns false
 * when the operation is no longer queued (it was replaced by a newer edit meanwhile), in which case nothing is kept:
 * the newer edit carries the user's latest intent.
 */
export function quarantineOutboxOperation(operationId: string, reason: QuarantineReason): Promise<boolean> {
  return runTransaction<boolean>(["outbox", "quarantine"], "readwrite", (transaction, setResult) => {
    const outbox = transaction.objectStore("outbox");
    const queued = outbox.get(operationId);
    queued.onsuccess = () => {
      if (!queued.result) {
        setResult(false);
        return;
      }
      transaction
        .objectStore("quarantine")
        .put({ ...(queued.result as OfflinePersonalSyncOperation), quarantinedAt: now(), reason } satisfies QuarantinedOperation);
      outbox.delete(operationId);
      setResult(true);
    };
  });
}

/** Changes the server permanently rejected, oldest first, for the list the user will see (step 2c). */
export function getOwnerQuarantine(ownerId: string): Promise<QuarantinedOperation[]> {
  return runTransaction<QuarantinedOperation[]>(["quarantine"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("quarantine").index("byOwnerId").getAll(ownerId);
    request.onsuccess = () =>
      setResult(
        (request.result as QuarantinedOperation[]).sort((left, right) => left.quarantinedAt.localeCompare(right.quarantinedAt)),
      );
  });
}

export function getOwnerNotices(ownerId: string): Promise<SyncNotice[]> {
  return runTransaction<SyncNotice[]>(["notices"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("notices").index("byOwnerId").getAll(ownerId);
    request.onsuccess = () =>
      setResult((request.result as SyncNotice[]).sort((left, right) => left.createdAt.localeCompare(right.createdAt)));
  });
}

/** Removes one notice the user has read. Nothing else changes. */
export function dismissNotice(noticeId: string): Promise<void> {
  return runTransaction<void>(["notices"], "readwrite", (transaction, setResult) => {
    transaction.objectStore("notices").delete(noticeId);
    setResult(undefined);
  });
}

export type RetryQuarantinedOutcome = "requeued" | "newer-edit-exists" | "not-found";

/**
 * Puts a quarantined change back in the outbox so the next sync tries it again (the user's "try again"). In ONE
 * transaction, and only when no change for the same record is queued: a queued one is the user's newer edit, and
 * sending the older change over it would undo that edit. In that case the quarantined change stays where it is.
 */
export function retryQuarantinedOperation(operationId: string): Promise<RetryQuarantinedOutcome> {
  return runTransaction<RetryQuarantinedOutcome>(["outbox", "quarantine"], "readwrite", (transaction, setResult) => {
    const quarantine = transaction.objectStore("quarantine");
    const outbox = transaction.objectStore("outbox");
    const item = quarantine.get(operationId);
    item.onsuccess = () => {
      const found = item.result as QuarantinedOperation | undefined;
      if (!found) {
        setResult("not-found");
        return;
      }
      const queued = outbox.index("byRecordKey").getAll(found.recordKey);
      queued.onsuccess = () => {
        const newer = (queued.result as OfflinePersonalSyncOperation[]).some((operation) => operation.ownerId === found.ownerId);
        if (newer) {
          setResult("newer-edit-exists");
          return;
        }
        const operation = Object.fromEntries(
          Object.entries(found).filter(([key]) => key !== "quarantinedAt" && key !== "reason"),
        ) as OfflinePersonalSyncOperation;
        outbox.put(operation);
        quarantine.delete(operationId);
        setResult("requeued");
      };
    };
  });
}

/**
 * Deletes one quarantined change after the user chose to discard it. If the device's record still carries that change
 * (it was never accepted), the record is removed too, so the next complete pull brings back the server's version
 * instead of leaving a local copy the server will never have. Returns false when it was no longer there.
 */
export function discardQuarantinedOperation(operationId: string): Promise<boolean> {
  return runTransaction<boolean>(
    ["quarantine", "bookmarks", "notes", "progress"],
    "readwrite",
    (transaction, setResult) => {
      const quarantine = transaction.objectStore("quarantine");
      const item = quarantine.get(operationId);
      item.onsuccess = () => {
        const found = item.result as QuarantinedOperation | undefined;
        if (!found) {
          setResult(false);
          return;
        }
        quarantine.delete(operationId);
        const store = found.type.startsWith("bookmark") ? "bookmarks" : found.type.startsWith("note") ? "notes" : "progress";
        const records = transaction.objectStore(store);
        const record = records.get(found.recordKey);
        record.onsuccess = () => {
          const local = record.result as { syncOperationId?: string } | undefined;
          if (local?.syncOperationId === found.operationId) records.delete(found.recordKey);
        };
        setResult(true);
      };
    },
  );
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
  return runTransaction(["notes", "outbox", "notices"], "readwrite", (transaction, setResult) => {
    const outbox = transaction.objectStore("outbox");
    const notes = transaction.objectStore("notes");
    const notices = transaction.objectStore("notices");
    const queued = outbox.get(operation.operationId);
    queued.onsuccess = () => {
      if (!queued.result) {
        setResult({ outcome: "already-replaced" });
        return;
      }
      outbox.delete(operation.operationId);
      notes.put(serverRecord);
      if (operation.type === "note-delete") {
        notices.put({
          id: newId(),
          ownerId: operation.ownerId,
          kind: "delete-not-applied",
          noteClientId: operation.clientId,
          surahNumber: operation.surahNumber,
          ayahNumber: operation.ayahNumber,
          createdAt: now(),
        } satisfies SyncNotice);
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
      notices.put({
        id: newId(),
        ownerId: operation.ownerId,
        kind: "note-kept-both",
        noteClientId: operation.clientId,
        copyClientId,
        ...(serverRecord.isDeleted ? { serverDeleted: true } : {}),
        surahNumber: operation.surahNumber,
        ayahNumber: operation.ayahNumber,
        createdAt: changedAt,
      } satisfies SyncNotice);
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
          [...(queued.result as OfflinePersonalSyncOperation[]), ...(rejected.result as QuarantinedOperation[])].map(
            (operation) => operation.recordKey,
          ),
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
  return runTransaction<void>(["bookmarks", "notes", "progress", "outbox", "quarantine", "notices"], "readwrite", (transaction, setResult) => {
    for (const store of ["bookmarks", "notes", "outbox", "quarantine", "notices"] as const) {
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
export function clearOwnerOfflineDataIfNoPending(ownerId: string): Promise<{ cleared: boolean; pending: number }> {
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