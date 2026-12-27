import {
  newId,
  now,
  queueRecord,
  runTransaction,
  validateOperation,
  type OfflineProgressRecord,
} from "./database";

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

export function getOwnerProgress(ownerId: string): Promise<OfflineProgressRecord | undefined> {
  return runTransaction(["progress"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("progress").get(ownerId);
    request.onsuccess = () => setResult(request.result as OfflineProgressRecord | undefined);
  });
}

export function storeRemoteProgress(record: OfflineProgressRecord) {
  return runTransaction(["progress"], "readwrite", (transaction, setResult) => {
    transaction.objectStore("progress").put(record);
    setResult(record);
  });
}
