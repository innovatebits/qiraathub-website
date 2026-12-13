import type { FeatureFlags } from "./features";
import { hasEnabledAuthMethod } from "./features";

export type HelpTopic = Readonly<{
  id: string;
  title: string;
  steps: readonly string[];
}>;

/**
 * Help topics for what is switched on today. A topic appears only when the feature it explains is
 * available, so Help never describes a button the reader cannot see.
 */
export function getHelpTopics(features: FeatureFlags): HelpTopic[] {
  const topics: HelpTopic[] = [
    {
      id: "reading",
      title: "Reading the Quran",
      steps: [
        "Open Quran from the menu to choose a surah, or Browse by Juz to start from a juz.",
        ...(features.readerV2
          ? ["The Quran page also has tabs for Surah, Juz and Revelation order."]
          : []),
        "Use the Jump to ayah menu on a surah page to go straight to a verse.",
        ...(features.mushafLayout
          ? ["Switch between Verse by Verse and Reading using the tabs at the top of the surah."]
          : []),
        ...(features.readerV2
          ? [
              "Open the ··· menu on a verse to open its own page or copy a link to it.",
              "On a verse page, use the arrows at the bottom to move to the previous or next verse.",
            ]
          : []),
      ],
    },
  ];

  if (features.audio) {
    topics.push({
      id: "listening",
      title: "Listening",
      steps: [
        "Press the play button on a verse, or Listen at the top of a surah, to start the recitation.",
        "Playback moves on to the next ayah when one ends. Turn on Repeat ayah under Playback options to stay on one.",
        "Choose a reciter and speed under Playback options.",
        "Audio streams from an outside provider, so it needs an internet connection.",
      ],
    });
  }

  if (features.search) {
    topics.push({
      id: "searching",
      title: "Searching",
      steps: [
        "Use the search icon in the header, or open the Search page.",
        "You can search surah names and Arabic text" +
          (features.translations || features.transliteration ? ", and the available translation or transliteration." : "."),
      ],
    });
  }

  if (features.readerPreferences) {
    topics.push({
      id: "settings",
      title: "Text, translation and theme",
      steps: [
        "Open the Reading settings button in the header to change the Arabic text size" +
          (features.translations ? ", the translation" : "") +
          ".",
        ...(features.readerV2 ? ["Choose light, dark or match-device under the Theme tab."] : []),
        "These choices are kept on your device.",
      ],
    });
  }

  if (features.readerV2) {
    topics.push({
      id: "place",
      title: "Your place and daily goal",
      steps: [
        "The home page shows Continue reading, which returns you to where you stopped.",
        "Pick a daily goal on the home page to see how many ayahs you opened today and a streak of days the goal was met.",
        "Both are saved in this browser only and are not sent to us. Clearing your browser data removes them.",
      ],
    });
  }

  if (hasEnabledAuthMethod(features) && (features.bookmarks || features.notes || features.readingProgress)) {
    topics.push({
      id: "account",
      title: "Your account",
      steps: [
        "Sign in to save " +
          [features.bookmarks && "bookmarks", features.notes && "notes", features.readingProgress && "reading progress"]
            .filter(Boolean)
            .join(", ") +
          ".",
        "From your account page you can download a copy of your data or delete your account.",
      ],
    });
  }

  if (features.offline) {
    topics.push({
      id: "offline",
      title: "Reading offline",
      steps: ["Pages you have already opened can be read without a connection. Audio and search results that need the network will not load."],
    });
  }

  return topics;
}
