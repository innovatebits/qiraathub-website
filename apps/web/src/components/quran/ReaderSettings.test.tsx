import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "@/lib/features/features";
import { ReaderPreferencesProvider } from "./ReaderPreferences";
import { ReaderSettings } from "./ReaderSettings";

function render(translations: { id: string; name: string; language: string }[] = []) {
  const features = buildFeatureFlags({
    readerPreferences: true,
    mushafLayout: true,
    translations: true,
    transliteration: true,
  });
  return renderToStaticMarkup(
    createElement(
      ReaderPreferencesProvider,
      null,
      createElement(ReaderSettings, { features, translations }),
    ),
  );
}

describe("ReaderSettings (/settings)", () => {
  it("offers the same live controls as the reader drawer, not the dead two-step size select", () => {
    const markup = render();
    // Arabic size is the ten-step device-local stepper the reader actually consumes.
    expect(markup).toContain("Arabic text size");
    expect(markup).toContain("Decrease Arabic font size");
    expect(markup).toContain("Increase Arabic font size");
    expect(markup).not.toContain('value="comfortable"');
    expect(markup).not.toContain('value="large"');
    // Theme and reset, previously drawer-only.
    expect(markup).toContain("Colour theme");
    expect(markup).toContain("Match device");
    expect(markup).toContain("Reset to defaults");
  });

  it("lists the full translation catalogue grouped by language, like the drawer", () => {
    const markup = render([
      { id: "abdul-haleem", name: "Abdul Haleem", language: "English" },
      { id: "muhammad-hamidullah", name: "Muhammad Hamidullah", language: "French" },
    ]);
    expect(markup).toContain('<optgroup label="French">');
    expect(markup).toContain('value="muhammad-hamidullah"');
    expect(markup).toContain("Saheeh International (English)");
    expect(markup).toContain("Arabic only");
    expect(markup).not.toContain("More attributed translations may be offered");
  });
});
