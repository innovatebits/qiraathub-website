import type { Metadata } from "next";
import { HomePageContent } from "@/components/home/HomePageContent";
import { defaultOpenGraph } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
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

export default function HomePage() {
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
