"use client";

import { useEffect, useState } from "react";
import {
  loadTranslationFile,
  loadTransliterationFile,
  useExtraTransliterationId,
  useExtraTranslationId,
} from "@/lib/reader/extra-translation";
import type { SurahReaderV2Props } from "./types";

/**
 * Downloaded translation/transliteration choices: loads the chosen edition's file for this surah
 * and resolves each ayah's text, falling back to the bundled text when none is chosen.
 */
export function useExtraTexts({
  surahNumber,
  showTranslation,
  showTransliteration,
  translationChoices,
  transliterationChoices,
}: Readonly<{
  surahNumber: number;
  showTranslation: boolean;
  showTransliteration: boolean;
  translationChoices: SurahReaderV2Props["translationChoices"];
  transliterationChoices: SurahReaderV2Props["transliterationChoices"];
}>) {
  const extraId = useExtraTranslationId();
  const extra = translationChoices?.find((item) => item.id === extraId);
  const [extraText, setExtraText] = useState<{
    id: string;
    texts: Record<string, string> | null;
  } | null>(null);

  useEffect(() => {
    if (!extra || !showTranslation) return;
    let active = true;
    loadTranslationFile(extra.id, surahNumber)
      .then((texts) => active && setExtraText({ id: extra.id, texts }))
      // A failed load leaves the verse without a translation rather than showing the wrong language.
      .catch(() => active && setExtraText({ id: extra.id, texts: null }));
    return () => {
      active = false;
    };
  }, [extra, showTranslation, surahNumber]);
  const translitId = useExtraTransliterationId();
  const translit = transliterationChoices?.find((item) => item.id === translitId);
  const [translitText, setTranslitText] = useState<{
    id: string;
    texts: Record<string, string> | null;
  } | null>(null);
  useEffect(() => {
    if (!translit || !showTransliteration) return;
    let active = true;
    loadTransliterationFile(translit.id, surahNumber)
      .then((texts) => active && setTranslitText({ id: translit.id, texts }))
      .catch(() => active && setTranslitText({ id: translit.id, texts: null }));
    return () => {
      active = false;
    };
  }, [translit, showTransliteration, surahNumber]);
  const translitTexts =
    translit && translitText?.id === translit.id ? translitText.texts : undefined;
  const transliterationFor = (ayah: { number: number; transliteration: string | null }) =>
    translit ? (translitTexts?.[String(ayah.number)] ?? null) : ayah.transliteration;
  const extraTexts = extra && extraText?.id === extra.id ? extraText.texts : undefined;
  const translationFor = (ayah: { number: number; translation: string | null }) =>
    extra ? (extraTexts?.[String(ayah.number)] ?? null) : ayah.translation;

  return { extra, translationFor, translit, transliterationFor };
}
