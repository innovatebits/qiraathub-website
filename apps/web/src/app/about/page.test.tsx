import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ flags: {} as Record<string, boolean> }));

vi.mock("@/lib/features/features", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/features/features")>()),
  isFeatureEnabled: (flag: string) => state.flags[flag] === true,
}));
vi.mock("@/lib/features/feature-availability", async () => {
  const { buildFeatureFlags } = await import("@/lib/features/features");
  return { getFeatureAvailability: () => buildFeatureFlags({ audio: "true", translations: "true" }) };
});
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import AboutPage from "./page";

describe("about page", () => {
  beforeEach(() => {
    state.flags = { pageAbout: true };
  });

  it("is not found while the flag is off", () => {
    state.flags = {};
    expect(() => AboutPage()).toThrow("NEXT_NOT_FOUND");
  });

  it("has a mission, an operator statement that disclaims affiliation, and credits for what is enabled", () => {
    const markup = renderToStaticMarkup(AboutPage());
    expect(markup).toContain("Our mission");
    expect(markup).toContain("Who we are");
    expect(markup).toContain("not published by, or");
    expect(markup).toContain("Credits");
    expect(markup).toContain("Quranic Universal Library (QUL)");
    expect(markup).toContain("AlQuran Cloud");
    expect(markup).toContain("not a claim");
  });

  it("does not claim a nonprofit, endowment or founding date", () => {
    const markup = renderToStaticMarkup(AboutPage());
    for (const claim of ["nonprofit", "501(c)", "waqf", "endowment", "founded", "millions"]) {
      expect(markup.toLowerCase()).not.toContain(claim);
    }
  });

  it("links to Help and Feedback only when those pages are on", () => {
    expect(renderToStaticMarkup(AboutPage())).not.toContain('href="/help"');
    state.flags = { pageAbout: true, pageHelp: true, pageContact: true };
    const markup = renderToStaticMarkup(AboutPage());
    expect(markup).toContain('href="/help"');
    expect(markup).toContain('href="/feedback"');
  });
});
