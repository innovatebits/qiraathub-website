/**
 * Client-safe copy of the verse-resource kinds and public shape. The data package itself pulls in the
 * rights schemas, which the reader bundle must not carry, so the browser imports these instead.
 * `verse-resources` in the data package is the source of truth; a test keeps the two in step.
 */
export const VERSE_RESOURCE_KINDS = ["tafsir", "lessons", "reflections", "answers", "hadith", "related"] as const;
export type VerseResourceKind = (typeof VERSE_RESOURCE_KINDS)[number];

export const VERSE_RESOURCE_LABELS: Record<VerseResourceKind, string> = {
  tafsir: "Tafsirs",
  lessons: "Lessons",
  reflections: "Reflections",
  answers: "Answers",
  hadith: "Hadith",
  related: "Related Content",
};

export type PublicVerseResource = {
  kind: VerseResourceKind;
  available: boolean;
  entries: Array<{ sourceName: string; sourceUrl: string; title?: string; body: string; url?: string }>;
};
