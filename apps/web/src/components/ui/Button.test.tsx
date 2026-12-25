import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "./Button";

/**
 * Characterization test (Phase 3B, ADR-028): the Button primitive moved
 * verbatim from the retired `@qiraathub/ui` stub package into the web app.
 * Pin its rendered contract so the fold cannot silently change it.
 */
describe("Button", () => {
  it("renders a primary button by default and forwards props", () => {
    const markup = renderToStaticMarkup(
      <Button type="submit" disabled>
        Save
      </Button>,
    );
    expect(markup).toContain(">Save</button>");
    expect(markup).toContain('type="submit"');
    expect(markup).toContain("disabled");
    expect(markup).toContain("bg-[#123d32]");
  });

  it("renders the secondary variant and merges className", () => {
    const markup = renderToStaticMarkup(
      <Button variant="secondary" className="extra">
        Cancel
      </Button>,
    );
    expect(markup).toContain(">Cancel</button>");
    expect(markup).toContain("border");
    expect(markup).toContain("extra");
  });
});
