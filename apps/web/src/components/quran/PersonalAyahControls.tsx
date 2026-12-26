"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  deleteLocalNote,
  getOwnerOfflineData,
  saveLocalBookmark,
  saveLocalNote,
  saveLocalProgress,
  type OfflineBookmarkRecord,
  type OfflineNoteRecord,
} from "@/lib/offline/repository";
import { attentionCopy } from "@/lib/offline/attention-copy";
import { synchronizeOfflineData } from "@/lib/offline/sync";
import { getRetryDelayMs, resetSyncBackoff } from "@/lib/offline/sync-backoff";
import { attentionCount, displayStatusForSyncRun } from "@/lib/offline/sync-status";
import { featureFlags } from "@/lib/features/features";
import {
  clearPersonalAyahState,
  PERSONAL_AYAH_COMMAND_EVENT,
  setPersonalAyahState,
  type PersonalAyahCommand,
} from "@/lib/personal/personal-ayah-store";

type OfflineStatus = "loading" | "local-only" | "pending" | "syncing" | "synced" | "error";

type PersonalAyahControlsProps = {
  surahNumber: number;
  ayahNumber: number;
  /**
   * Per-verse buttons own bookmark and note toggling (see `personal-ayah-store`), so hide the
   * bookmark and notes buttons here. Reading position, the notes panel, status and the sign-in
   * prompt stay.
   */
  compact?: boolean;
};

