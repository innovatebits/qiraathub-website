import { getStreamableQuranAudioReciters } from "@qiraathub/quran-data/audio";
import { analyticsEnabled } from "./analytics-env";
import { featureFlags, type FeatureFlag } from "./features";
import { siteConfig } from "./site-config";

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  /** Item is shown only when ALL listed flags are enabled. */
  requires?: readonly FeatureFlag[];
  /** Optional in-site link appended to the answer. */
  link?: { href: string; label: string; requires?: readonly FeatureFlag[] };
};

const reciterNames = getStreamableQuranAudioReciters()
  .map((reciter) => reciter.englishName)
  .join(", ");

/**
 * Answers describe current behaviour and must stay consistent with docs/product-scope.md,
 * docs/CONTENT_RIGHTS_REVIEW.md and the legal pages. Do not add claims about content rights, pricing or
 * features that are not implemented.
 */
export const faqItems: readonly FaqItem[] = [
  {
    id: "account-required",
    question: "Do I need an account to read the Quran?",
    answer: `No. You can read the complete Quran, browse by surah and juz, and use the reading tools on ${siteConfig.name} without signing in.`,
  },
  {
    id: "account-benefits",
    question: "What does an account add?",
    answer:
      "An account lets you save bookmarks and notes, keep your reading position and sync your reader preferences across devices. It never unlocks the Quran itself.",
    requires: ["accountProfile"],
  },
  {
    id: "offline",
    question: "Does it work offline?",
    answer:
      "Pages you have already opened are saved on your device so you can read them again without a connection. Audio streaming needs an internet connection. Saving bookmarks and notes requires signing in.",
    requires: ["offline"],
  },
  {
    id: "translations",
    question: "Which translation, transliteration and study resources are shown?",
    answer:
      "The reader shows the Saheeh International English translation and an English transliteration beside the Arabic text, with optional tafsir and word-by-word glosses. Each resource lists its source and edition under “Sources and rights information” on the reader pages. You can hide translation and transliteration in Reading settings.",
    requires: ["translations"],
  },
  {
    id: "audio",
    question: "Which reciters are available?",
    answer: `Recitation is streamed from a third-party provider. Current reciters: ${reciterNames}. Availability depends on that provider.`,
    requires: ["audio"],
  },
  {
    id: "accuracy",
    question: "How accurate is the text?",
    answer:
      "The Arabic text comes from a recorded source and edition and is not generated or changed by us, and it is structurally checked. Errors can still occur. Please verify against a trusted printed mushaf, and tell us if you spot a mistake.",
    link: { href: "/contact", label: "Report an error", requires: ["pageContact"] },
  },
  {
    id: "rights",
    question: "Are the translations and recitations licensed?",
    answer:
      "Their rights review is currently recorded as unreviewed, so no clearance is claimed. We show each resource's source and attribution and will update this as reviews are completed.",
    link: { href: "/disclaimer", label: "Read the content disclaimer" },
  },
  {
    id: "data",
    question: "What personal data do you collect?",
    answer:
      `Reading as a guest stores only preferences on your own device. If you sign in we handle your email, profile and the bookmarks, notes and progress you save. ${analyticsEnabled ? "We use cookieless analytics on public pages and no advertising trackers." : "We do not use analytics or advertising trackers at present."}`,
    link: { href: "/privacy", label: "Read the Privacy Policy" },
  },
  {
    id: "delete-account",
    question: "Can I delete my account or export my data?",
    answer:
      "Yes. On the Account page you can download your profile, bookmarks, notes and reading position as a JSON file, and permanently delete your account and that data. Deleting cannot be undone.",
    requires: ["accountProfile"],
  },
  {
    id: "language",
    question: "Which languages does the site support?",
    answer: "The interface is currently in English, with the Quran in Arabic. Additional languages are not yet available.",
  },
];

export function getFaqItems(flags: Record<FeatureFlag, boolean> = featureFlags): FaqItem[] {
  return faqItems.filter((item) => !item.requires || item.requires.every((flag) => flags[flag]));
}

export function getFaqLink(item: FaqItem, flags: Record<FeatureFlag, boolean> = featureFlags) {
  if (!item.link) return undefined;
  const required = item.link.requires;
  return !required || required.every((flag) => flags[flag]) ? item.link : undefined;
}
