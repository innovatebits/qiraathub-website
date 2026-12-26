"use client";

import { useEffect, useState } from "react";
import { loadTranslationFile, useExtraTranslationId } from "@/lib/reader/extra-translation";
import type { DrawerTranslation } from "./types";

/** Al-Fatihah in the chosen downloaded translation, for the Preview box; null uses the bundled text. */
export function usePreviewTranslation(translations: readonly DrawerTranslation[]) {
  const extraId = useExtraTranslationId();
  const extraChoice = translations.find((item) => item.id === extraId);
  const [loadedTexts, setLoadedTexts] = useState<{
    id: string;
    texts: Record<string, string>;
  } | null>(null);
  useEffect(() => {
    if (!extraChoice) return;
    let active = true;
    // A failed load falls back to the bundled translation in the preview.
    loadTranslationFile(extraChoice.id, 1)
      .then((texts) => active && setLoadedTexts({ id: extraChoice.id, texts }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [extraChoice]);
  const previewTexts = extraChoice && loadedTexts?.id === extraChoice.id ? loadedTexts.texts : null;

  return previewTexts;
}
