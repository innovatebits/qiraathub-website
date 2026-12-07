import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "./features";
import { buildSitemapEntries, privateRoutes } from "./seo";

const origin = "https://example.test";

describe("buildSitemapEntries", () => {
  it("lists the reader, every surah and the always-on legal pages", () => {
    const urls = buildSitemapEntries(114, buildFeatureFlags({}), origin).map((entry) => entry.url);
    expect(urls).toContain(`${origin}/`);
    expect(urls).toContain(`${origin}/quran`);
    expect(urls).toContain(`${origin}/juz`);
    expect(urls).toContain(`${origin}/surah/1`);
    expect(urls).toContain(`${origin}/surah/114`);
    expect(urls.filter((url) => url.includes("/surah/"))).toHaveLength(114);
    for (const path of ["/privacy", "/terms", "/cookies", "/disclaimer"]) expect(urls).toContain(`${origin}${path}`);
  });

  it("omits disabled informational pages and includes them once enabled", () => {
    const off = buildSitemapEntries(1, buildFeatureFlags({}), origin).map((entry) => entry.url);
    expect(off).not.toContain(`${origin}/contact`);
    const on = buildSitemapEntries(1, buildFeatureFlags({ pageContact: "true" }), origin).map((entry) => entry.url);
    expect(on).toContain(`${origin}/contact`);
  });

  it("never advertises private routes", () => {
    const urls = buildSitemapEntries(114, buildFeatureFlags({ pageAbout: "true" }), origin).map((entry) => entry.url);
    for (const route of privateRoutes) {
      expect(urls.some((url) => url.startsWith(`${origin}${route}`))).toBe(false);
    }
  });
});

describe("Juz and sitemap shape", () => {
  it("lists /juz once and never advertises per-Juz URLs (Juz open the surah reader, not their own page)", () => {
    const urls = buildSitemapEntries(114, buildFeatureFlags({}), origin).map((entry) => entry.url);
    expect(urls.filter((url) => url === `${origin}/juz`)).toHaveLength(1);
    expect(urls.some((url) => url.includes("/juz/"))).toBe(false);
  });

  it("has no duplicate URLs and every URL is on the configured origin", () => {
    const urls = buildSitemapEntries(114, buildFeatureFlags({ pageAbout: "true", pageFaq: "true" }), origin).map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every((url) => url.startsWith(`${origin}/`) || url === origin)).toBe(true);
  });
});
