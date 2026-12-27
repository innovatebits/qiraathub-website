import {
  bookmarkKey,
  newId,
  now,
  queueRecord,
  runTransaction,
  validateOperation,
  type OfflineBookmarkRecord,
} from "./database";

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

export function getOwnerBookmarks(ownerId: string): Promise<OfflineBookmarkRecord[]> {
  return runTransaction(["bookmarks"], "readonly", (transaction, setResult) => {
    const request = transaction.objectStore("bookmarks").index("byOwnerId").getAll(ownerId);
    request.onsuccess = () => setResult(request.result as OfflineBookmarkRecord[]);
  });
}

export function storeRemoteBookmark(record: OfflineBookmarkRecord) {
  return runTransaction(["bookmarks"], "readwrite", (transaction, setResult) => {
    transaction.objectStore("bookmarks").put(record);
    setResult(record);
  });
}
