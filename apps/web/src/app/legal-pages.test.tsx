import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import CookiesPage from "./cookies/page";
import DisclaimerPage from "./disclaimer/page";
import PrivacyPage from "./privacy/page";
import TermsPage from "./terms/page";

describe("legal pages", () => {
  const pages = [
    ["Privacy Policy", PrivacyPage],
    ["Terms of Use", TermsPage],
    ["Cookies and Storage Notice", CookiesPage],
    ["Content Disclaimer", DisclaimerPage],
  ] as const;

  it.each(pages)("renders %s with a heading, date and draft notice", (heading, Page) => {
    const markup = renderToStaticMarkup(createElement(Page));
    expect(markup).toContain(`>${heading}</h1>`);
    expect(markup).toContain("Last updated:");
    expect(markup).toContain("Draft pending legal review");
  });

  it("describes self-service export and deletion, and does not promise analytics", () => {
    const privacy = renderToStaticMarkup(createElement(PrivacyPage));
    expect(privacy).toContain("download a copy");
    expect(privacy).toContain("cannot be undone");
    expect(privacy).toContain("do not currently use analytics");
  });

  it("states the device-only storage used by the redesigned reader when it is on", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_READER_V2", "true");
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
