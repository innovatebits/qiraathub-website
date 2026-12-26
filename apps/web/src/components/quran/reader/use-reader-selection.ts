"use client";

import { useCallback, useEffect, useState } from "react";
import { saveLastPosition } from "@/lib/personal/last-position";
import { recordAyahOpened } from "@/lib/personal/use-reading-goal";
import { useRecordReading } from "@/lib/personal/use-record-reading";
import type { QuranReaderSurah } from "@qiraathub/quran-data/reader";

/** Selected ayah, audio play requests, reading-position recording and the `#ayah-N` deep link. */
export function useReaderSelection(surah: QuranReaderSurah) {
  const [selectedAyah, setSelectedAyah] = useState(1);
  // Above zero = the audio bar plays on its own; each play request bumps it so the same ayah restarts.
  const [playNonce, setPlayNonce] = useState(0);

  // Device-local only: lets the home page offer "Continue reading".
  useEffect(() => {
    saveLastPosition({ surah: surah.number, ayah: selectedAyah });
    recordAyahOpened({ surah: surah.number, ayah: selectedAyah });
  }, [surah.number, selectedAyah]);
  // Signed-in readers only (and only with `readingHistory` on): adds to the day totals shown in Reading History.
  useRecordReading({ surah: surah.number, ayah: selectedAyah });

  const selectAyah = useCallback((ayahNumber: number, scroll = true) => {
    setSelectedAyah(ayahNumber);
    if (scroll)
      document.getElementById(`ayah-${ayahNumber}`)?.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(null, "", `#ayah-${ayahNumber}`);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const ayahNumber = Number(window.location.hash.match(/^#ayah-(\d+)$/u)?.[1]);
      const isValidAyah =
        Number.isInteger(ayahNumber) && ayahNumber >= 1 && ayahNumber <= surah.ayahs.length;
      setSelectedAyah(isValidAyah ? ayahNumber : 1);
      // Instant, not the stylesheet's smooth scroll: a deep link can land tens of thousands of
      // pixels down a long surah, and animating that distance races layout growth (fonts,
      // hydration) — the scroll can end with the ayah outside the viewport. In-page jumps via
      // selectAyah stay smooth.
      if (isValidAyah)
        document
          .getElementById(`ayah-${ayahNumber}`)
          ?.scrollIntoView({ behavior: "instant", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [surah]);

  return { selectedAyah, setSelectedAyah, selectAyah, playNonce, setPlayNonce };
}
