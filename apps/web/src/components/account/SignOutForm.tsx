"use client";

import { useRef, useState, type FormEvent } from "react";
import { signOutAction } from "@/app/actions/auth";
import {
  clearOwnerOfflineData,
  clearOwnerOfflineDataIfNoPending,
  countOwnerPendingChanges,
} from "@/lib/offline/repository";
import {
  beginSignOut,
  describePending,
  discardAndSignOut,
  keepAndSignOut,
  syncThenSignOut,
  type SignOutDeps,
  type SignOutStep,
} from "@/lib/offline/sign-out-flow";
import { synchronizeOfflineData } from "@/lib/offline/sync";
import { resetSyncBackoff } from "@/lib/offline/sync-backoff";
import { createClient } from "@/lib/supabase/client";

/**
 * Sign-out for the account page. Before the session ends it deals with this device's copy of the user's personal
 * data as decided in ADR-019: clear it when nothing is waiting to sync, otherwise let the user choose.
 *
 * The form keeps the server action, so without JavaScript it still signs out (and leaves local data, as before).
 * With JavaScript the first submit is intercepted; the real submit is requested once the local step is done.
 * The wording below is proposed for the owner's review.
 */
export function SignOutForm({
  ownerId,
  label = "Sign out",
  buttonClassName = "button-secondary disabled:opacity-60",
}: Readonly<{ ownerId: string; label?: string; buttonClassName?: string }>) {
  const formRef = useRef<HTMLFormElement>(null);
  const proceedRef = useRef(false);
  const [step, setStep] = useState<SignOutStep | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [busy, setBusy] = useState(false);

  const deps: SignOutDeps = {
    isOnline: () => navigator.onLine,
    countPending: countOwnerPendingChanges,
    clearIfNoPending: clearOwnerOfflineDataIfNoPending,
    clearAll: clearOwnerOfflineData,
    syncNow: async (activeOwnerId) => {
      // The user asked for this explicitly, so a delay earned by earlier failures does not apply.
      resetSyncBackoff(activeOwnerId);
      const outcome = await synchronizeOfflineData(createClient(), activeOwnerId);
      return outcome.status === "synced";
    },
    signOut: () => {
      proceedRef.current = true;
      formRef.current?.requestSubmit();
    },
  };

  async function run(action: () => Promise<SignOutStep> | SignOutStep) {
    setBusy(true);
    try {
      const next = await action();
      if (next.kind !== "signed-out") setStep(next);
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (proceedRef.current) return; // the real submit: let the server action run
    event.preventDefault();
    if (!busy) void run(() => beginSignOut(ownerId, deps));
  }

  function cancel() {
    setStep(null);
    setConfirmingDiscard(false);
  }

  const pending = step && step.kind !== "signed-out" ? step.pending : 0;
  const changes = describePending(pending);

  return (
    <form action={signOutAction} onSubmit={handleSubmit} ref={formRef}>
      {step === null || step.kind === "signed-out" ? (
        <button className={buttonClassName} disabled={busy} type="submit">
          {label}
        </button>
      ) : (
        <div className="max-w-md space-y-3 text-sm text-[var(--ink)]" role="alert">
          {step.kind === "offline" ? (
            <>
              <p className="font-medium">You’re offline, so you can’t sign out right now.</p>
              <p className="text-[var(--muted)]">
                Signing out needs a connection.{" "}
                {pending > 0
                  ? `Your ${changes} ${pending === 1 ? "is" : "are"} safe on this device and will sync when you’re back online.`
                  : "Nothing on this device has been changed."}{" "}
                Try again when you’re connected.
              </p>
              <button className="button-secondary" onClick={cancel} type="button">
                OK
              </button>
            </>
          ) : confirmingDiscard ? (
            <>
              <p className="font-medium">Discard {changes}?</p>
              <p className="text-[var(--muted)]">
                {pending === 1 ? "It will" : "They will"} be deleted from this device and cannot be recovered.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="button-danger disabled:opacity-60"
                  disabled={busy}
                  onClick={() => void run(() => discardAndSignOut(ownerId, pending, deps))}
                  type="button"
                >
                  Yes, discard and sign out
                </button>
                <button className="button-secondary" disabled={busy} onClick={() => setConfirmingDiscard(false)} type="button">
                  Back
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="font-medium">{changes} {pending === 1 ? "hasn’t" : "haven’t"} been saved to your account.</p>
              {step.kind === "prompt-online" && step.syncFailed ? (
                <p className="text-rose-800">We couldn’t save everything right now. Nothing was lost.</p>
              ) : null}
              {step.kind === "discard-failed" ? (
                <p className="text-rose-800">We couldn’t discard {pending === 1 ? "it" : "them"}. You are still signed in.</p>
              ) : null}
              <p className="text-[var(--muted)]">{pending === 1 ? "It is" : "They are"} still on this device. Choose what to do before you sign out.</p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="button-primary disabled:opacity-60"
                  disabled={busy}
                  onClick={() => void run(() => syncThenSignOut(ownerId, deps))}
                  type="button"
                >
                  {busy ? "Syncing…" : "Sync now, then sign out"}
                </button>
                <button className="button-secondary" disabled={busy} onClick={() => void run(() => keepAndSignOut(deps))} type="button">
                  Sign out and keep {pending === 1 ? "it" : "them"} on this device
                </button>
                <button className="button-secondary" disabled={busy} onClick={() => setConfirmingDiscard(true)} type="button">
                  Sign out and discard {pending === 1 ? "it" : "them"}
                </button>
                <button className="button-secondary" disabled={busy} onClick={cancel} type="button">
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </form>
  );
}
