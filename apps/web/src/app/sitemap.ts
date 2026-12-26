import type { MetadataRoute } from "next";
import { getSurahIndex } from "@qiraathub/quran-data/catalog";
import { buildSitemapEntries } from "@/lib/site/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemapEntries(getSurahIndex().length);
}
