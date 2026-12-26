/**
 * Device-local daily reading goal: how many different ayahs you opened today, and a streak of days the
 * goal was met. Pure logic only; storage lives in `use-reading-goal.ts`. Nothing here is sent anywhere.
 */
export const GOAL_TARGETS = [5, 10, 20, 50] as const;

export type ReadingGoalState = Readonly<{
  /** Ayahs per day, or null when no goal is set. */
  target: number | null;
  /** Local calendar day (YYYY-MM-DD) that `ayahs` belongs to. */
  date: string;
  /** Distinct "surah:ayah" keys opened on `date`. */
  ayahs: readonly string[];
  streak: number;
  /** Last local day the goal was met. */
  lastMetDate: string | null;
}>;

export const EMPTY_GOAL: ReadingGoalState = { target: null, date: "", ayahs: [], streak: 0, lastMetDate: null };

const pad = (value: number) => String(value).padStart(2, "0");

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function previousDateKey(key: string): string {
  const [year, month, day] = key.split("-").map(Number) as [number, number, number];
  return dateKey(new Date(year, month - 1, day - 1));
}

export function parseReadingGoal(raw: string | null): ReadingGoalState {
  if (!raw) return EMPTY_GOAL;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    const target = value.target;
    const validTarget = typeof target === "number" && (GOAL_TARGETS as readonly number[]).includes(target);
    const day = /^\d{4}-\d{2}-\d{2}$/u;
    const ayahs = Array.isArray(value.ayahs)
      ? value.ayahs.filter((item): item is string => typeof item === "string" && /^\d{1,3}:\d{1,3}$/u.test(item))
      : [];
    return {
      target: validTarget ? target : null,
      date: typeof value.date === "string" && day.test(value.date) ? value.date : "",
      ayahs,
      streak:
        typeof value.streak === "number" && Number.isInteger(value.streak) && value.streak >= 0 ? value.streak : 0,
      lastMetDate: typeof value.lastMetDate === "string" && day.test(value.lastMetDate) ? value.lastMetDate : null,
    };
  } catch {
    return EMPTY_GOAL;
  }
}

export function setGoalTarget(state: ReadingGoalState, target: number | null): ReadingGoalState {
  return { ...state, target: target !== null && (GOAL_TARGETS as readonly number[]).includes(target) ? target : null };
}

/** Count one ayah as opened on `today`. Returns the same object when nothing changes. */
export function recordAyah(
  state: ReadingGoalState,
  ref: Readonly<{ surah: number; ayah: number }>,
  today: string,
): ReadingGoalState {
  const key = `${ref.surah}:${ref.ayah}`;
  const sameDay = state.date === today;
  if (sameDay && state.ayahs.includes(key)) return state;

  const ayahs = sameDay ? [...state.ayahs, key] : [key];
  let { streak, lastMetDate } = state;
  if (state.target !== null && ayahs.length >= state.target && lastMetDate !== today) {
    streak = lastMetDate === previousDateKey(today) ? streak + 1 : 1;
    lastMetDate = today;
  }
  return { ...state, date: today, ayahs, streak, lastMetDate };
}

export function goalProgress(state: ReadingGoalState, today: string) {
  const count = state.date === today ? state.ayahs.length : 0;
  const met = state.target !== null && count >= state.target;
  const live = state.lastMetDate === today || state.lastMetDate === previousDateKey(today);
  return { count, met, streak: live ? state.streak : 0 };
}
