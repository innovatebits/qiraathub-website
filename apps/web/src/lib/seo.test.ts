import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "./features";
import { breadcrumbJsonLd, buildSitemapEntries, privateRoutes, serializeJsonLd, twitterFor } from "./seo";

const origin = "https://example.test";

describe("buildSitemapEntries", () => {
  it("lists the reader, every surah and the always-on legal pages", () => {
    const urls = buildSitemapEntries(114, buildFeatureFlags({}), origin).map((entry) => entry.url);
    expect(urls).toContain(`${origin}/`);
    expect(urls).toContain(`${origin}/quran`);
    expect(urls).toContain(`${origin}/juz`);
    expect(urls).toContain(`${origin}/surah/1`);
    expect(urls).toContain(`${origin}/surah/114`);
    expect(urls.filter((url) => /\/surah\/\d+$/u.test(url))).toHaveLength(114);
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

describe("structured data and social cards", () => {
  it("lists surah info pages only when the v2 reader is on", () => {
    const off = buildSitemapEntries(2, buildFeatureFlags({}), origin).map((entry) => entry.url);
    expect(off.some((url) => url.endsWith("/info"))).toBe(false);
    const on = buildSitemapEntries(2, buildFeatureFlags({ readerV2: "true" }), origin).map((entry) => entry.url);
    expect(on).toContain(`${origin}/surah/1/info`);
    expect(on).toContain(`${origin}/surah/2/info`);
  });

  it("builds an ordered breadcrumb list with absolute URLs", () => {
    const data = breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Quran", path: "/quran" }], origin);
    expect(data.itemListElement.map((item) => [item.position, item.item])).toEqual([[1, `${origin}/`], [2, `${origin}/quran`]]);
  });

  it("escapes < so JSON-LD cannot close its script tag", () => {
    expect(serializeJsonLd({ name: "</script><b>" })).not.toContain("<");
  });

  it("mirrors the page title and description in the twitter card", () => {
    expect(twitterFor("T", "D")).toMatchObject({ card: "summary_large_image", title: "T", description: "D" });
  });
});
