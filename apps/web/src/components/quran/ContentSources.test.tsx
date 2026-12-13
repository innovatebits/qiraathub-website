import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ContentSources } from "./ContentSources";

// These tests describe the minimal (all optional features off) reader, independent of featureConfig.
vi.mock("../../lib/feature-availability", async () => {
  const { buildFeatureFlags } = await import("../../lib/features");
  return { getFeatureAvailability: () => buildFeatureFlags({}) };
});

describe("ContentSources", () => {
  it("shows only the editions currently used by the learner-facing Quran reader", () => {
    const markup = renderToStaticMarkup(createElement(ContentSources));

    expect(markup).toContain("Content editions and sources");
    expect(markup).toContain("QUL Uthmani Simple");
    expect(markup).not.toContain("Saheeh International");
    expect(markup).not.toContain("English Transliteration");
    expect(markup).not.toContain("Abridged Explanation of the Quran");
    expect(markup).not.toContain("Word-by-Word Translation");
    expect(markup).not.toContain("recitation recording");
  });

  it("does not expose internal rights-review workflow or unresolved licence labels", () => {
    const markup = renderToStaticMarkup(createElement(ContentSources)).toLowerCase();

    expect(markup).not.toContain("rights review");
    expect(markup).not.toContain("review pending");
    expect(markup).not.toContain("unreviewed");
    expect(markup).not.toContain("unverified");
    expect(markup).not.toContain("unknown");
    expect(markup).not.toContain("permissions");
    expect(markup).not.toContain("rights evidence");
  });

  it("links each visible edition to its source catalogue record", () => {
    const markup = renderToStaticMarkup(createElement(ContentSources));

    expect(markup.match(/View source catalogue/g)).toHaveLength(1);
    expect(markup).not.toContain("resources/translation/193");
  });
});
