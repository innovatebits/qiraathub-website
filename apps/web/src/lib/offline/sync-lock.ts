/**
 * Serializes synchronization runs per owner (issue #11).
 *
 * Without this, two tabs of the same browser profile (or two triggers in one tab: mount, auth change, the `online`
 * event, and a sync after each save) replay the same outbox at once. Replay is idempotent, so data is not lost, but
 * the runs duplicate requests and race on acknowledging operations and merging the pull.
 *
 * A run that finds the lock held WAITS for its turn rather than being skipped: the waiting run starts after the
 * earlier one has finished, so it sees edits saved while that one was reading the outbox, and normally finds nothing
 * left to send. Locks are per owner, so one account never blocks another.
 *
 * Cross-tab exclusion uses the Web Locks API. Where it is unavailable the fallback is an in-memory queue, which
 * serializes runs within one tab only; that limit is intentional and documented in docs/OFFLINE_AND_SYNC.md.
 */
const memoryQueues = new Map<string, Promise<unknown>>();

function lockName(ownerId: string) {
  // Web Locks names are scoped to the origin, so no product name is needed to keep them unique.
  return `personal-sync:${ownerId}`;
}

function webLocks(): LockManager | null {
  return typeof navigator !== "undefined" && navigator.locks ? navigator.locks : null;
}

export async function runExclusivelyForOwner<Result>(ownerId: string, task: () => Promise<Result>): Promise<Result> {
  const locks = webLocks();
  if (locks) return locks.request(lockName(ownerId), task);

  const previous = memoryQueues.get(ownerId) ?? Promise.resolve();
  // A failed earlier run must not block the next one, so continue after either outcome.
  const run = previous.then(task, task);
  const tail = run.catch(() => undefined);
  memoryQueues.set(ownerId, tail);
  void tail.then(() => {
    if (memoryQueues.get(ownerId) === tail) memoryQueues.delete(ownerId);
  });
  return run;
}
