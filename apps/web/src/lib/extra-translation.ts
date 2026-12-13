import { useSyncExternalStore } from "react";

/**
 * The reader's choice among the downloaded translations (anything other than the bundled Saheeh International).
 * Device-local on purpose: the synced reader preference only allows "saheeh-international" or "none"
 * (database constraint), so widening it needs a migration and an export first.
 */
const STORAGE_KEY = "reader-extra-translation-v1";
const CHANGE_EVENT = "reader-extra-translation-change";
const ID_PATTERN = /^[a-z0-9-]+$/u;

export function parseExtraTranslationId(value: string | null, known: readonly string[]): string | null {
  return value && ID_PATTERN.test(value) && known.includes(value) ? value : null;
}

function read(): string | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value && ID_PATTERN.test(value) ? value : null;
  } catch {
    return null;
  }
}

export function setExtraTranslationId(id: string | null) {
  try {
    if (id && ID_PATTERN.test(id)) window.localStorage.setItem(STORAGE_KEY, id);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked; the choice then lasts only until reload.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useExtraTranslationId(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** One surah file per translation, shared by every consumer on the page. */
const files = new Map<string, Promise<Record<string, string>>>();

export function loadTranslationFile(id: string, surah: number): Promise<Record<string, string>> {
  const key = `${id}/${surah}`;
  let file = files.get(key);
  if (!file) {
    file = fetch(`/translations/${id}/${surah}.json`).then(async (response) => {
      if (!response.ok) throw new Error("unavailable");
      return (await response.json()) as Record<string, string>;
    });
    file.catch(() => files.delete(key));
    files.set(key, file);
  }
  return file;
}
