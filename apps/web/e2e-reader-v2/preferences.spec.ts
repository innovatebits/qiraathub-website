import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Accessibility preference fallbacks for the live shell (`readerV2` on).
 *
 * Chromium can emulate `prefers-contrast: more` and `forced-colors: active`. It cannot switch off
 * `backdrop-filter` support, so the "blur unavailable" path is checked by measuring the glass tint
 * blended over the page: the header must stay legible when the blur is gone.
 *
 * `prefers-reduced-transparency` is emulated through CDP when this Chromium build exposes it; when it
 * does not, the test is skipped with that reason rather than passed silently.
 */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function axeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map((violation) => ({
    rule: violation.id,
    nodes: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
  }));
}

function parseColor(value: string) {
  const match = value.match(/rgba?\(([^)]+)\)/u);
  if (!match) return null;
  const [r, g, b, a = "1"] = match[1]!.split(/[,\s/]+/u).filter(Boolean);
  return { r: Number(r), g: Number(g), b: Number(b), a: Number(a ?? 1) };
}

function luminance({ r, g, b }: { r: number; g: number; b: number }) {
  const channel = (value: number) => {
    const scaled = value / 255;
    return scaled <= 0.04045
      ? scaled / 12.92
      : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
) {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

test.describe("prefers-contrast: more", () => {
  for (const path of ["/", "/surah/2"]) {
    test(`${path} keeps opaque glass, visible borders and readable text`, async ({
      page,
    }) => {
      await page.emulateMedia({ contrast: "more" });
      await page.goto(path);
      await expect(page.locator("main").first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const header = await page
        .locator("header.site-header")
        .first()
        .evaluate((element) => {
          const style = getComputedStyle(element);
          return {
            background: style.backgroundColor,
            backgroundImage: style.backgroundImage,
            blur: style.backdropFilter,
            borderWidth: style.borderBottomWidth,
            borderColor: style.borderBottomColor,
            text: style.color,
          };
        });
      const background = parseColor(header.background);
      expect(background).not.toBeNull();
      expect(background!.a).toBeGreaterThanOrEqual(0.99);
      expect(header.blur).toBe("none");
      expect(Number.parseFloat(header.borderWidth)).toBeGreaterThanOrEqual(1);
      expect(parseColor(header.borderColor)?.a ?? 0).toBeGreaterThan(0);
      expect(
        contrast(parseColor(header.text)!, background!),
      ).toBeGreaterThanOrEqual(4.5);

      expect(await axeViolations(page)).toEqual([]);
    });
  }
});

test.describe("forced-colors: active", () => {
  for (const path of ["/", "/surah/2"]) {
    test(`${path} keeps borders and an intact focus ring`, async ({ page }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.goto(path);

      const headerBorder = await page
        .locator("header.site-header")
        .first()
        .evaluate((element) => getComputedStyle(element).borderBottomWidth);
      expect(Number.parseFloat(headerBorder)).toBeGreaterThanOrEqual(1);

      await page.keyboard.press("Tab");
      const ring = await page.evaluate(() => {
        const active = document.activeElement;
        if (!active) return null;
        const style = getComputedStyle(active);
        return { width: style.outlineWidth, style: style.outlineStyle };
      });
      expect(ring?.style).not.toBe("none");
      expect(Number.parseFloat(ring?.width ?? "0")).toBeGreaterThanOrEqual(2);

      expect(await axeViolations(page)).toEqual([]);
    });
  }
});

test("glass stays legible when the backdrop blur is unavailable", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(() => {
    const header = document.querySelector<HTMLElement>("header.site-header");
    if (!header) throw new Error("header not found");
    header.style.backdropFilter = "none";
    header.style.webkitBackdropFilter = "none";
    const style = getComputedStyle(header);
    const tint =
      style.backgroundColor.match(/rgba?\(([^)]+)\)/u)?.[1] ?? "0,0,0,1";
    const [r, g, b, a = "1"] = tint
      .split(/[,\s/]+/u)
      .filter(Boolean)
      .map(Number);
    const page = getComputedStyle(document.body).backgroundColor;
    const pageMatch = page.match(/rgba?\(([^)]+)\)/u)?.[1] ?? "245,242,232,1";
    const [pr, pg, pb] = pageMatch
      .split(/[,\s/]+/u)
      .filter(Boolean)
      .map(Number);
    // Composite the tint over the page, as the browser does without a blur.
    const alpha = Number(a);
    return {
      blended: {
        r: r! * alpha + pr! * (1 - alpha),
        g: g! * alpha + pg! * (1 - alpha),
        b: b! * alpha + pb! * (1 - alpha),
      },
      text: style.color,
    };
  });
  const text = parseColor(result.text)!;
  expect(contrast(text, result.blended)).toBeGreaterThanOrEqual(4.5);
});

test("glass turns opaque under prefers-reduced-transparency when the engine supports it", async ({
  page,
}) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await page.goto("/");
  const supported = await page.evaluate(
    () => window.matchMedia("(prefers-reduced-transparency: reduce)").matches,
  );
  test.skip(
    !supported,
    "This Chromium build does not expose prefers-reduced-transparency",
  );

  const header = await page
    .locator("header.site-header")
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return { background: style.backgroundColor, blur: style.backdropFilter };
    });
  expect(parseColor(header.background)!.a).toBeGreaterThanOrEqual(0.99);
  expect(header.blur).toBe("none");
});

for (const theme of ["light", "dark"] as const) {
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 420, height: 900 },
  ] as const) {
    test(`selected ayah rim and recitation dock stay visible and flat, ${theme}, ${viewport.width}px`, async ({
      page,
    }) => {
      await page.addInitScript(
        (value) => localStorage.setItem("reader-theme", value),
        theme,
      );
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto("/surah/2");

      const verse = await page
        .locator('.qr-verse[data-selected="true"]')
        .first()
        .evaluate((element) => {
          const style = getComputedStyle(element);
          return {
            borderLeftWidth: style.borderLeftWidth,
            borderLeftColor: style.borderLeftColor,
            borderTopColor: style.borderTopColor,
            boxShadow: style.boxShadow,
          };
        });
      const rimColor = parseColor(verse.borderLeftColor);
      expect(rimColor).not.toBeNull();
      expect(rimColor!.a ?? 0).toBeGreaterThan(0);
      expect(
        verse.boxShadow === "none" &&
          verse.borderTopColor === "rgba(0, 0, 0, 0)",
      ).toBe(false);

      const dock = await page
        .locator(".audio-bar")
        .first()
        .evaluate((element) => {
          const style = getComputedStyle(element);
          const play = element.querySelector(".audio-bar__play")!.getBoundingClientRect();
          return {
            border: style.borderTopWidth,
            shadow: style.boxShadow,
            playHeight: Math.round(play.height),
            native: element.querySelector("audio")?.hasAttribute("controls") ?? false,
          };
        });
      // Floating plane: lift in light, hairline in dark; never inset embossing.
      expect(dock.shadow).not.toContain("inset");
      if (theme === "dark") expect(Number.parseFloat(dock.border)).toBeGreaterThanOrEqual(1);
      else expect(dock.shadow).not.toBe("none");
      expect(dock.playHeight).toBeGreaterThanOrEqual(44);
      expect(dock.native).toBe(false);
    });
  }
}
