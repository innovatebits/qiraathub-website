import type { Database } from "@qiraathub/database";
import {
  PersonalSyncOperationSchema,
  type PersonalSyncOperation,
} from "@qiraathub/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRetryDelayMs, recordSyncFailure, resetSyncBackoff } from "./sync-backoff";
import { classifyPermanentRejection } from "./sync-errors";
import { runExclusivelyForOwner } from "./sync-lock";
import {
  acknowledgeOutboxOperation,
  getOwnerBookmarks,
  getOwnerNotes,
  getOwnerOutbox,
  getOwnerProgress,
  quarantineOutboxOperation,
  reconcileOwnerRecordsAbsentFromRemote,
  resolveNoteConflict,
  storeRemoteBookmark,
  storeRemoteNote,
  storeRemoteProgress,
  type NoteOperation,
  type OfflineBookmarkRecord,
  type OfflineNoteRecord,
  type OfflineProgressRecord,
} from "./repository";

type Client = SupabaseClient<Database>;
type VersionedRecord = { clientUpdatedAt: string; syncOperationId: string };

export type RemoteSyncRecord =
  | { kind: "bookmark"; record: OfflineBookmarkRecord }
  | { kind: "note"; record: OfflineNoteRecord }
  | { kind: "progress"; record: OfflineProgressRecord };

export type RemoteSyncSnapshot = {
  bookmarks: OfflineBookmarkRecord[];
  notes: OfflineNoteRecord[];
  progress: OfflineProgressRecord | null;
};

export interface OfflineSyncAdapter {
  getAuthenticatedUserId: () => Promise<string | null>;
  apply: (operation: PersonalSyncOperation) => Promise<RemoteSyncRecord>;
  pull: (ownerId: string) => Promise<RemoteSyncSnapshot>;
}

export function compareRecordVersions(left: VersionedRecord, right: VersionedRecord) {
  const timestampDifference = Date.parse(left.clientUpdatedAt) - Date.parse(right.clientUpdatedAt);
  if (timestampDifference !== 0) return timestampDifference;
  return left.syncOperationId.localeCompare(right.syncOperationId);
}

function toOfflineBookmark(ownerId: string, row: Database["public"]["Tables"]["bookmarks"]["Row"]): OfflineBookmarkRecord {
  return {
    key: `${ownerId}:${row.surah_number}:${row.ayah_number}`,
    ownerId,
    surahNumber: row.surah_number,
    ayahNumber: row.ayah_number,
    clientUpdatedAt: row.client_updated_at,
    syncOperationId: row.sync_operation_id,
    isDeleted: row.is_deleted,
  };
}

function toOfflineNote(ownerId: string, row: Database["public"]["Tables"]["user_notes"]["Row"]): OfflineNoteRecord {
  return {
    key: `${ownerId}:${row.client_id}`,
    ownerId,
    clientId: row.client_id,
    surahNumber: row.surah_number,
    ayahNumber: row.ayah_number,
    content: row.content,
    clientUpdatedAt: row.client_updated_at,
    syncOperationId: row.sync_operation_id,
    isDeleted: row.is_deleted,
  };
}

function toOfflineProgress(
  ownerId: string,
  row: Database["public"]["Tables"]["reading_progress"]["Row"],
): OfflineProgressRecord {
  return {
    key: ownerId,
    ownerId,
    surahNumber: row.surah_number,
    ayahNumber: row.ayah_number,
    clientUpdatedAt: row.client_updated_at,
    syncOperationId: row.sync_operation_id,
  };
}

/**
 * TEMPORARY compatibility shim (ADR-020, step 1). The lineage parameters exist only once migration
 * 20261209000000_sync_rpcs_accept_base_version.sql has been applied. A database without it answers a call that names
 * them with PostgREST error PGRST202 ("function not found"); the call is then repeated without them, and the
 * lineage is not sent again for this page session. Remove once the hosted project has the migration.
 */
let lineageParametersUnsupported = false;

export function resetLineageSupportForTests() {
  lineageParametersUnsupported = false;
}

function isFunctionNotFound(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: unknown }).code === "PGRST202";
}

