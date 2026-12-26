"use client";

import { useSyncExternalStore } from "react";

/**
 * The reader's last position (surah and ayah), kept only in this browser's localStorage so the home
 * page can offer "Continue reading". It is never sent anywhere and is separate from the synced
 * reading-progress feature.
 */
export type LastPosition = Readonly<{ surah: number; ayah: number }>;

export const LAST_POSITION_KEY = "reader-last-position";
const CHANGE_EVENT = "reader-last-position:change";

export function parseLastPosition(raw: string | null): LastPosition | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    const { surah, ayah } = value;
    if (
      typeof surah === "number" && Number.isInteger(surah) && surah >= 1 && surah <= 114 &&
      typeof ayah === "number" && Number.isInteger(ayah) && ayah >= 1 && ayah <= 286
    ) {
      return { surah, ayah };
    }
  } catch {
    // Corrupt or foreign data is treated as "no saved position".
  }
  return null;
}

export function saveLastPosition(position: LastPosition) {
  try {
    window.localStorage.setItem(LAST_POSITION_KEY, JSON.stringify(position));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage can be unavailable (private mode); Continue reading simply stays hidden.
  }
}

// Cache by raw string so getSnapshot returns a stable object between reads.
let cachedRaw: string | null | undefined;
let cachedValue: LastPosition | null = null;

function readSnapshot(): LastPosition | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(LAST_POSITION_KEY);
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parseLastPosition(raw);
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

export function useLastPosition(): LastPosition | null {
  return useSyncExternalStore(subscribe, readSnapshot, () => null);
}
