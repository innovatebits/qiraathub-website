import { z } from "zod";
import { useSyncExternalStore } from "react";

/**
 * The reader's choice among the downloaded translations and transliterations (anything other than the bundled Saheeh International).
 * Device-local on purpose: the synced reader preference only allows "saheeh-international" or "none"
 * (database constraint), so widening it needs a migration and an export first.
 */
const ID_PATTERN = /^[a-z0-9-]+$/u;

export function parseExtraTranslationId(
  value: string | null,
  known: readonly string[],
): string | null {
  return value && ID_PATTERN.test(value) && known.includes(value)
    ? value
    : null;
}

/** A device-local choice of one downloaded resource id, stored under its own key. */
function createChoice(storageKey: string, changeEvent: string) {
  function read(): string | null {
    try {
      const value = window.localStorage.getItem(storageKey);
      return value && ID_PATTERN.test(value) ? value : null;
    } catch {
      return null;
    }
  }
  function subscribe(listener: () => void) {
    window.addEventListener(changeEvent, listener);
    window.addEventListener("storage", listener);
    return () => {
      window.removeEventListener(changeEvent, listener);
      window.removeEventListener("storage", listener);
    };
  }
  return {
    set(id: string | null) {
      try {
        if (id && ID_PATTERN.test(id))
          window.localStorage.setItem(storageKey, id);
        else window.localStorage.removeItem(storageKey);
      } catch {
        // Storage can be blocked; the choice then lasts only until reload.
      }
      window.dispatchEvent(new Event(changeEvent));
    },
    use: () => useSyncExternalStore(subscribe, read, () => null),
  };
}

const translationChoice = createChoice(
  "reader-extra-translation-v1",
  "reader-extra-translation-change",
);
const transliterationChoice = createChoice(
  "reader-extra-transliteration-v1",
  "reader-extra-transliteration-change",
);

export const setExtraTranslationId = translationChoice.set;
export const useExtraTranslationId = translationChoice.use;
export const setExtraTransliterationId = transliterationChoice.set;
export const useExtraTransliterationId = transliterationChoice.use;

const surahTextsSchema = z.record(z.string(), z.string());

/** One surah file per resource, shared by every consumer on the page. */
const files = new Map<string, Promise<Record<string, string>>>();

export function loadSurahTexts(
  kind: "translations" | "transliterations",
  id: string,
  surah: number,
): Promise<Record<string, string>> {
  const key = `${kind}/${id}/${surah}`;
  let file = files.get(key);
  if (!file) {
    file = fetch(`/${kind}/${id}/${surah}.json`).then(async (response) => {
      if (!response.ok) throw new Error("unavailable");
      return surahTextsSchema.parse(await response.json());
    });
    file.catch(() => files.delete(key));
    files.set(key, file);
  }
  return file;
}

export const loadTranslationFile = (id: string, surah: number) =>
  loadSurahTexts("translations", id, surah);
export const loadTransliterationFile = (id: string, surah: number) =>
  loadSurahTexts("transliterations", id, surah);