async function callWithOptionalLineage<Result>(
  call: (lineage: { p_base_operation_id?: string; p_supersedes?: string[] }) => PromiseLike<{ data: Result | null; error: unknown }>,
  operation: PersonalSyncOperation,
) {
  const lineage: { p_base_operation_id?: string; p_supersedes?: string[] } = {};
  if ("baseOperationId" in operation && operation.baseOperationId) lineage.p_base_operation_id = operation.baseOperationId;
  if ("supersedes" in operation && operation.supersedes?.length) lineage.p_supersedes = operation.supersedes;

  const hasLineage = Object.keys(lineage).length > 0;
  if (!hasLineage || lineageParametersUnsupported) return call({});
  const first = await call(lineage);
  if (!isFunctionNotFound(first.error)) return first;
  lineageParametersUnsupported = true;
  return call({});
}

async function applyOperation(client: Client, operation: PersonalSyncOperation, ownerId: string) {
  if (operation.ownerId !== ownerId) throw new Error("Offline sync owner does not match the active account.");

  if (operation.type === "bookmark-upsert" || operation.type === "bookmark-delete") {
    const { data, error } = await callWithOptionalLineage(
      (lineage) =>
        client.rpc("sync_bookmark", {
          p_owner_id: ownerId,
          p_surah_number: operation.surahNumber,
          p_ayah_number: operation.ayahNumber,
          p_client_updated_at: operation.changedAt,
          p_sync_operation_id: operation.operationId,
          p_is_deleted: operation.type === "bookmark-delete",
          ...lineage,
        }),
      operation,
    );
    if (error) throw error;
    if (!data) throw new Error("Bookmark sync returned no record.");
    return { kind: "bookmark" as const, record: toOfflineBookmark(ownerId, data) };
  }

  if (operation.type === "note-upsert" || operation.type === "note-delete") {
    const { data, error } = await callWithOptionalLineage(
      (lineage) =>
        client.rpc("sync_note", {
          p_owner_id: ownerId,
          p_client_id: operation.clientId,
          p_surah_number: operation.surahNumber,
          p_ayah_number: operation.ayahNumber,
          p_content: operation.type === "note-upsert" ? operation.content : "Deleted note",
          p_client_updated_at: operation.changedAt,
          p_sync_operation_id: operation.operationId,
          p_is_deleted: operation.type === "note-delete",
          ...lineage,
        }),
      operation,
    );
    if (error) throw error;
    if (!data) throw new Error("Note sync returned no record.");
    return { kind: "note" as const, record: toOfflineNote(ownerId, data) };
  }

  const { data, error } = await client.rpc("sync_reading_progress", {
    p_owner_id: ownerId,
    p_surah_number: operation.surahNumber,
    p_ayah_number: operation.ayahNumber,
    p_client_updated_at: operation.changedAt,
    p_sync_operation_id: operation.operationId,
  });
  if (error) throw error;
  if (!data) throw new Error("Reading progress sync returned no record.");
  return { kind: "progress" as const, record: toOfflineProgress(ownerId, data) };
}

/** Rows requested per page. Kept below the API's default 1,000-row response cap. */
export const PULL_PAGE_SIZE = 500;
/** Ceiling on pages per table (100,000 rows at the page size above); a runaway loop fails instead of hanging. */
export const MAX_PULL_PAGES = 200;

type PageResult<Row> = { data: Row[] | null; error: unknown };

/**
 * Reads every row of an owner-scoped table with keyset paging on the primary key. Stable under concurrent inserts and
 * deletes (unlike offset paging), and it stops only on an empty page, so a server-side row cap below the page size can
 * never be mistaken for the end of the data. A partial result is never returned: any error, or hitting the page
 * ceiling, throws and the sync fails visibly instead of treating a truncated snapshot as complete.
 */
export async function pullAllPages<Row extends { id: string }>(
  fetchPage: (afterId: string | null) => PromiseLike<PageResult<Row>>,
): Promise<Row[]> {
  const rows: Row[] = [];
  let afterId: string | null = null;
  for (let page = 0; page < MAX_PULL_PAGES; page += 1) {
    const { data, error } = await fetchPage(afterId);
    if (error) throw error;
    const lastRow = data?.at(-1);
    if (!data || !lastRow) return rows;
    rows.push(...data);
    afterId = lastRow.id;
  }
  throw new Error("Remote personal data exceeded the synchronization page limit.");
}

