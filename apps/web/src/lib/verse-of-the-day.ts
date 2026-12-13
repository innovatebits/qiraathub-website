export type VerseRef = Readonly<{ surah: number; ayah: number }>;

/**
 * Candidate verses for "Verse of the day": single ayat that read as complete, standalone reminders.
 * Cycling through every ayah in order would surface verses that need their context (for example a
 * verse in which Iblis is addressed), so the pool is curated instead.
 *
 * Selected by an engineer and approved by the project owner on 2026-12-13. No scholarly or editorial
 * review is recorded; see "Release blockers" in docs/QURAN_COM_PARITY_PLAN.md. Add or remove entries
 * here; tests check every reference exists in the corpus.
 */
export const VERSE_OF_THE_DAY_POOL: readonly VerseRef[] = [
  [2, 152], [2, 153], [2, 186], [2, 201], [2, 255], [2, 286], [3, 8], [3, 103], [3, 139], [3, 159],
  [5, 8], [7, 23], [13, 28], [14, 7], [14, 40], [16, 90], [16, 128], [20, 25], [20, 114],
  [21, 87], [25, 74], [29, 69], [39, 53], [40, 60], [49, 13], [59, 22], [64, 11], [65, 2], [65, 3],
  [93, 3], [94, 5], [94, 6],
].map(([surah, ayah]) => ({ surah: surah!, ayah: ayah! }));

/** The same verse for everyone on a given UTC day, cycling through `pool` one verse per day. */
export function verseOfTheDay(date: Date, pool: readonly VerseRef[] = VERSE_OF_THE_DAY_POOL): VerseRef {
  if (pool.length === 0) throw new Error("No verses to choose from.");
  const dayNumber = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
  return pool[((dayNumber % pool.length) + pool.length) % pool.length]!;
}