export function PersonalAyahControls({
  surahNumber,
  ayahNumber,
  compact = false,
}: PersonalAyahControlsProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [bookmarks, setBookmarks] = useState<OfflineBookmarkRecord[]>([]);
  const [notes, setNotes] = useState<OfflineNoteRecord[]>([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [status, setStatus] = useState<OfflineStatus>("loading");
  const [notesOpen, setNotesOpen] = useState(false);
  const [needsAttention, setNeedsAttention] = useState(false);
  const [personalReady, setPersonalReady] = useState(false);
  const [showAccountPrompt, setShowAccountPrompt] = useState(false);
  const activeOwnerRef = useRef<string | null>(null);
  const loadedOwnerRef = useRef<string | null>(null);
  const authUserIdRef = useRef<string | null>(null);
  const clientRef = useRef<ReturnType<typeof createClient> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncOwnerDataRef = useRef<(activeOwnerId: string, userId: string) => Promise<void>>(async () => {});

  const refreshLocalData = useCallback(async (activeOwnerId: string) => {
    const data = await getOwnerOfflineData(activeOwnerId);
    if (activeOwnerRef.current !== activeOwnerId) return;
    setBookmarks(data.bookmarks);
    setNotes(data.notes);
  }, []);

  const scheduleRetry = useCallback((activeOwnerId: string, userId: string, delayMs: number) => {
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    retryTimerRef.current = null;
    if (delayMs <= 0) return;
    retryTimerRef.current = setTimeout(() => {
      retryTimerRef.current = null;
      if (activeOwnerRef.current === activeOwnerId) void syncOwnerDataRef.current(activeOwnerId, userId);
    }, delayMs);
  }, []);

  const syncOwnerData = useCallback(async (activeOwnerId: string, userId: string) => {
    const client = clientRef.current;
    if (!client || !navigator.onLine) {
      if (activeOwnerRef.current === activeOwnerId) setStatus("pending");
      return;
    }

    setStatus("syncing");
    try {
      const outcome = await synchronizeOfflineData(client, userId);
      await refreshLocalData(activeOwnerId);
      if (activeOwnerRef.current === activeOwnerId) setStatus(displayStatusForSyncRun(outcome));
      // A change the server set aside, or a note kept in two versions: point the reader to the account page.
      if (activeOwnerRef.current === activeOwnerId && attentionCount(outcome) > 0) setNeedsAttention(true);
      // Retry once the backoff has passed; edits stay queued meanwhile.
      if (outcome.status === "backoff") scheduleRetry(activeOwnerId, userId, outcome.retryAfterMs);
    } catch {
      if (activeOwnerRef.current === activeOwnerId) {
        setStatus("pending");
        scheduleRetry(activeOwnerId, userId, getRetryDelayMs(userId));
      }
    }
  }, [refreshLocalData, scheduleRetry]);

  useEffect(() => {
    syncOwnerDataRef.current = syncOwnerData;
  }, [syncOwnerData]);

  async function saveAndSync(write: (activeOwnerId: string) => Promise<unknown>) {
    const activeOwnerId = activeOwnerRef.current;
    if (!activeOwnerId || !authUserIdRef.current) {
      setShowAccountPrompt(true);
      return false;
    }

    setStatus("pending");
    try {
      await write(activeOwnerId);
      await refreshLocalData(activeOwnerId);
    } catch {
      if (activeOwnerRef.current === activeOwnerId) setStatus("error");
      return false;
    }

    const userId = authUserIdRef.current;
    if (userId) {
      await syncOwnerData(activeOwnerId, userId);
    } else if (activeOwnerRef.current === activeOwnerId) {
      setStatus("local-only");
    }
    return true;
  }

  useEffect(() => {
    let active = true;
    let generation = 0;
    const client = isSupabaseConfigured() ? createClient() : null;
    clientRef.current = client;

    async function activateOwner(userId: string | null) {
      if (userId && activeOwnerRef.current === userId && loadedOwnerRef.current === userId) return;
      activeOwnerRef.current = userId;
      loadedOwnerRef.current = null;
      authUserIdRef.current = userId;
      const currentGeneration = ++generation;
      setIsAuthenticated(Boolean(userId));
      setBookmarks([]);
      setNotes([]);
      setStatus(userId ? "loading" : "local-only");
      setNotesOpen(false);
      setPersonalReady(false);

      if (!userId) {
        setPersonalReady(true);
        return;
      }

      try {
        const data = await getOwnerOfflineData(userId);
        if (!active || generation !== currentGeneration) return;
        loadedOwnerRef.current = userId;
        setBookmarks(data.bookmarks);
        setNotes(data.notes);
        setPersonalReady(true);
        if (client && navigator.onLine) {
          await syncOwnerData(userId, userId);
        } else {
          setStatus("pending");
        }
      } catch {
        if (active && generation === currentGeneration) {
          setStatus("error");
          setPersonalReady(true);
        }
      }
    }

    const subscription = client?.auth.onAuthStateChange((_event, session) => {
      queueMicrotask(() => void activateOwner(session?.user.id ?? null));
    }).data.subscription;

    if (client) {
      void client.auth.getSession().then(({ data }) => activateOwner(data.session?.user.id ?? null));
    } else {
      void activateOwner(null);
    }

    const handleOnline = () => {
      const activeOwnerId = activeOwnerRef.current;
      const userId = authUserIdRef.current;
      if (activeOwnerId && userId) {
        // The network has just returned, so a delay earned while it was failing no longer applies.
        resetSyncBackoff(userId);
        void syncOwnerData(activeOwnerId, userId);
      }
    };
    window.addEventListener("online", handleOnline);

    return () => {
      active = false;
      generation += 1;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
      window.removeEventListener("online", handleOnline);
      subscription?.unsubscribe();
      clientRef.current = null;
    };
  }, [syncOwnerData]);

  const bookmark = bookmarks.find(
    (item) => item.surahNumber === surahNumber && item.ayahNumber === ayahNumber,
  );
  const ayahNotes = notes.filter(
    (item) => item.surahNumber === surahNumber && item.ayahNumber === ayahNumber,
  );

  useEffect(() => {
    setPersonalAyahState({
      surahNumber,
      ready: personalReady,
      bookmarkedAyahs: new Set(
        bookmarks.filter((item) => item.surahNumber === surahNumber).map((item) => item.ayahNumber),
      ),
      noteCounts: notes
        .filter((item) => item.surahNumber === surahNumber)
        .reduce<Record<number, number>>((counts, item) => {
          counts[item.ayahNumber] = (counts[item.ayahNumber] ?? 0) + 1;
          return counts;
        }, {}),
    });
  }, [bookmarks, notes, personalReady, surahNumber]);

  useEffect(() => clearPersonalAyahState, []);

  // Latest-render closure so the listener below never acts on stale state.
  const commandHandlerRef = useRef<(command: PersonalAyahCommand) => void>(() => {});
  const handleCommand = (command: PersonalAyahCommand) => {
    if (command.surahNumber !== surahNumber) return;
    if (!isAuthenticated) {
      setShowAccountPrompt(true);
      return;
    }
    if (command.type === "toggle-bookmark" && featureFlags.bookmarks) {
      const existing = bookmarks.some(
        (item) => item.surahNumber === surahNumber && item.ayahNumber === command.ayahNumber,
      );
      void saveAndSync((activeOwnerId) =>
        saveLocalBookmark(activeOwnerId, surahNumber, command.ayahNumber, existing),
      );
    } else if (command.type === "open-notes" && featureFlags.notes) {
      setNotesOpen(true);
    } else if (command.type === "save-progress" && featureFlags.readingProgress) {
      void saveAndSync((activeOwnerId) => saveLocalProgress(activeOwnerId, surahNumber, command.ayahNumber));
    }
  };

  useEffect(() => {
    commandHandlerRef.current = handleCommand;
  });

  useEffect(() => {
    const listener = (event: Event) => commandHandlerRef.current((event as CustomEvent<PersonalAyahCommand>).detail);
    window.addEventListener(PERSONAL_AYAH_COMMAND_EVENT, listener);
    return () => window.removeEventListener(PERSONAL_AYAH_COMMAND_EVENT, listener);
  }, []);

  async function handleAddNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = noteDraft;
    if (await saveAndSync((activeOwnerId) => saveLocalNote(activeOwnerId, surahNumber, ayahNumber, content))) {
      setNoteDraft("");
    }
  }

  const statusMessage = {
    loading: "Loading saved items…",
    "local-only": "Sign in to save personal items.",
    pending: "Saved locally. Changes will sync when your account is online.",
    syncing: "Syncing your changes…",
    synced: "Saved and synced to your account.",
    error: "Could not save this change locally. Check browser storage availability and try again.",
  }[status];

  const showNotesPanel = featureFlags.notes && isAuthenticated && notesOpen;
  // Compact mode is a bottom sheet that only exists while there is something to show.
  const sheetVisible =
    showNotesPanel || showAccountPrompt || (isAuthenticated && needsAttention) || status === "error";
  if (compact && !sheetVisible) return null;

  return (
    <section
      aria-label={`Personal actions for ayah ${ayahNumber}`}
      className={compact ? "personal-actions personal-actions--sheet" : "personal-actions"}
    >
      <p className="personal-actions__label">
        {compact ? "Notes" : "Personal actions"} · Ayah {ayahNumber}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {featureFlags.bookmarks && !compact ? (
          <button className="personal-actions__button disabled:opacity-50" disabled={status === "loading"} onClick={() => {
            if (!isAuthenticated) { setShowAccountPrompt(true); return; }
            void saveAndSync((activeOwnerId) => saveLocalBookmark(activeOwnerId, surahNumber, ayahNumber, Boolean(bookmark)));
          }} type="button">{bookmark ? "Remove bookmark" : "Save bookmark"}</button>
        ) : null}
        {featureFlags.readingProgress && !compact ? (
          <button className="personal-actions__button disabled:opacity-50" disabled={status === "loading"} onClick={() => {
            if (!isAuthenticated) { setShowAccountPrompt(true); return; }
            void saveAndSync((activeOwnerId) => saveLocalProgress(activeOwnerId, surahNumber, ayahNumber));
          }} type="button">Save reading position</button>
        ) : null}
        {featureFlags.notes && !compact ? (
          <button aria-expanded={isAuthenticated && notesOpen} className="personal-actions__button" onClick={() => {
            if (!isAuthenticated) { setShowAccountPrompt(true); return; }
            setNotesOpen((open) => !open);
          }} type="button">Notes ({ayahNotes.length})</button>
        ) : null}
        {compact && showNotesPanel ? (
          <button className="personal-actions__button" onClick={() => setNotesOpen(false)} type="button">
            Close notes
          </button>
        ) : null}
        {showNotesPanel ? (
          <div className="mt-3 w-full min-w-64 space-y-3">
            {ayahNotes.map((note) => (
              <div key={note.clientId} className="rounded-lg bg-[var(--paper)] p-3">
                <p className="whitespace-pre-wrap text-sm text-[var(--ink)]">{note.content}</p>
                <button className="mt-2 text-xs font-medium text-[var(--muted)] hover:text-rose-700" onClick={() => void saveAndSync(() => deleteLocalNote(note))} type="button">Delete note</button>
              </div>
            ))}
            <form className="space-y-2" onSubmit={handleAddNote}>
              <label className="block text-xs font-medium text-[var(--ink)]" htmlFor={`note-${surahNumber}-${ayahNumber}`}>
                Add a private note
                <textarea className="mt-1 block w-full rounded-lg border border-[var(--line)] bg-white p-2 text-sm" id={`note-${surahNumber}-${ayahNumber}`} maxLength={10_000} onChange={(event) => setNoteDraft(event.currentTarget.value)} required rows={3} value={noteDraft} />
              </label>
              <button className="button-primary disabled:opacity-50" disabled={status === "loading"} type="submit">Save note</button>
            </form>
          </div>
        ) : null}
      </div>
      {isAuthenticated ? (
        <p aria-live="polite" className="mt-3 text-xs text-[var(--muted)]" role="status">
          {statusMessage}
        </p>
      ) : null}
      {isAuthenticated && needsAttention ? (
        <p className="mt-1 text-xs text-[var(--ink)]" role="status">
          {attentionCopy.statusHint}{" "}
          <Link className="font-medium text-[var(--green)] underline" href="/profile#sync-attention">
            {attentionCopy.statusHintLink}
          </Link>
        </p>
      ) : null}
      {showAccountPrompt ? (
        <aside
          aria-labelledby="personalization-prompt-heading"
          className="personal-actions__prompt mt-4"
          role="status"
        >
          <h2 className="text-sm font-semibold text-[var(--green)]" id="personalization-prompt-heading">
            Want to personalize your experience?
          </h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Sign in to save your personal features across devices.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link className="button-primary" href="/sign-in">
              Sign in
            </Link>
            <button
              className="personal-actions__button"
              onClick={() => setShowAccountPrompt(false)}
              type="button"
            >
              Continue reading as guest
            </button>
          </div>
        </aside>
      ) : null}
    </section>
  );
}