export async function pullRemoteChanges(client: Client, ownerId: string): Promise<RemoteSyncSnapshot> {
  const [bookmarkRows, noteRows, progressResult] = await Promise.all([
    pullAllPages((afterId) => {
      const query = client.from("bookmarks").select("*").eq("user_id", ownerId).order("id").limit(PULL_PAGE_SIZE);
      return afterId ? query.gt("id", afterId) : query;
    }),
    pullAllPages((afterId) => {
      const query = client.from("user_notes").select("*").eq("user_id", ownerId).order("id").limit(PULL_PAGE_SIZE);
      return afterId ? query.gt("id", afterId) : query;
    }),
    client.from("reading_progress").select("*").eq("user_id", ownerId).maybeSingle(),
  ]);
  if (progressResult.error) throw progressResult.error;

  return {
    bookmarks: bookmarkRows.map((row) => toOfflineBookmark(ownerId, row)),
    notes: noteRows.map((row) => toOfflineNote(ownerId, row)),
    progress: progressResult.data ? toOfflineProgress(ownerId, progressResult.data) : null,
  };
}

async function mergeRemoteSnapshot(ownerId: string, remote: RemoteSyncSnapshot) {
  const [localBookmarks, localNotes, localProgress] = await Promise.all([
    getOwnerBookmarks(ownerId),
    getOwnerNotes(ownerId),
    getOwnerProgress(ownerId),
  ]);
  const localBookmarkMap = new Map(
    localBookmarks.map((record) => [`${record.surahNumber}:${record.ayahNumber}`, record]),
  );
  const localNoteMap = new Map(localNotes.map((record) => [record.clientId, record]));

  for (const remoteBookmark of remote.bookmarks) {
    const local = localBookmarkMap.get(`${remoteBookmark.surahNumber}:${remoteBookmark.ayahNumber}`);
    if (!local || compareRecordVersions(remoteBookmark, local) > 0) {
      await storeRemoteBookmark(remoteBookmark);
    }
  }
  for (const remoteNote of remote.notes) {
    const local = localNoteMap.get(remoteNote.clientId);
    if (!local || compareRecordVersions(remoteNote, local) > 0) await storeRemoteNote(remoteNote);
  }
  if (remote.progress) {
    if (!localProgress || compareRecordVersions(remote.progress, localProgress) > 0) {
      await storeRemoteProgress(remote.progress);
    }
  }
}

/**
 * Removes local bookmarks and notes the server no longer holds (for example a tombstone purged while this device was
 * offline), unless they have a queued change. The snapshot is complete (paging throws rather than truncating), but a
 * session that ended mid-sync reads as zero rows with no error, so the signed-in user is verified AGAIN after the pull:
 * if it no longer matches, nothing is removed.
 */
async function reconcileAbsentRecords(ownerId: string, remote: RemoteSyncSnapshot, adapter: OfflineSyncAdapter) {
  if ((await adapter.getAuthenticatedUserId()) !== ownerId) return;
  await reconcileOwnerRecordsAbsentFromRemote(
    ownerId,
    new Set(remote.bookmarks.map((record) => record.key)),
    new Set(remote.notes.map((record) => record.key)),
  );
}

export async function synchronizeWithAdapter(
  ownerId: string,
  adapter: OfflineSyncAdapter,
  isOnline = typeof navigator === "undefined" || navigator.onLine,
  options: { backoff?: boolean } = {},
) {
  if (!isOnline) {
    return { status: "offline" as const, synced: 0 };
  }

  return runExclusivelyForOwner(ownerId, async () => {
    // Checked inside the lock so a run that queued behind a failing one does not retry straight away.
    if (options.backoff) {
      const retryAfterMs = getRetryDelayMs(ownerId);
      if (retryAfterMs > 0) return { status: "backoff" as const, synced: 0, retryAfterMs };
    }
    try {
      const result = await runSynchronization(ownerId, adapter);
      if (options.backoff && result.status === "synced") resetSyncBackoff(ownerId);
      return result;
    } catch (error) {
      if (options.backoff) recordSyncFailure(ownerId);
      throw error;
    }
  });
}

/**
 * True when the server answered a note edit with a version that is not the edit itself and not a version this device
 * already knew (the base, or an operation the edit replaced): another device changed the note since. An edit without a
 * base (a create, or one queued by an older build) never conflicts and keeps today's newest-wins behavior.
 */
