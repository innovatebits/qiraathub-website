import { dateKey, previousDateKey } from "./reading-goal";

/** One row of `reading_days`, as the pages use it. `day` is a local calendar date, `YYYY-MM-DD`. */
export type ReadingDay = Readonly<{ day: string; ayahs: number; seconds: number }>;

export type StatsRange = "week" | "month" | "year" | "all";

export const STATS_RANGES: readonly StatsRange[] = ["week", "month", "year", "all"];

export function isStatsRange(value: unknown): value is StatsRange {
  return typeof value === "string" && (STATS_RANGES as readonly string[]).includes(value);
}

const isActive = (day: ReadingDay) => day.ayahs > 0 || day.seconds > 0;

function parseKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

/**
 * Consecutive active days ending today. A streak that ended yesterday is still alive (today is not over),
 * so it does not drop to zero until a whole day has been missed.
 */
export function computeStreak(days: readonly ReadingDay[], today: string): number {
  const active = new Set(days.filter(isActive).map((day) => day.day));
  let cursor = active.has(today) ? today : previousDateKey(today);
  let streak = 0;
  while (active.has(cursor)) {
    streak += 1;
    cursor = previousDateKey(cursor);
  }
  return streak;
}

/** The seven days (Sunday first) of the week containing `today`, with whether each was a reading day. */
export function weekProgress(days: readonly ReadingDay[], today: string) {
  const active = new Set(days.filter(isActive).map((day) => day.day));
  const base = parseKey(today);
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - base.getDay());
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    const key = dateKey(date);
    return { key, dayOfMonth: date.getDate(), weekday: date.getDay(), read: active.has(key), isToday: key === today, isFuture: key > today };
  });
}

/** Inclusive start key of a range, or null for "all". */
export function rangeStart(range: StatsRange, today: string): string | null {
  const base = parseKey(today);
  if (range === "all") return null;
  if (range === "week") return dateKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() - base.getDay()));
  if (range === "month") return dateKey(new Date(base.getFullYear(), base.getMonth(), 1));
  return dateKey(new Date(base.getFullYear(), 0, 1));
}

export function totalsForRange(days: readonly ReadingDay[], range: StatsRange, today: string) {
  const start = rangeStart(range, today);
  let ayahs = 0;
  let seconds = 0;
  let activeDays = 0;
  for (const day of days) {
    if (day.day > today || (start !== null && day.day < start)) continue;
    ayahs += day.ayahs;
    seconds += day.seconds;
    if (isActive(day)) activeDays += 1;
  }
  return { ayahs, seconds, activeDays };
}

/** Totals for each month (1-12) of `year`. */
export function monthSummaries(days: readonly ReadingDay[], year: number) {
  const months = Array.from({ length: 12 }, (_, index) => ({ month: index + 1, ayahs: 0, seconds: 0, activeDays: 0 }));
  for (const day of days) {
    if (!day.day.startsWith(`${year}-`)) continue;
    const month = months[Number(day.day.slice(5, 7)) - 1];
    if (!month) continue;
    month.ayahs += day.ayahs;
    month.seconds += day.seconds;
    if (isActive(day)) month.activeDays += 1;
  }
  return months;
}

/** "1h 5m", "12m", "<1m" or "0m". */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0m";
  if (seconds < 60) return "<1m";
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}
