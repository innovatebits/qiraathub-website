"use client";

import { useSyncExternalStore } from "react";
import { applyTheme, readStoredTheme, THEME_CHANGE_EVENT, type ThemePreference } from "./theme";

function subscribe(listener: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    if (readStoredTheme() === "system") applyTheme("system");
    listener();
  };
  window.addEventListener(THEME_CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  media.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
    media.removeEventListener("change", onSystemChange);
  };
}

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, readStoredTheme, () => "system");
}
