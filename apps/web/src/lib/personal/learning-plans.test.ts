import { describe, expect, it } from "vitest";
import { getLearningPlan, learningPlans, planProgress } from "./learning-plans";

describe("learning plans", () => {
  it("has unique, valid slugs", () => {
    const slugs = learningPlans.map((plan) => plan.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]{1,64}$/u);
  });
  it("gives every day of every plan a target and none outside it", () => {
    for (const plan of learningPlans) {
      for (let day = 1; day <= plan.days; day += 1) expect(plan.target(day), `${plan.slug} day ${day}`).not.toBeNull();
      expect(plan.target(0)).toBeNull();
      expect(plan.target(plan.days + 1)).toBeNull();
    }
  });
  it("covers the whole Quran in the 30 day plan", () => {
    const plan = getLearningPlan("quran-in-30-days")!;
    expect(plan.target(1)?.start).toEqual({ surah: 1, ayah: 1 });
    expect(plan.target(30)?.end?.surah).toBe(114);
  });
  it("computes progress", () => {
    const plan = getLearningPlan("quran-in-30-days")!;
    expect(planProgress(plan, 1, false)).toBe(0);
    expect(planProgress(plan, 16, false)).toBe(0.5);
    expect(planProgress(plan, 5, true)).toBe(1);
  });
});
