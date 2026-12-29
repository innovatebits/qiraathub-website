import { describe, expect, it } from "vitest";
import manifest from "../../app/manifest";
import { buildFeatureFlags, featureFlags, type FeatureFlag } from "../features/features";
import { defaultOpenGraph } from "./seo";
import { accountNav, buildContactEmail, footerNav, primaryNav, resolveSiteUrl, siteConfig, siteDomain, visibleLinks } from "./site-config";

describe("site identity", () => {
  it("exposes one typed identity model and derives the canonical domain", () => {
    expect(siteConfig.name).toBeTruthy();
    expect(siteConfig.shortName).toBeTruthy();
    expect(siteConfig.compactName).toBeTruthy();
    expect(siteConfig.tagline).toBe("Read and learn the Quran");
    expect(siteDomain).toBe(new URL(siteConfig.defaultUrl).hostname);
  });

  it("derives purpose-specific contact emails from the canonical domain", () => {
    expect(buildContactEmail("support")).toBe(`support@${siteDomain}`);
    expect(buildContactEmail("privacy", "example.org")).toBe("privacy@example.org");
    expect(() => buildContactEmail("")).toThrow();
    expect(() => buildContactEmail("hello@example.org")).toThrow();
  });

  it("drives PWA manifest and Open Graph defaults from central config", () => {
    const pwaManifest = manifest();
    expect(pwaManifest.name).toBe(siteConfig.name);
    expect(pwaManifest.short_name).toBe(siteConfig.shortName);
    expect(pwaManifest.description).toBe(siteConfig.shortDescription);
    expect(pwaManifest.id).toBe(siteConfig.appId);
    expect(pwaManifest.lang).toBe(siteConfig.locale);

    expect(defaultOpenGraph.siteName).toBe(siteConfig.name);
    expect(defaultOpenGraph.locale).toBe(siteConfig.ogLocale);
  });
});

describe("resolveSiteUrl", () => {
  it("falls back to the default for unset or invalid values", () => {
    expect(resolveSiteUrl(undefined)).toBe(siteConfig.defaultUrl);
    expect(resolveSiteUrl("not a url")).toBe(siteConfig.defaultUrl);
    expect(resolveSiteUrl("javascript:alert(1)")).toBe(siteConfig.defaultUrl);
  });

  it("returns the origin without a path or trailing slash", () => {
    expect(resolveSiteUrl("https://qiraathub.app/")).toBe("https://qiraathub.app");
    expect(resolveSiteUrl("http://localhost:3000/some/path")).toBe("http://localhost:3000");
  });
});

describe("navigation visibility", () => {
  it("always keeps core reading routes", () => {
    const flags = buildFeatureFlags({
      search: "false",
      bookmarks: "false",
      notes: "false",
      readerPreferences: "false",
      accountProfile: "false",
      readingProgress: "false",
    });
    const hrefs = visibleLinks(primaryNav, flags).map((link) => link.href);
    expect(hrefs).toEqual(["/quran", "/juz"]);
  });

  it("shows bookmarks when either bookmarks or notes is enabled", () => {
    const onlyNotes = buildFeatureFlags({ bookmarks: "false", notes: "true" });
    expect(visibleLinks(primaryNav, onlyNotes).map((l) => l.href)).toContain("/bookmarks");
    const neither = buildFeatureFlags({ bookmarks: "false", notes: "false" });
    expect(visibleLinks(primaryNav, neither).map((l) => l.href)).not.toContain("/bookmarks");
  });

  it("always shows legal pages and hides informational pages by default", () => {
    const hrefs = visibleLinks(footerNav, buildFeatureFlags({})).map((l) => l.href);
    expect(hrefs).toEqual(["/privacy", "/terms", "/cookies", "/disclaimer"]);
  });

  it("adds informational pages only when their flags are on", () => {
    const hrefs = visibleLinks(footerNav, buildFeatureFlags({ pageAbout: "true", pageContact: "1" })).map(
      (l) => l.href,
    );
    expect(hrefs).toEqual([
      "/privacy",
      "/terms",
      "/cookies",
      "/disclaimer",
      "/about",
      "/about/sources-and-attributions",
      "/contact",
      "/feedback",
    ]);
  });

  it("shows Help only when its own flag is on", () => {
    const hrefs = (flags: Record<string, string>) => visibleLinks(footerNav, buildFeatureFlags(flags)).map((l) => l.href);
    expect(hrefs({})).not.toContain("/help");
    expect(hrefs({ pageHelp: "true" })).toContain("/help");
    expect(hrefs({ pageFaq: "true" })).not.toContain("/help");
  });
});

describe("accountNav", () => {
  const flags = (on: string[]) => Object.fromEntries(Object.keys(featureFlags).map((k) => [k, on.includes(k)])) as Record<FeatureFlag, boolean>;

  it("shows nothing when no account feature is on", () => {
    expect(visibleLinks(accountNav, flags([]))).toEqual([]);
  });

  it("shows each link only when its flag is on", () => {
    expect(visibleLinks(accountNav, flags(["accountHub"])).map((l) => l.href)).toEqual(["/profile", "/my-quran"]);
    expect(visibleLinks(accountNav, flags(["accountHub", "readingHistory", "learningPlans"])).map((l) => l.href)).toEqual([
      "/profile",
      "/my-quran",
      "/reading-history",
      "/learning-plans",
    ]);
  });
});
