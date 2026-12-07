"use client";

import { useCallback, useEffect, useState } from "react";
import { attentionCopy, describeNotice, describeQuarantined } from "@/lib/offline/attention-copy";
import {
  discardQuarantinedOperation,
  dismissNotice,
  getOwnerNotices,
  getOwnerQuarantine,
  retryQuarantinedOperation,
  type QuarantinedOperation,
  type SyncNotice,
} from "@/lib/offline/repository";
import { synchronizeOfflineData } from "@/lib/offline/sync";
import { resetSyncBackoff } from "@/lib/offline/sync-backoff";
import { createClient } from "@/lib/supabase/client";

/**
 * Account page section for ADR-020 step 2c: the notes whose two versions were kept, and the changes the server would
 * not accept. Renders nothing when there is nothing to show, so it costs a user without any of this nothing.
 * All wording comes from attention-copy.ts and is placeholder text awaiting the owner’s review.
 */
export function SyncAttention({ ownerId }: Readonly<{ ownerId: string }>) {
  const [notices, setNotices] = useState<SyncNotice[]>([]);
  const [quarantined, setQuarantined] = useState<QuarantinedOperation[]>([]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [nextNotices, nextQuarantined] = await Promise.all([getOwnerNotices(ownerId), getOwnerQuarantine(ownerId)]);
      setNotices(nextNotices);
      setQuarantined(nextQuarantined);
    } catch {
      // Browser storage may be unavailable; there is then nothing on this device to show.
    }
  }, [ownerId]);

  useEffect(() => {
    let active = true;
    void Promise.all([getOwnerNotices(ownerId), getOwnerQuarantine(ownerId)])
      .then(([nextNotices, nextQuarantined]) => {
        if (!active) return;
        setNotices(nextNotices);
        setQuarantined(nextQuarantined);
      })
      .catch(() => undefined); // Browser storage may be unavailable; there is then nothing on this device to show.
    return () => {
      active = false;
    };
  }, [ownerId]);

  async function act(action: () => Promise<string | null>) {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await action());
    } catch {
      setMessage(attentionCopy.couldNotUpdate);
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  function retry(item: QuarantinedOperation) {
    void act(async () => {
      const outcome = await retryQuarantinedOperation(item.operationId);
      if (outcome === "newer-edit-exists") return attentionCopy.retryNewerEdit;
      if (outcome === "not-found") return attentionCopy.retryNotFound;
      // The user asked for this, so a delay earned by earlier failures does not apply. A failed run leaves the change
      // queued or quarantined again; either way it is still listed or still pending, never lost.
      resetSyncBackoff(ownerId);
      await synchronizeOfflineData(createClient(), ownerId).catch(() => undefined);
      return null;
    });
  }

  function discard(item: QuarantinedOperation) {
    setConfirming(null);
    void act(async () => {
      await discardQuarantinedOperation(item.operationId);
      return null;
    });
  }

  if (notices.length === 0 && quarantined.length === 0 && !message) return null;

  return (
    <section aria-labelledby="sync-attention" className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5" id="sync-attention-section">
      <h2 className="text-lg font-semibold text-[var(--ink)]" id="sync-attention">
        {attentionCopy.heading}
      </h2>
      <p className="mt-2 text-sm text-[var(--muted)]">{attentionCopy.intro}</p>
      {message ? (
        <p className="mt-3 text-sm text-rose-800" role="status">
          {message}
        </p>
      ) : null}

      {quarantined.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {quarantined.map((item) => (
            <li className="text-sm text-[var(--ink)]" key={item.operationId}>
              <p>{describeQuarantined(item)}</p>
              {confirming === item.operationId ? (
                <div className="mt-2 space-y-2" role="alert">
                  <p className="text-[var(--muted)]">{attentionCopy.discardConfirm}</p>
                  <div className="flex flex-wrap gap-2">
                    <button className="button-danger disabled:opacity-60" disabled={busy} onClick={() => discard(item)} type="button">
                      {attentionCopy.discardConfirmYes}
                    </button>
                    <button className="button-secondary" disabled={busy} onClick={() => setConfirming(null)} type="button">
                      {attentionCopy.discardConfirmNo}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button className="button-primary disabled:opacity-60" disabled={busy} onClick={() => retry(item)} type="button">
                    {busy ? attentionCopy.working : attentionCopy.retry}
                  </button>
                  <button className="button-secondary" disabled={busy} onClick={() => setConfirming(item.operationId)} type="button">
                    {attentionCopy.discard}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {notices.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {notices.map((notice) => (
            <li className="text-sm text-[var(--ink)]" key={notice.id}>
              <p>{describeNotice(notice)}</p>
              <button
                className="button-secondary mt-2 disabled:opacity-60"
                disabled={busy}
                onClick={() => void act(async () => {
                  await dismissNotice(notice.id);
                  return null;
                })}
                type="button"
              >
                {attentionCopy.dismiss}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
