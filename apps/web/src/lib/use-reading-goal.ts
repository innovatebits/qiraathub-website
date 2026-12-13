"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  dateKey,
  EMPTY_GOAL,
  parseReadingGoal,
  recordAyah,
  setGoalTarget,
  type ReadingGoalState,
} from "./reading-goal";

export const READING_GOAL_KEY = "reader-goal";
const CHANGE_EVENT = "reader-goal:change";

function write(next: ReadingGoalState) {
  try {
    window.localStorage.setItem(READING_GOAL_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage can be unavailable (private mode); the goal then simply does not persist.
  }
}

function read(): ReadingGoalState {
  try {
    return parseReadingGoal(window.localStorage.getItem(READING_GOAL_KEY));
  } catch {
    return EMPTY_GOAL;
  }
}

/** Called by the reader whenever an ayah is opened. Does nothing until the person has set a goal. */
export function recordAyahOpened(ref: Readonly<{ surah: number; ayah: number }>) {
  const state = read();
  if (state.target === null) return;
  const next = recordAyah(state, ref, dateKey(new Date()));
  if (next !== state) write(next);
}

let cachedRaw: string | null | undefined;
let cachedValue: ReadingGoalState = EMPTY_GOAL;

function snapshot(): ReadingGoalState {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(READING_GOAL_KEY);
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parseReadingGoal(raw);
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

export function useReadingGoal() {
  const state = useSyncExternalStore(subscribe, snapshot, () => EMPTY_GOAL);
  const setTarget = useCallback((target: number | null) => write(setGoalTarget(read(), target)), []);
  return { state, setTarget };
}
