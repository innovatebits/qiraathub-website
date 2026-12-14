import type { Metadata } from "next";
import { HomePageContent } from "@/components/home/HomePageContent";
import { HomeV2 } from "@/components/home/HomeV2";
import { featureFlags } from "@/lib/features";
import { defaultOpenGraph } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { getSurahIndex } from "@qiraathub/quran-data/catalog";
import { getFeatureAvailability } from "@/lib/feature-availability";
import { approvedHomeLearningEntry } from "@/lib/home-content";

const homepageDescription =
  getFeatureAvailability().homeLearningPaths && approvedHomeLearningEntry
    ? "Read the Quran in Arabic without an account. Browse Surahs and Juz, or learn at your own pace."
    : "Read the Quran in Arabic without an account. Browse by Surah or Juz.";

export const metadata: Metadata = {
  title: siteConfig.name,
  description: homepageDescription,
  openGraph: {
    ...defaultOpenGraph,
    title: siteConfig.name,
    description: homepageDescription,
  },
};

// The verse of the day changes daily, so refresh the static page at least hourly.
export const revalidate = 3600;

export default function HomePage() {
  if (featureFlags.readerV2) return <HomeV2 />;

  const surahs = getSurahIndex();
  const features = getFeatureAvailability();

  return (
    <HomePageContent
      features={features}
      learningEntry={approvedHomeLearningEntry}
      quickStartSurah={surahs[0]}
      surahs={surahs.slice(0, 3)}
    />
  );
}
