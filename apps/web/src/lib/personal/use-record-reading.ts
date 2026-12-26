"use client";

import { useEffect, useRef } from "react";
import { recordReadingAction } from "@/app/actions/reading";
import { featureFlags } from "../features/features";
import { dateKey } from "./reading-goal";
import { createReadingRecorder } from "./reading-recorder";
import { useAuthSession } from "../auth/use-auth-session";

const TICK_MS = 5_000;
const FLUSH_MS = 30_000;

/**
 * Records that the signed-in reader is reading `ref` (reading history). Does nothing for guests or when the flag is
 * off, so guest reading makes no extra requests. Failures are silent.
 */
export function useRecordReading(ref: Readonly<{ surah: number; ayah: number }>) {
  const session = useAuthSession();
  const enabled = featureFlags.readingHistory && session.status === "in";
  const recorderRef = useRef<ReturnType<typeof createReadingRecorder> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const recorder = createReadingRecorder({
      send: (activity) => recordReadingAction(activity),
      now: () => Date.now(),
      today: () => dateKey(new Date()),
    });
    recorderRef.current = recorder;
    const tick = window.setInterval(() => {
      if (document.visibilityState === "visible") recorder.tick(TICK_MS / 1000);
    }, TICK_MS);
    const flush = window.setInterval(() => void recorder.flush(), FLUSH_MS);
    const onHide = () => {
      if (document.visibilityState === "hidden") void recorder.flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(flush);
      document.removeEventListener("visibilitychange", onHide);
      void recorder.flush();
      recorderRef.current = null;
    };
  }, [enabled]);

  useEffect(() => {
    recorderRef.current?.note({ surah: ref.surah, ayah: ref.ayah });
  }, [enabled, ref.surah, ref.ayah]);
}
