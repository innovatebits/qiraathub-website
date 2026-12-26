import { getJuzByNumber } from "@qiraathub/quran-data/juz";

export type AyahRef = Readonly<{ surah: number; ayah: number }>;
export type PlanDayTarget = Readonly<{ start: AyahRef; end: AyahRef | null }>;

export type LearningPlan = Readonly<{
  slug: string;
  title: string;
  description: string;
  days: number;
  /** Target for a 1-based day, or null when out of range. */
  target: (day: number) => PlanDayTarget | null;
}>;

function juzTarget(first: number, last: number): PlanDayTarget | null {
  const start = getJuzByNumber(first);
  const end = getJuzByNumber(last);
  return start && end ? { start: start.start, end: end.end } : null;
}

const FEATURED_SURAHS = [36, 55, 56, 67, 18, 32, 78] as const;

/**
 * The plan catalogue. It is authored here from the Quran's own structure (juz boundaries and surah numbers), so it
 * carries no third-party content. Enrolments store only the slug.
 */
export const learningPlans: readonly LearningPlan[] = [
  {
    slug: "quran-in-30-days",
    title: "Read the Quran in 30 days",
    description: "One juz a day. Finish the whole Quran in a month.",
    days: 30,
    target: (day) => (day >= 1 && day <= 30 ? juzTarget(day, day) : null),
  },
  {
    slug: "quran-in-15-days",
    title: "Read the Quran in 15 days",
    description: "Two juz a day for a steady, focused fortnight.",
    days: 15,
    target: (day) => (day >= 1 && day <= 15 ? juzTarget(day * 2 - 1, day * 2) : null),
  },
  {
    slug: "essential-surahs-7-days",
    title: "Seven well-known surahs in a week",
    description: "Ya-Sin, Ar-Rahman, Al-Waqi'ah, Al-Mulk, Al-Kahf, As-Sajdah and An-Naba, one a day.",
    days: 7,
    target: (day) => {
      const surah = FEATURED_SURAHS[day - 1];
      return surah ? { start: { surah, ayah: 1 }, end: null } : null;
    },
  },
];

export function getLearningPlan(slug: string): LearningPlan | undefined {
  return learningPlans.find((plan) => plan.slug === slug);
}

/** Progress 0-1 for an enrolment. `currentDay` is the next day to read; a completed plan is 1. */
export function planProgress(plan: LearningPlan, currentDay: number, completed: boolean): number {
  if (completed) return 1;
  return Math.max(0, Math.min(1, (currentDay - 1) / plan.days));
}
