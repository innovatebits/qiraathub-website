export type VerseRef = Readonly<{ surah: number; ayah: number }>;

/** The verse before and after `current`, crossing surah boundaries; `null` at either end of the Quran. */
export function neighbouringVerses(
  current: VerseRef,
  ayahCounts: readonly number[],
): { previous: VerseRef | null; next: VerseRef | null } {
  const count = ayahCounts[current.surah - 1];
  if (count === undefined || current.ayah < 1 || current.ayah > count) return { previous: null, next: null };

  const previous: VerseRef | null =
    current.ayah > 1
      ? { surah: current.surah, ayah: current.ayah - 1 }
      : current.surah > 1
        ? { surah: current.surah - 1, ayah: ayahCounts[current.surah - 2]! }
        : null;
  const next: VerseRef | null =
    current.ayah < count
      ? { surah: current.surah, ayah: current.ayah + 1 }
      : current.surah < ayahCounts.length
        ? { surah: current.surah + 1, ayah: 1 }
        : null;
  return { previous, next };
}

export function versePath({ surah, ayah }: VerseRef): string {
  return `/surah/${surah}/${ayah}`;
}
