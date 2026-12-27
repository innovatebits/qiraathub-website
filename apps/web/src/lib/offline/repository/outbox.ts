import {
  now,
  runTransaction,
  type OfflinePersonalSyncOperation,
  type QuarantineReason,
  type QuarantinedOperation,
  type SyncNotice,
} from "./database";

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
export function quarantineOutboxOperation(
  operationId: string,
  reason: QuarantineReason,
): Promise<boolean> {
  return runTransaction<boolean>(
    ["outbox", "quarantine"],
    "readwrite",
    (transaction, setResult) => {
      const outbox = transaction.objectStore("outbox");
      const queued = outbox.get(operationId);
      queued.onsuccess = () => {
        if (!queued.result) {
          setResult(false);
          return;
        }
        transaction.objectStore("quarantine").put({
          ...(queued.result as OfflinePersonalSyncOperation),
          quarantinedAt: now(),
          reason,
        } satisfies QuarantinedOperation);
        outbox.delete(operationId);
        setResult(true);
      };
    },
  );
}

/** Changes the server permanently rejected, oldest first, for the list the user will see (step 2c). */

export function getOwnerQuarantine(ownerId: string): Promise<QuarantinedOperation[]> {
  return runTransaction<QuarantinedOperation[]>(
    ["quarantine"],
    "readonly",
    (transaction, setResult) => {
      const request = transaction.objectStore("quarantine").index("byOwnerId").getAll(ownerId);
      request.onsuccess = () =>
        setResult(
          (request.result as QuarantinedOperation[]).sort((left, right) =>
            left.quarantinedAt.localeCompare(right.quarantinedAt),
          ),
        );
    },
  );
}

export function getOwnerNotices(ownerId: string): Promise<SyncNotice[]> {
  return runTransaction<SyncNotice[]>(["notices"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("notices").index("byOwnerId").getAll(ownerId);
    request.onsuccess = () =>
      setResult(
        (request.result as SyncNotice[]).sort((left, right) =>
          left.createdAt.localeCompare(right.createdAt),
        ),
      );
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
  return runTransaction<RetryQuarantinedOutcome>(
    ["outbox", "quarantine"],
    "readwrite",
    (transaction, setResult) => {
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
          const newer = (queued.result as OfflinePersonalSyncOperation[]).some(
            (operation) => operation.ownerId === found.ownerId,
          );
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
    },
  );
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
        const store = found.type.startsWith("bookmark")
          ? "bookmarks"
          : found.type.startsWith("note")
            ? "notes"
            : "progress";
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
