import { useSyncExternalStore } from "react";

/**
 * Display settings of the reader that sit beside the synced reader preferences: font scales (1 to 10),
 * the translation layout and the word-by-word options. Device-local on purpose, so no database change is needed.
 */
export const MIN_SCALE = 1;
export const MAX_SCALE = 10;

export const TRANSLATION_LAYOUTS = ["line", "text", "justified"] as const;
export type TranslationLayout = (typeof TRANSLATION_LAYOUTS)[number];

export const WORD_CLICK_ACTIONS = ["recitation"] as const;
export const WORD_HOVER_ACTIONS = ["translation"] as const;
export const WORD_BELOW_ACTIONS = ["translation"] as const;
export type WordClickAction = (typeof WORD_CLICK_ACTIONS)[number];
export type WordHoverAction = (typeof WORD_HOVER_ACTIONS)[number];
export type WordBelowAction = (typeof WORD_BELOW_ACTIONS)[number];

export type ReaderDisplay = Readonly<{
  arabicScale: number;
  translationScale: number;
  translationLayout: TranslationLayout;
  wordScale: number;
  wordClick: readonly WordClickAction[];
  wordHover: readonly WordHoverAction[];
  wordBelow: readonly WordBelowAction[];
}>;

export const DEFAULT_DISPLAY: ReaderDisplay = {
  arabicScale: 4,
  translationScale: 3,
  translationLayout: "line",
  wordScale: 3,
  wordClick: [],
  wordHover: ["translation"],
  wordBelow: [],
};

const STORAGE_KEY = "qiraathub-reader-display-v1";
const CHANGE_EVENT = "qiraathub-reader-display-change";

export const clampScale = (value: number) =>
  Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(value)));

/** Arabic text size in rem; scale 4 (the default) is the size the reader always used. */
export const arabicSizeRem = (scale: number) => 0.875 + 0.25 * clampScale(scale);
/**
 * Multiplier for an Arabic size set at the default scale. Surfaces outside the reader keep their own base
 * size and apply this, so the Arabic size setting reaches every place the Quran text is shown.
 */
export const arabicScaleFactor = (scale: number) =>
  arabicSizeRem(scale) / arabicSizeRem(DEFAULT_DISPLAY.arabicScale);
/** Translation text size in rem; scale 3 (the default) is 1.125rem. */
export const translationSizeRem = (scale: number) =>
  0.75 + 0.125 * clampScale(scale);
/** Word-by-word text size in rem; scale 3 (the default) is 1rem. */
export const wordSizeRem = (scale: number) => 0.625 + 0.125 * clampScale(scale);

function pickScale(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? clampScale(value)
    : fallback;
}

function pickList<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: readonly T[],
): readonly T[] {
  if (!Array.isArray(value)) return fallback;
  return allowed.filter((item) => value.includes(item));
}

/** Reads untrusted stored JSON; every field falls back to its default when missing or invalid. */
export function parseDisplay(raw: string | null): ReaderDisplay {
  if (!raw) return DEFAULT_DISPLAY;
  try {
    const value = JSON.parse(raw) as Record<string, unknown> | null;
    if (!value || typeof value !== "object") return DEFAULT_DISPLAY;
    return {
      arabicScale: pickScale(value.arabicScale, DEFAULT_DISPLAY.arabicScale),
      translationScale: pickScale(
        value.translationScale,
        DEFAULT_DISPLAY.translationScale,
      ),
      translationLayout: TRANSLATION_LAYOUTS.includes(
        value.translationLayout as TranslationLayout,
      )
        ? (value.translationLayout as TranslationLayout)
        : DEFAULT_DISPLAY.translationLayout,
      wordScale: pickScale(value.wordScale, DEFAULT_DISPLAY.wordScale),
      wordClick: pickList(
        value.wordClick,
        WORD_CLICK_ACTIONS,
        DEFAULT_DISPLAY.wordClick,
      ),
      wordHover: pickList(
        value.wordHover,
        WORD_HOVER_ACTIONS,
        DEFAULT_DISPLAY.wordHover,
      ),
      wordBelow: pickList(
        value.wordBelow,
        WORD_BELOW_ACTIONS,
        DEFAULT_DISPLAY.wordBelow,
      ),
    };
  } catch {
    return DEFAULT_DISPLAY;
  }
}

let cachedRaw: string | null | undefined;
let cachedValue: ReaderDisplay = DEFAULT_DISPLAY;

function read(): ReaderDisplay {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked; the defaults apply.
  }
  // useSyncExternalStore needs a stable snapshot while nothing changed.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parseDisplay(raw);
  }
  return cachedValue;
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

function write(next: ReaderDisplay) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage is blocked: the settings stay at their defaults, as for the other device-local choices.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function updateDisplay(patch: Partial<ReaderDisplay>) {
  write({ ...read(), ...patch });
}

export function resetDisplay() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
  cachedRaw = undefined;
  cachedValue = DEFAULT_DISPLAY;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useReaderDisplay(): ReaderDisplay {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_DISPLAY);
}
