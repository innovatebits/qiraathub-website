import type { Metadata } from "next";
import { HomeV2 } from "@/components/home/HomeV2";
import { defaultOpenGraph } from "@/lib/site/seo";
import { siteConfig } from "@/lib/site/site-config";
import { getFeatureAvailability } from "@/lib/features/feature-availability";
import { approvedHomeLearningEntry } from "@/lib/site/home-content";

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

// The verse of the day changes daily. The Cloudflare build serves prerendered pages from a read-only cache that
// cannot revalidate (open-next.config.ts), so this page must render per request to stay current.
export const dynamic = "force-dynamic";

export default function HomePage() {
  return <HomeV2 />;
}
