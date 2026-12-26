import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ on: true }));

vi.mock("@/lib/features/features", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/features/features")>()),
  isFeatureEnabled: (flag: string) => flag === "pageContact" && state.on,
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("@/app/actions/contact", () => ({ submitContactAction: async () => ({ status: "idle" }) }));

import FeedbackPage from "./page";

describe("feedback page", () => {
  beforeEach(() => {
    state.on = true;
  });

  it("is not found while the contact page flag is off", () => {
    state.on = false;
    expect(() => FeedbackPage()).toThrow("NEXT_NOT_FOUND");
  });

  it("offers only the feedback topics and points quran-text reports to the contact page", () => {
    const markup = renderToStaticMarkup(FeedbackPage());
    expect(markup).toContain("Feedback or a suggestion");
    expect(markup).toContain("Bug or technical problem");
    expect(markup).not.toContain("Error in the Quran text");
    expect(markup).toContain('href="/contact"');
  });
});
