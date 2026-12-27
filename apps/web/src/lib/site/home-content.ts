export type HomeLearningEntry = {
  href: string;
  label: string;
};

export type HomeLearningIntent = {
  title: string;
  description: string;
};

/**
 * The only learning destination the homepage may promote.
 *
 * Set this when an educator-reviewed, rights-cleared learning journey is released (#61, #82,
 * #85, #94). Until then the learning section and its hero action stay hidden even when
 * `homeLearningPaths` is enabled: the homepage must never link to an unimplemented journey.
 */
export const approvedHomeLearningEntry: HomeLearningEntry | null = null;

/** Entry intents, not a claim that every pathway already exists. */
export const homeLearningIntents: readonly HomeLearningIntent[] = [
  {
    title: "I am new to Arabic",
    description: "Start with letter recognition and the Arabic alphabet.",
  },
  {
    title: "I know the letters",
    description: "Practise joining letters and sounding out words.",
  },
  {
    title: "I can read Arabic",
    description: "Build confidence reading Quranic text.",
  },
  {
    title: "I want meaning support",
    description: "Read alongside a translation when an approved edition is available.",
  },
  {
    title: "I want to go straight to the Quran",
    description: "Open the reader now; learning is always optional.",
  },
] as const;
