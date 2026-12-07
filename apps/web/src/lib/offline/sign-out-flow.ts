/**
 * What happens to this device's copy of a user's personal data when they sign out (ADR-019, decision 3, sign-out).
 *
 * - Nothing waiting to sync: clear the owner's local data, then sign out.
 * - Changes waiting, online: the user chooses to sync first, keep them on the device, or discard them.
 * - Offline: signing out cannot complete, because ending the session is a request to the server (observed in a real
 *   browser: the page becomes the app's offline error page and the user stays signed in). The decision said an
 *   offline sign-out with changes waiting should proceed and keep them; that is not technically possible without a
 *   local-only sign-out that leaves the session valid on the server, which is a separate security decision. So the
 *   user is told sign-out needs a connection and that their changes are safe on the device, and nothing is cleared.
 *
 * Every side effect is injected so each branch is unit tested; the component only renders the steps.
 * Sign-out itself is never blocked by a failure to clear local data: ending the session is the security-critical
 * part, and leaving data behind is the pre-existing behavior (F1), so a clearing error falls through to sign-out.
 */
export interface SignOutDeps {
  isOnline: () => boolean;
  /** Read-only count of queued changes, used when offline so nothing is cleared. */
  countPending: (ownerId: string) => Promise<number>;
  /** Atomic: clears only when nothing is queued for this owner. */
  clearIfNoPending: (ownerId: string) => Promise<{ cleared: boolean; pending: number }>;
  /** Unconditional clear, used only after the user chose to discard. */
  clearAll: (ownerId: string) => Promise<void>;
  /** Runs one full sync for the owner; resolves true only when the run completed. */
  syncNow: (ownerId: string) => Promise<boolean>;
  /** Ends the session and leaves the page. */
  signOut: () => void;
}

export type SignOutStep =
  | { kind: "signed-out" }
  | { kind: "prompt-online"; pending: number; syncFailed?: boolean }
  | { kind: "offline"; pending: number }
  | { kind: "discard-failed"; pending: number };

function promptFor(deps: SignOutDeps, pending: number, syncFailed?: boolean): SignOutStep {
  return deps.isOnline()
    ? { kind: "prompt-online", pending, ...(syncFailed ? { syncFailed } : {}) }
    : { kind: "offline", pending };
}

/** Entry point when the user presses "Sign out". */
export async function beginSignOut(ownerId: string, deps: SignOutDeps): Promise<SignOutStep> {
  if (!deps.isOnline()) {
    // Nothing is cleared or attempted: the sign-out request could not reach the server anyway.
    const pending = await deps.countPending(ownerId).catch(() => 0);
    return { kind: "offline", pending };
  }

  let outcome: { cleared: boolean; pending: number };
  try {
    outcome = await deps.clearIfNoPending(ownerId);
  } catch {
    deps.signOut();
    return { kind: "signed-out" };
  }

  if (outcome.cleared) {
    deps.signOut();
    return { kind: "signed-out" };
  }
  return promptFor(deps, outcome.pending);
}

/** "Sync now, then sign out": signs out only once nothing is left queued. */
export async function syncThenSignOut(ownerId: string, deps: SignOutDeps): Promise<SignOutStep> {
  let completed = false;
  try {
    completed = await deps.syncNow(ownerId);
  } catch {
    completed = false;
  }

  try {
    const outcome = await deps.clearIfNoPending(ownerId);
    if (outcome.cleared) {
      deps.signOut();
      return { kind: "signed-out" };
    }
    return promptFor(deps, outcome.pending, !completed || outcome.pending > 0);
  } catch {
    deps.signOut();
    return { kind: "signed-out" };
  }
}

/** "Sign out and keep them on this device": the queue and records stay for the next sign-in. */
export function keepAndSignOut(deps: SignOutDeps): SignOutStep {
  deps.signOut();
  return { kind: "signed-out" };
}

/** "Sign out and discard them", after the user confirmed. A failed discard does not sign out. */
export async function discardAndSignOut(ownerId: string, pending: number, deps: SignOutDeps): Promise<SignOutStep> {
  try {
    await deps.clearAll(ownerId);
  } catch {
    return { kind: "discard-failed", pending };
  }
  deps.signOut();
  return { kind: "signed-out" };
}

export function describePending(count: number): string {
  return count === 1 ? "1 change" : `${count} changes`;
}