export function isNoteConflict(operation: PersonalSyncOperation, returned: { syncOperationId: string }) {
  if (operation.type !== "note-upsert" && operation.type !== "note-delete") return false;
  if (!operation.baseOperationId) return false;
  const known = [operation.operationId, operation.baseOperationId, ...(operation.supersedes ?? [])];
  return !known.includes(returned.syncOperationId);
}

/** Operations replayed per batch. The outbox is re-read between batches, so edits saved mid-run join the same run. */
export const OUTBOX_BATCH_SIZE = 50;

function sortedOutbox(operations: Awaited<ReturnType<typeof getOwnerOutbox>>) {
  return operations.sort((left, right) => {
    const timeDifference = Date.parse(left.changedAt) - Date.parse(right.changedAt);
    return timeDifference || left.operationId.localeCompare(right.operationId);
  });
}

async function runSynchronization(ownerId: string, adapter: OfflineSyncAdapter) {
  if ((await adapter.getAuthenticatedUserId()) !== ownerId) {
    return { status: "different-user" as const, synced: 0 };
  }

  let synced = 0;
  let quarantined = 0;
  let conflicts = 0;

  // Oldest first, in batches. A batch that acknowledges nothing ends the loop, so a queue that cannot drain
  // (for example operations skipped as foreign to this owner) can never spin forever.
  for (;;) {
    const batch = sortedOutbox(await getOwnerOutbox(ownerId)).slice(0, OUTBOX_BATCH_SIZE);
    if (batch.length === 0) break;
    let acknowledged = 0;

    for (const queued of batch) {
      const untrustedOperation = Object.fromEntries(
        Object.entries(queued).filter(([key]) => key !== "recordKey"),
      );
      const operation = PersonalSyncOperationSchema.parse(untrustedOperation);
      if (operation.ownerId !== ownerId) continue;

      let remoteRecord: RemoteSyncRecord;
      try {
        remoteRecord = await adapter.apply(operation);
      } catch (error) {
        const rejection = classifyPermanentRejection(error);
        if (!rejection) throw error;
        // The server refused this change for good (ADR-020 step 2b): keep it on the quarantine list, never drop it.
        if (await quarantineOutboxOperation(operation.operationId, { kind: "rejected", code: rejection.code })) {
          quarantined += 1;
        }
        acknowledged += 1;
        continue;
      }
      if (remoteRecord.kind === "note" && isNoteConflict(operation, remoteRecord.record)) {
        // The server kept another device's version (ADR-020 step 2): keep both instead of storing it over the edit.
        const settled = await resolveNoteConflict(operation as NoteOperation, remoteRecord.record);
        if (settled.outcome !== "already-replaced") conflicts += 1;
        synced += 1;
        acknowledged += 1;
        continue;
      }
      if (remoteRecord.kind === "bookmark") await storeRemoteBookmark(remoteRecord.record);
      if (remoteRecord.kind === "note") await storeRemoteNote(remoteRecord.record);
      if (remoteRecord.kind === "progress") await storeRemoteProgress(remoteRecord.record);
      await acknowledgeOutboxOperation(operation.operationId);
      synced += 1;
      acknowledged += 1;
    }

    if (acknowledged === 0) break;
  }

  const snapshot = await adapter.pull(ownerId);
  await mergeRemoteSnapshot(ownerId, snapshot);
  await reconcileAbsentRecords(ownerId, snapshot, adapter);
  return {
    status: "synced" as const,
    synced,
    ...(quarantined > 0 ? { quarantined } : {}),
    ...(conflicts > 0 ? { conflicts } : {}),
  };
}

export function synchronizeOfflineData(client: Client, ownerId: string) {
  const adapter: OfflineSyncAdapter = {
    getAuthenticatedUserId: async () => {
      const { data, error } = await client.auth.getUser();
      if (error) throw error;
      return data.user?.id ?? null;
    },
    apply: (operation) => applyOperation(client, operation, ownerId),
    pull: (activeOwnerId) => pullRemoteChanges(client, activeOwnerId),
  };
  return synchronizeWithAdapter(ownerId, adapter, undefined, { backoff: true });
}