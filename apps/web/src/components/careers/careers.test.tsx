import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Opening } from "../../lib/site/careers-config";
import { OpeningsList } from "./OpeningsList";

const sample: Opening = {
  id: "example",
  title: "Example role",
  type: "volunteer",
  location: "Remote",
  summary: "An example used only in tests.",
  responsibilities: ["Do a thing"],
  requirements: ["Know a thing"],
};

describe("OpeningsList", () => {
  it("renders an opening with its details and an email apply link", () => {
    const markup = renderToStaticMarkup(
      createElement(OpeningsList, { openings: [sample], contactEnabled: false, supportEmail: "jobs@example.test" }),
    );
    expect(markup).toContain("Example role");
    expect(markup).toContain("Volunteer · Remote");
    expect(markup).toContain("Do a thing");
    expect(markup).toContain('href="mailto:jobs@example.test"');
  });

  it("shows no apply button when there is no safe way to apply", () => {
    const markup = renderToStaticMarkup(
      createElement(OpeningsList, { openings: [sample], contactEnabled: false, supportEmail: "[Support email: to be confirmed]" }),
    );
    expect(markup).not.toContain("Apply");
  });

  it("opens external application pages safely", () => {
    const markup = renderToStaticMarkup(
      createElement(OpeningsList, {
        openings: [{ ...sample, applyUrl: "https://example.org/apply" }],
        contactEnabled: false,
      }),
    );
    expect(markup).toContain('rel="noopener noreferrer"');
    expect(markup).toContain('target="_blank"');
  });
});
