/**
 * Retry backoff for personal-data synchronization (issue #11).
 *
 * Without it, every trigger (mount, auth change, the `online` event, a sync after each save) retried a failing
 * server immediately. After a failed run, further runs for the same owner are refused until a growing delay has
 * passed; edits stay queued in the outbox meanwhile, so nothing is lost.
 *
 * State is in memory and per tab: it resets on reload, which is intended (a reload is a fresh attempt). Tabs back off
 * independently; the per-owner lock (`sync-lock.ts`) still serializes their runs.
 *
 * The delays are engineering defaults, not a product policy: they only space out retries and never discard or
 * reorder queued data. Every failure is treated the same, including a permanently rejected operation, which costs
 * one request per capped delay while it blocks the queue (what to do with such operations is a conflict-policy
 * decision, not made here).
 */
export const BACKOFF_BASE_MS = 2_000;
export const BACKOFF_MAX_MS = 300_000;

type BackoffState = { failures: number; retryAt: number };

const states = new Map<string, BackoffState>();

/** Exponential delay for the nth consecutive failure, spread by +/-20% so tabs do not retry in lockstep. */
export function backoffDelayMs(failures: number, random: () => number = Math.random): number {
  const exponential = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** Math.max(0, failures - 1));
  return Math.min(BACKOFF_MAX_MS, Math.round(exponential * (0.8 + 0.4 * random())));
}

/** Milliseconds until the next attempt is allowed for this owner; 0 when an attempt may run now. */
export function getRetryDelayMs(ownerId: string, now: number = Date.now()): number {
  const state = states.get(ownerId);
  return state ? Math.max(0, state.retryAt - now) : 0;
}

export function recordSyncFailure(
  ownerId: string,
  now: number = Date.now(),
  random: () => number = Math.random,
): number {
  const failures = (states.get(ownerId)?.failures ?? 0) + 1;
  const delay = backoffDelayMs(failures, random);
  states.set(ownerId, { failures, retryAt: now + delay });
  return delay;
}

/** Clears the backoff, after a successful run or when the network has just returned. */
export function resetSyncBackoff(ownerId: string) {
  states.delete(ownerId);
}

export function resetAllSyncBackoffForTests() {
  states.clear();
}
