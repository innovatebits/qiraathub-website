import { QURAN_AUDIO_RECITERS } from "@qiraathub/quran-data/audio";
import type { FeatureFlags } from "./features";

export type Credit = Readonly<{
  id: string;
  name: string;
  url: string;
  /** What this work or project supplies to the site. Only things that are actually enabled are listed. */
  provides: readonly string[];
}>;

/**
 * Who to thank, built from the sources recorded in `packages/quran-data` and the bundled fonts. An entry
 * appears only when something it supplies is available under the current feature flags, so the page never
 * credits a source the site is not using. A credit is attribution, not a statement that the source's
 * licence has been cleared; each source's own terms apply (see the content disclaimer).
 */
export function getCredits(features: FeatureFlags): Credit[] {
  const qul: string[] = ["Arabic text (Uthmani Simple)", "Surah names"];
  if (features.translations) qul.push("English translation (Saheeh International edition)");
  if (features.transliteration) qul.push("English transliteration");
  if (features.wordByWord) qul.push("English word-by-word glosses");
  if (features.tafsir) qul.push("Tafsir text (original rights holder not independently verified)");
  if (features.surahHeaders && features.mushafLayout) {
    qul.push("Surah header artwork, created by Naveed Ahmad and Muath Ahmed Ibn-Hassan");
  }

  const credits: Credit[] = [
    { id: "qul", name: "Quranic Universal Library (QUL)", url: "https://qul.tarteel.ai", provides: qul },
  ];

  if (features.translations) {
    credits.push({
      id: "saheeh-international",
      name: "Saheeh International",
      url: "https://qul.tarteel.ai/resources/translation/193",
      provides: ["The English translation of the meanings of the Quran"],
    });
  }

  credits.push({
    id: "quran-com-api",
    name: "Quran.com Content API",
    url: "https://api.quran.com/api/v4/juzs",
    provides: ["Juz boundaries"],
  });

  if (features.audio) {
    credits.push({
      id: "alquran-cloud",
      name: "AlQuran Cloud",
      url: "https://alquran.cloud/cdn",
      provides: [
        "Streamed ayah recitation",
        `Recitations by ${QURAN_AUDIO_RECITERS.map((reciter) => reciter.englishName).join(", ")}`,
      ],
    });
  }

  credits.push(
    features.readerV2
      ? {
          id: "figtree",
          name: "The Figtree Project Authors",
          url: "https://github.com/erikdkennedy/figtree",
          provides: ["The Figtree typeface (SIL Open Font License 1.1)"],
        }
      : {
          id: "barlow",
          name: "The Barlow Project Authors",
          url: "https://github.com/jpt/barlow",
          provides: ["The Barlow Semi Condensed typeface (SIL Open Font License 1.1)"],
        },
  );

  return credits;
}
