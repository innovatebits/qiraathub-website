import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ flags: {} as Record<string, boolean> }));

vi.mock("@/lib/features/features", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/features/features")>()),
  isFeatureEnabled: (flag: string) => state.flags[flag] === true,
}));
vi.mock("@/lib/features/feature-availability", async () => {
  const { buildFeatureFlags } = await import("@/lib/features/features");
  return { getFeatureAvailability: () => buildFeatureFlags({ audio: "true" }) };
});
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import HelpPage from "./page";

describe("help page", () => {
  beforeEach(() => {
    state.flags = { pageHelp: true };
  });

  it("is not found while the flag is off", () => {
    state.flags = {};
    expect(() => HelpPage()).toThrow("NEXT_NOT_FOUND");
  });

  it("lists topics for the enabled features with anchors", () => {
    const markup = renderToStaticMarkup(HelpPage());
    expect(markup).toContain("Reading the Quran");
    expect(markup).toContain('href="#listening"');
    expect(markup).toContain('id="listening"');
    expect(markup).not.toContain("Reading offline");
  });

  it("links to feedback and FAQ only when those pages are on", () => {
    expect(renderToStaticMarkup(HelpPage())).toContain("Feedback is not open right now.");
    state.flags = { pageHelp: true, pageContact: true, pageFaq: true };
    const markup = renderToStaticMarkup(HelpPage());
    expect(markup).toContain('href="/feedback"');
    expect(markup).toContain('href="/faq"');
  });
});
