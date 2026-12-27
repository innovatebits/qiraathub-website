import type { PersonalSyncOperation } from "@qiraathub/shared";
import {
  newId,
  noteKey,
  now,
  queueRecord,
  runTransaction,
  validateOperation,
  type OfflineNoteRecord,
  type OfflinePersonalSyncOperation,
  type SyncNotice,
} from "./database";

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
    {
      ...record,
      content: "",
      clientUpdatedAt: changedAt,
      syncOperationId: operationId,
      isDeleted: true,
    },
    record.key,
    operation,
  );
}

export function getOwnerNotes(ownerId: string): Promise<OfflineNoteRecord[]> {
  return runTransaction(["notes"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("notes").index("byOwnerId").getAll(ownerId);
    request.onsuccess = () => setResult(request.result as OfflineNoteRecord[]);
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

export function storeRemoteNote(record: OfflineNoteRecord) {
  return runTransaction(["notes"], "readwrite", (transaction, setResult) => {
    transaction.objectStore("notes").put(record);
    setResult(record);
  });
}
