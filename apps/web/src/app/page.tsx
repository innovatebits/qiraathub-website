import type { Metadata } from "next";
import { HomePageContent } from "@/components/home/HomePageContent";
import { defaultOpenGraph } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { getFeatureAvailability } from "@/lib/feature-availability";
import { approvedHomeLearningEntry } from "@/lib/home-content";

export const metadata: Metadata = {
  title: siteConfig.name,
  description:
    getFeatureAvailability().homeLearningPaths && approvedHomeLearningEntry
      ? "Read the Quran without an account and learn at your own pace."
      : "Read the Quran without an account.",
  openGraph: {
    ...defaultOpenGraph,
    title: siteConfig.name,
    description: siteConfig.shortDescription,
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
