import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "../../lib/features";
import { footerNav, primaryNav, visibleLinks } from "../../lib/site-config";
import { ReaderPreferencesProvider } from "../quran/ReaderPreferences";
import { BACK_TO_TOP_THRESHOLD, shouldShowBackToTop } from "./BackToTop";
import { ExploreMenu } from "./ExploreMenu";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

describe("BackToTop", () => {
  it("stays hidden at the top of the page and appears past the scroll threshold", () => {
    expect(shouldShowBackToTop(0)).toBe(false);
    expect(shouldShowBackToTop(BACK_TO_TOP_THRESHOLD)).toBe(false);
    expect(shouldShowBackToTop(BACK_TO_TOP_THRESHOLD + 1)).toBe(true);
    expect(shouldShowBackToTop(2000)).toBe(true);
  });
});

describe("SiteHeader", () => {
  it("renders the brand and core reading links", () => {
    const markup = renderToStaticMarkup(createElement(SiteHeader, { links: visibleLinks(primaryNav, buildFeatureFlags({})) }));
    expect(markup).toContain('aria-label="Qiraat Hub home"');
    expect(markup).toContain('href="/quran"');
    expect(markup).toContain('href="/juz"');
  });

  it("omits links whose features are disabled", () => {
    const flags = buildFeatureFlags({ search: "false", bookmarks: "false", notes: "false" });
    const markup = renderToStaticMarkup(createElement(SiteHeader, { links: visibleLinks(primaryNav, flags) }));
    expect(markup).not.toContain('href="/search"');
    expect(markup).not.toContain('href="/bookmarks"');
    expect(markup).toContain('href="/quran"');
  });
});

describe("SiteFooter", () => {
  it("always links to the legal pages", () => {
    const markup = renderToStaticMarkup(
      createElement(SiteFooter, { links: visibleLinks(footerNav, buildFeatureFlags({})), year: 2026 }),
    );
    expect(markup).toContain("© 2026 Qiraat Hub");
    for (const href of ["/privacy", "/terms", "/cookies", "/disclaimer"]) expect(markup).toContain(`href="${href}"`);
    expect(markup).not.toContain('href="/about"');
  });

  it("adds only enabled informational pages", () => {
    const flags = buildFeatureFlags({ pageAbout: "true", pageContact: "true" });
    const markup = renderToStaticMarkup(createElement(SiteFooter, { links: visibleLinks(footerNav, flags), year: 2026 }));
    expect(markup).toContain('href="/about"');
    expect(markup).toContain('href="/contact"');
    expect(markup).not.toContain('href="/sponsor"');
  });
});

describe("SiteFooter quran variant", () => {
  it("groups links into labelled Explore and About columns with a copyright line", () => {
    const flags = buildFeatureFlags({ pageAbout: "true" });
    const markup = renderToStaticMarkup(
      createElement(SiteFooter, {
        links: visibleLinks(footerNav, flags),
        exploreLinks: visibleLinks(primaryNav, flags),
        variant: "quran",
        year: 2026,
      }),
    );
    expect(markup).toContain("site-footer--quran");
    expect(markup).toContain('aria-labelledby="qf-explore"');
    expect(markup).toContain('href="/quran"');
    expect(markup).toContain('href="/privacy"');
    expect(markup).toContain('href="/about"');
    expect(markup).toContain("© 2026");
  });

  it("omits a column when it has no links", () => {
    const markup = renderToStaticMarkup(createElement(SiteFooter, { links: [], exploreLinks: [], variant: "quran", year: 2026 }));
    expect(markup).not.toContain("<nav");
  });
});

describe("SiteHeader quran variant", () => {
  const flags = buildFeatureFlags({ search: "true", readerPreferences: "true" });
  const markup = renderToStaticMarkup(
    createElement(
      ReaderPreferencesProvider,
      null,
      createElement(SiteHeader, { links: visibleLinks(primaryNav, flags), variant: "quran" }),
    ),
  );

  it("renders the compact bar with search and settings icon links", () => {
    expect(markup).toContain("site-header--quran");
    expect(markup).toContain('aria-label="Search"');
    expect(markup).toContain('aria-label="Reading settings"');
  });

  it("moves navigation into a labelled dialog drawer instead of an inline bar", () => {
    expect(markup).toContain('aria-label="Open navigation menu"');
    expect(markup).toContain("<dialog");
    expect(markup).not.toContain('aria-label="Main navigation"');
    expect(markup).toContain('href="/quran"');
    expect(markup).toContain('href="/privacy"');
  });

  it("omits the search icon when search is disabled", () => {
    const off = renderToStaticMarkup(
      createElement(SiteHeader, { links: visibleLinks(primaryNav, buildFeatureFlags({})), variant: "quran" }),
    );
    expect(off).not.toContain('aria-label="Search"');
  });
});

describe("SiteHeader search dialog", () => {
  it("keeps Search a real link to /search and adds a labelled dialog when search is on", () => {
    const flags = buildFeatureFlags({ search: "true" });
    const markup = renderToStaticMarkup(
      createElement(
        ReaderPreferencesProvider,
        null,
        createElement(SiteHeader, { links: visibleLinks(primaryNav, flags), variant: "quran" }),
      ),
    );
    expect(markup).toContain('aria-label="Search" class="qh-icon-button" href="/search"');
    expect(markup).toContain('aria-label="Search the Quran"');
    expect(markup).toContain('name="q"');
  });
});

describe("ExploreMenu", () => {
  it("is a collapsed disclosure, not an ARIA menu", () => {
    const markup = renderToStaticMarkup(
      createElement(ExploreMenu, { links: [{ label: "Quran", href: "/quran" }] }),
    );
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain("role=\"menu");
    expect(markup).not.toContain("aria-haspopup");
    expect(markup).not.toContain('href="/quran"');
  });

  it("renders nothing without links", () => {
    expect(renderToStaticMarkup(createElement(ExploreMenu, { links: [] }))).toBe("");
  });
});
