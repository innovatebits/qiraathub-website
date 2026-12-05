import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "./features";
import { footerNav, primaryNav, resolveSiteUrl, siteConfig, visibleLinks } from "./site-config";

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
    expect(hrefs).toEqual(["/privacy", "/terms", "/cookies", "/disclaimer", "/about", "/contact"]);
  });
});
