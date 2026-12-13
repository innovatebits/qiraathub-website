import { describe, expect, it } from "vitest";
import { computeStreak, formatDuration, monthSummaries, rangeStart, totalsForRange, weekProgress } from "./reading-stats";

const d = (day: string, ayahs = 3, seconds = 60) => ({ day, ayahs, seconds });

describe("computeStreak", () => {
  it("counts consecutive days ending today", () => {
    expect(computeStreak([d("2026-12-12"), d("2026-12-13"), d("2026-12-14")], "2026-12-14")).toBe(3);
  });
  it("keeps a streak alive until a whole day is missed", () => {
    expect(computeStreak([d("2026-12-12"), d("2026-12-13")], "2026-12-14")).toBe(2);
    expect(computeStreak([d("2026-12-11"), d("2026-12-12")], "2026-12-14")).toBe(0);
  });
  it("crosses month and year boundaries and ignores empty days", () => {
    expect(computeStreak([d("2025-12-31"), d("2026-01-01"), d("2026-01-02", 0, 0)], "2026-01-01")).toBe(2);
  });
});

describe("weekProgress", () => {
  it("returns Sunday to Saturday around today", () => {
    const week = weekProgress([d("2026-12-14")], "2026-12-14"); // Monday
    expect(week.map((day) => day.key)[0]).toBe("2026-12-13");
    expect(week[1]).toMatchObject({ isToday: true, read: true });
    expect(week[6]?.isFuture).toBe(true);
  });
});

describe("totals", () => {
  const days = [d("2026-01-02", 1, 10), d("2026-12-13", 4, 100), d("2026-12-14", 5, 200), d("2026-12-20", 9, 900)];
  it("sums a range and ignores future days", () => {
    expect(totalsForRange(days, "week", "2026-12-14")).toEqual({ ayahs: 9, seconds: 300, activeDays: 2 });
    expect(totalsForRange(days, "year", "2026-12-14").ayahs).toBe(10);
    expect(totalsForRange(days, "all", "2026-12-14").ayahs).toBe(10);
  });
  it("finds range starts", () => {
    expect(rangeStart("month", "2026-12-14")).toBe("2026-12-01");
    expect(rangeStart("all", "2026-12-14")).toBeNull();
  });
  it("summarises months of a year", () => {
    const months = monthSummaries(days, 2026);
    expect(months[0]).toMatchObject({ month: 1, ayahs: 1 });
    expect(months[11]).toMatchObject({ month: 12, activeDays: 3 });
  });
});

describe("formatDuration", () => {
  it("formats", () => {
    expect([0, 30, 60, 3900].map(formatDuration)).toEqual(["0m", "<1m", "1m", "1h 5m"]);
  });
});
