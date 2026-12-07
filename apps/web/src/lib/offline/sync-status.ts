/**
 * Maps the outcome of a sync run to what the reader may show (issue #11).
 *
 * Only a completed run counts as "synced". "offline", "different-user" and "backoff" all mean edits may still be
 * queued, so they must show as pending; reporting "synced" for them would tell a reader their data is saved to the
 * account when it is not.
 */
export type SyncRunOutcome = {
  status: "synced" | "offline" | "different-user" | "backoff";
  /** Changes the server permanently rejected in this run (they are on the quarantine list). */
  quarantined?: number;
  /** Note conflicts settled in this run (both versions kept, or a delete not applied). */
  conflicts?: number;
};

/** How many things from this run the reader should be pointed to the account page about. */
export function attentionCount(outcome: SyncRunOutcome): number {
  return (outcome.quarantined ?? 0) + (outcome.conflicts ?? 0);
}

export function displayStatusForSyncRun(outcome: SyncRunOutcome): "synced" | "pending" {
  return outcome.status === "synced" ? "synced" : "pending";
}
