"use client";

import { useState, useSyncExternalStore } from "react";
import { getTranslationLibrary } from "@qiraathub/quran-data/translation-library";
import { useReaderPreferences } from "./ReaderPreferences";
import { suggestTranslation, type LocaleSuggestion } from "@/lib/reader/locale-suggestion";

const PREFS_KEY = "qiraathub-reader-preferences-v1";
const DISMISSED_KEY = "qiraathub-locale-prompt-dismissed-v1";

/**
 * First-visit, non-blocking guest setup (#17): only when no explicit
 * preference is saved and the prompt was never dismissed. Browser language
 * is read transiently, never stored; no geolocation is requested.
 */
export function GuestLocalePrompt() {
  const { updatePreference } = useReaderPreferences();
  const [dismissed, setDismissed] = useState(false);
  const suggestion = useSyncExternalStore(subscribeNever, getSuggestion, getServerSuggestion);

  if (dismissed || !suggestion || suggestion.kind !== "suggested") return null;

  const finish = (translationId?: string) => {
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      /* storage unavailable: still dismiss for session */
    }
    if (translationId) updatePreference("translationId", translationId);
    setDismissed(true);
  };

  return (
    <aside
      aria-labelledby="locale-prompt-heading"
      className="mx-auto mt-4 w-[min(72rem,calc(100%-2rem))] rounded-xl border bg-[var(--paper)] p-4"
      role="status"
    >
      <h2 className="text-sm font-semibold text-[var(--green)]" id="locale-prompt-heading">
        Read with a {suggestion.language} translation?
      </h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Suggested from your browser language. Arabic reading is available either way, and you can
        change this anytime in reader settings.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          className="button-primary"
          onClick={() => finish(suggestion.translationId)}
          type="button"
        >
          Use {suggestion.language} translation
        </button>
        <button className="button-secondary" onClick={() => finish("none")} type="button">
          Arabic only
        </button>
        <button className="button-secondary" onClick={() => finish()} type="button">
          Not now
        </button>
      </div>
    </aside>
  );
}

let cachedSuggestion: LocaleSuggestion | null | undefined;
function subscribeNever() {
  return () => {};
}
function getServerSuggestion(): LocaleSuggestion | null {
  return null;
}
function getSuggestion(): LocaleSuggestion | null {
  if (cachedSuggestion !== undefined) return cachedSuggestion;
  try {
    if (window.localStorage.getItem(PREFS_KEY) || window.localStorage.getItem(DISMISSED_KEY)) {
      cachedSuggestion = null;
      return cachedSuggestion;
    }
  } catch {
    cachedSuggestion = null;
    return cachedSuggestion;
  }
  const catalogue = getTranslationLibrary().map(({ id, name, language }) => ({
    id,
    name,
    language,
  }));
  cachedSuggestion = suggestTranslation(navigator.languages ?? [navigator.language], catalogue);
  return cachedSuggestion;
}
