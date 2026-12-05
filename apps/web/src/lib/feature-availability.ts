import {
  isQuranContentDisplayPermitted,
  isQuranUsePermitted,
} from "@qiraathub/quran-data";
import { getContentSources } from "@qiraathub/quran-data/reader";
import {
  featureFlags,
  hasEnabledAuthMethod,
  type FeatureFlags,
} from "./features";

export function getFeatureAvailability(
  flags: FeatureFlags = featureFlags,
): FeatureFlags {
  const sources = getContentSources();
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  const canDisplay = (sourceId: string) => {
    const source = sourceById.get(sourceId);
    return (
      source !== undefined &&
      isQuranContentDisplayPermitted(source.rightsReview)
    );
  };
  const canStreamAudio = (sourceId: string) => {
    const source = sourceById.get(sourceId);
    return (
      source !== undefined &&
      isQuranUsePermitted(source.rightsReview, "publicDisplay")
    );
  };
  const audioProviderCleared = canStreamAudio("audio-provider-terms");
  const anyReciterCleared = sources.some(
    (source) =>
      source.id.startsWith("audio-recording-") && canStreamAudio(source.id),
  );
  const offlineResourcesCleared = sources
    .filter((source) => source.kind !== "audio")
    .every((source) =>
      isQuranContentDisplayPermitted(source.rightsReview) &&
      isQuranUsePermitted(source.rightsReview, "offlineCaching"),
    );
  return {
    ...flags,
    translations: flags.translations && canDisplay("saheeh-international"),
    transliteration:
      flags.transliteration && canDisplay("english-transliteration-tajweed"),
    tafsir: flags.tafsir && canDisplay("qul-abridged-explanation"),
    wordByWord: flags.wordByWord && canDisplay("english-word-by-word"),
    surahHeaders: flags.surahHeaders && canDisplay("qul-surah-headers"),
    audio: flags.audio && audioProviderCleared && anyReciterCleared,
    offline: flags.offline && offlineResourcesCleared,
    accountProfile: flags.accountProfile && hasEnabledAuthMethod(flags),
  };
}
