import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import CookiesPage from "./cookies/page";
import DisclaimerPage from "./disclaimer/page";
import PrivacyPage from "./privacy/page";
import TermsPage from "./terms/page";
import { legalConfig } from "../lib/legal-config";

describe("legal pages", () => {
  const pages = [
    ["Privacy Policy", PrivacyPage],
    ["Terms of Use", TermsPage],
    ["Cookies and Storage Notice", CookiesPage],
    ["Content Disclaimer", DisclaimerPage],
  ] as const;

  it.each(pages)("renders %s with a heading and date, and no draft notice or placeholder", (heading, Page) => {
    const markup = renderToStaticMarkup(createElement(Page));
    expect(markup).toContain(`>${heading}</h1>`);
    expect(markup).toContain("Last updated:");
    expect(markup).not.toMatch(/draft|pending legal review|to be confirmed|legal review/iu);
    expect(markup).not.toMatch(/\[[A-Z][^\]]*\]/u);
  });

  it("uses one operator, one jurisdiction and the same contact addresses throughout", () => {
    const privacy = renderToStaticMarkup(createElement(PrivacyPage));
    const terms = renderToStaticMarkup(createElement(TermsPage));
    expect(privacy).toContain(legalConfig.entityName.replace(/\(/gu, "(").replace(/&/gu, "&amp;"));
    expect(terms).toContain(legalConfig.entityName);
    for (const markup of [privacy, terms]) {
      expect(markup).toContain(`laws of ${legalConfig.jurisdiction}`);
    }
    expect(privacy).toContain(legalConfig.privacyEmail);
    expect(terms).toContain(legalConfig.generalEmail);
  });

  it("cross-links the four pages", () => {
    const html = (Page: (typeof pages)[number][1]) => renderToStaticMarkup(createElement(Page));
    expect(html(PrivacyPage)).toContain('href="/cookies"');
    expect(html(PrivacyPage)).toContain('href="/terms"');
    expect(html(TermsPage)).toContain('href="/privacy"');
    expect(html(TermsPage)).toContain('href="/disclaimer"');
    expect(html(CookiesPage)).toContain('href="/privacy"');
    expect(html(DisclaimerPage)).toContain('href="/terms"');
  });

  it("does not describe accounts, sync or offline caching as live while they are off", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_TEST_FEATURES",
      "-authEmailPassword,-authEmailOtp,-authMagicLink,-authPasswordReset,-authGoogle,-authMicrosoft,-authFacebook,-bookmarks,-notes,-readingProgress,-readerPreferences,-accountProfile,-accountHub,-readingHistory,-learningPlans,-offline",
    );
    vi.resetModules();
    const privacy = renderToStaticMarkup(createElement((await import("./privacy/page")).default));
    const cookies = renderToStaticMarkup(createElement((await import("./cookies/page")).default));
    const terms = renderToStaticMarkup(createElement((await import("./terms/page")).default));
    vi.unstubAllEnvs();
    vi.resetModules();
    expect(privacy).not.toContain("If you create an account");
    expect(privacy).toContain("Accounts and saved personal data are not currently offered");
    expect(cookies).not.toContain("Sign-in session");
    expect(cookies).toContain("do not currently set any cookies of our own");
    expect(terms).not.toContain("Your account");
  });

  it("does not promise analytics, and describes export and deletion when accounts are on", async () => {
    const off = renderToStaticMarkup(createElement(PrivacyPage));
    expect(off).toContain("do not currently use analytics");

    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "authEmailOtp,bookmarks,notes,accountProfile");
    vi.resetModules();
    const privacy = renderToStaticMarkup(createElement((await import("./privacy/page")).default));
    const cookies = renderToStaticMarkup(createElement((await import("./cookies/page")).default));
    const terms = renderToStaticMarkup(createElement((await import("./terms/page")).default));
    vi.unstubAllEnvs();
    vi.resetModules();
    expect(privacy).toContain("download a copy");
    expect(privacy).toContain("cannot be undone");
    expect(privacy).toContain("notes you write");
    expect(cookies).toContain("Sign-in session");
    expect(terms).toContain("Your account and notes");
  });

  it("states the device-only storage used by the redesigned reader when it is on", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "readerV2");
    vi.resetModules();
    const cookies = renderToStaticMarkup(createElement((await import("./cookies/page")).default));
    const privacy = renderToStaticMarkup(createElement((await import("./privacy/page")).default));
    vi.unstubAllEnvs();
    vi.resetModules();
    expect(cookies).toContain("last reading position and daily goal");
    expect(cookies).toContain("never sent to us");
    expect(privacy).toContain("optional daily goal");
  });

  it("credits the recorded third-party sources", () => {
    const disclaimer = renderToStaticMarkup(createElement(DisclaimerPage));
    expect(disclaimer).toContain("Source attribution");
    expect(disclaimer).toContain("Quranic Universal Library");
  });
});
