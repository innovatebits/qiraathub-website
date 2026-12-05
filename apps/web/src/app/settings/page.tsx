import type { Metadata } from "next";
import { noIndex } from "@/lib/seo";
import { ContentSources } from "@/components/quran/ContentSources";
import { ReaderSettings } from "@/components/quran/ReaderSettings";
import { featureFlags } from "@/lib/features";
import { getFeatureAvailability } from "@/lib/feature-availability";

export const metadata: Metadata = {
  robots: noIndex,
  title: "Reading settings",
  description: "Choose available Quran reading layout, translation and transliteration preferences.",
};

export default function SettingsPage() {
  const features = getFeatureAvailability();

  return (
    <main id="main-content" className="mx-auto min-h-[60vh] max-w-4xl px-5 pb-16 pt-6 sm:px-8">
      {featureFlags.readerPreferences ? <ReaderSettings features={features} /> : null}
      <div className="mt-10">
        <ContentSources />
      </div>
    </main>
  );
}