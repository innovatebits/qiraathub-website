import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "globals.css"), "utf8");

/** Pages use fixed light palette classes for notices; the dark theme must re-tone every one of them. */
describe("reader shell dark notice colours", () => {
  const scope = 'html[data-ui="quran"][data-theme="dark"]';

  it.each(["bg-amber-50", "bg-rose-50", "bg-red-50", "text-amber-950", "text-rose-900", "text-red-700"])(
    "overrides .%s",
    (name) => {
      const rule = css.split("\n").find((line) => line.startsWith(scope) && line.includes(`.${name}`));
      expect(rule, `no dark override for ${name}`).toBeDefined();
    },
  );
});
