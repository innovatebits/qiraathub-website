import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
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

  it("credits the recorded third-party sources", () => {
    const disclaimer = renderToStaticMarkup(createElement(DisclaimerPage));
    expect(disclaimer).toContain("Source attribution");
    expect(disclaimer).toContain("Quranic Universal Library");
  });
});
