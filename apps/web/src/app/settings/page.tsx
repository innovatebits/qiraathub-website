import type { Metadata } from "next";
import { noIndex } from "@/lib/site/seo";
import { ReaderSettings } from "@/components/quran/ReaderSettings";
import { featureFlags } from "@/lib/features/features";
import { getFeatureAvailability } from "@/lib/features/feature-availability";
import { getTranslationLibrary } from "@qiraathub/quran-data/translation-library";

export const metadata: Metadata = {
  robots: noIndex,
  title: "Reading settings",
  description: "Choose available Quran reading layout, translation and transliteration preferences.",
};

export default function SettingsPage() {
  const features = getFeatureAvailability();

  return (
    <main id="main-content" className="mx-auto min-h-[60vh] max-w-4xl px-5 pb-16 pt-6 sm:px-8">
      {featureFlags.readerPreferences ? (
        <ReaderSettings
          features={features}
          translations={
            featureFlags.translations
              ? getTranslationLibrary().map(({ id, name, language }) => ({ id, name, language }))
              : []
          }
        />
      ) : null}
    </main>
  );
}