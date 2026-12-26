import { describe, expect, it } from "vitest";
import {
  dateKey,
  EMPTY_GOAL,
  goalProgress,
  parseReadingGoal,
  previousDateKey,
  recordAyah,
  setGoalTarget,
} from "./reading-goal";

const ref = (ayah: number, surah = 1) => ({ surah, ayah });

describe("reading goal", () => {
  it("counts each ayah once per day", () => {
    let state = setGoalTarget(EMPTY_GOAL, 5);
    state = recordAyah(state, ref(1), "2026-01-10");
    const again = recordAyah(state, ref(1), "2026-01-10");
    expect(again).toBe(state);
    state = recordAyah(state, ref(2), "2026-01-10");
    expect(goalProgress(state, "2026-01-10")).toEqual({ count: 2, met: false, streak: 0 });
  });

  it("starts a new count on a new day", () => {
    let state = recordAyah(setGoalTarget(EMPTY_GOAL, 5), ref(1), "2026-01-10");
    state = recordAyah(state, ref(1), "2026-01-11");
    expect(goalProgress(state, "2026-01-11").count).toBe(1);
    expect(goalProgress(state, "2026-01-12").count).toBe(0);
  });

  it("meets the goal once, and builds a streak across consecutive days only", () => {
    let state = setGoalTarget(EMPTY_GOAL, 5);
    for (let i = 1; i <= 6; i++) state = recordAyah(state, ref(i), "2026-01-10");
    expect(state.streak).toBe(1);
    for (let i = 1; i <= 5; i++) state = recordAyah(state, ref(i), "2026-01-11");
    expect(goalProgress(state, "2026-01-11")).toEqual({ count: 5, met: true, streak: 2 });
    for (let i = 1; i <= 5; i++) state = recordAyah(state, ref(i), "2026-01-14");
    expect(state.streak).toBe(1);
  });

  it("shows no streak once a day has been missed", () => {
    let state = setGoalTarget(EMPTY_GOAL, 5);
    for (let i = 1; i <= 5; i++) state = recordAyah(state, ref(i), "2026-01-10");
    expect(goalProgress(state, "2026-01-11").streak).toBe(1);
    expect(goalProgress(state, "2026-01-12").streak).toBe(0);
  });

  it("counts opened ayahs but never meets a goal that is not set", () => {
    const state = recordAyah(EMPTY_GOAL, ref(1), "2026-01-10");
    expect(goalProgress(state, "2026-01-10")).toEqual({ count: 1, met: false, streak: 0 });
  });

  it("only accepts the offered targets", () => {
    expect(setGoalTarget(EMPTY_GOAL, 7).target).toBeNull();
    expect(setGoalTarget(EMPTY_GOAL, 10).target).toBe(10);
    expect(setGoalTarget(setGoalTarget(EMPTY_GOAL, 10), null).target).toBeNull();
  });

  it("handles month and year boundaries and local date keys", () => {
    expect(previousDateKey("2026-03-01")).toBe("2026-02-28");
    expect(previousDateKey("2026-01-01")).toBe("2025-12-31");
    expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("parses stored data defensively", () => {
    expect(parseReadingGoal(null)).toEqual(EMPTY_GOAL);
    expect(parseReadingGoal("not json")).toEqual(EMPTY_GOAL);
    const parsed = parseReadingGoal(
      JSON.stringify({ target: 99, date: "bad", ayahs: ["1:1", 5, "x"], streak: -3, lastMetDate: "2026-01-01" }),
    );
    expect(parsed).toEqual({ target: null, date: "", ayahs: ["1:1"], streak: 0, lastMetDate: "2026-01-01" });
  });
});
