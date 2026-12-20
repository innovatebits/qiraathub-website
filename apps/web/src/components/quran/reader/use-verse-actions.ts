"use client";

import { useEffect, useRef, useState } from "react";
import type { QuranReaderSurah } from "@qiraathub/quran-data/reader";

type ActionStatus = { ayah: number; message: string } | null;

/** Per-verse copy/share actions and the transient status message they announce. */
export function useVerseActions({
  surah,
  showTranslation,
  translationFor,
}: Readonly<{
  surah: QuranReaderSurah;
  showTranslation: boolean;
  translationFor: (ayah: { number: number; translation: string | null }) => string | null;
}>) {
  const [status, setStatus] = useState<ActionStatus>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (statusTimer.current) clearTimeout(statusTimer.current);
    },
    [],
  );

  function announce(ayah: number, message: string) {
    setStatus({ ayah, message });
    if (statusTimer.current) clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatus(null), 2500);
  }

  async function copyVerse(ayahNumber: number) {
    const ayah = surah.ayahs[ayahNumber - 1];
    if (!ayah) return;
    const reference = `${surah.nameTransliteration} ${surah.number}:${ayah.number}`;
    const text = [ayah.textUthmani, showTranslation ? translationFor(ayah) : null, reference]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      announce(ayahNumber, "Verse copied");
    } catch {
      announce(ayahNumber, "Copy is unavailable in this browser");
    }
  }

  async function copyVerseLink(ayahNumber: number, path: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      announce(ayahNumber, "Link copied");
    } catch {
      announce(ayahNumber, "Copy is unavailable in this browser");
    }
  }

  async function shareVerse(ayahNumber: number) {
    const url = `${window.location.origin}/surah/${surah.number}#ayah-${ayahNumber}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: `${surah.nameTransliteration} ${surah.number}:${ayahNumber}`,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      announce(ayahNumber, "Link copied");
    } catch (error) {
      // The user dismissing the share sheet is not an error.
      if (error instanceof DOMException && error.name === "AbortError") return;
      announce(ayahNumber, "Sharing is unavailable in this browser");
    }
  }

  return { status, copyVerse, copyVerseLink, shareVerse };
}
