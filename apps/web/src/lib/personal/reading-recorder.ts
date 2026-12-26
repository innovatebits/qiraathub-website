import type { ReadingActivity } from "@qiraathub/shared";

type Deps = Readonly<{
  send: (activity: ReadingActivity) => Promise<unknown>;
  now: () => number;
  /** The reader's local calendar day, `YYYY-MM-DD`. */
  today: () => string;
}>;

/** Time only counts while the reader has opened an ayah within this window, so an idle tab adds nothing. */
const ACTIVE_WINDOW_MS = 60_000;

/**
 * Batches reading activity (distinct ayahs opened, active seconds) for one browser tab and sends it in a few large
 * calls instead of one per ayah. Pure logic: timers and the network call are injected, so it is unit tested.
 */
export function createReadingRecorder({ send, now, today }: Deps) {
  const seen = new Set<string>();
  let seenDay = today();
  let ayahs = 0;
  let seconds = 0;
  let lastNote = Number.NEGATIVE_INFINITY;
  let batchDay = seenDay;

  async function flush(): Promise<void> {
    const activity = {
      day: batchDay,
      ayahs: Math.min(ayahs, 286),
      seconds: Math.min(Math.round(seconds), 3600),
    };
    ayahs = 0;
    seconds = 0;
    if (activity.ayahs === 0 && activity.seconds === 0) return;
    try {
      await send(activity);
    } catch {
      // Reading must never be affected by history recording; the activity is simply dropped.
    }
  }

  return {
    note(ref: Readonly<{ surah: number; ayah: number }>) {
      const day = today();
      if (day !== seenDay) {
        void flush();
        seen.clear();
        seenDay = day;
      }
      batchDay = day;
      lastNote = now();
      const key = `${ref.surah}:${ref.ayah}`;
      if (!seen.has(key)) {
        seen.add(key);
        ayahs += 1;
      }
    },
    /** Add elapsed visible seconds; ignored when the reader has been idle. */
    tick(elapsedSeconds: number) {
      if (now() - lastNote <= ACTIVE_WINDOW_MS) seconds += elapsedSeconds;
    },
    flush,
  };
}
