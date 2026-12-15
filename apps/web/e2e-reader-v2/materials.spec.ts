import { expect, test } from "@playwright/test";

/**
 * Guard rails for the flat layer of the live shell (`readerV2` on, see DESIGN.md "The Flat Layer"): glass
 * navigation, one primary action on the home page, 44px targets, one 3px focus ring, and Arabic text with
 * no material treatment.
 */
test("the header is a translucent glass pane", async ({ page }) => {
  await page.goto("/");
  const header = page.locator("header.site-header").first();
  const blur = await header.evaluate(
    (element) => getComputedStyle(element).backdropFilter,
  );
  expect(blur).toContain("blur(");
});

test("exactly one flat primary action is visible on the home page", async ({
  page,
}) => {
  await page.goto("/");
  const primary = page.locator(".hx-quick__primary");
  await expect(primary).toHaveCount(1);
  // Flat layer: no embossing, no drop shadow on the primary action.
  const shadow = await primary
    .first()
    .evaluate((element) => getComputedStyle(element).boxShadow);
  expect(shadow).toBe("none");
});

test("header icon buttons meet the 44px target", async ({ page }) => {
  await page.goto("/");
  // Buttons inside a closed <dialog> have no box; only the visible controls are targets.
  const buttons = page.locator(".qh-icon-button:visible");
  const count = await buttons.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    const box = await buttons.nth(index).boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
});

test("keyboard focus draws one 3px ring", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => {
    const active = document.activeElement;
    if (!active) return null;
    const style = getComputedStyle(active);
    return { width: style.outlineWidth, style: style.outlineStyle };
  });
  expect(outline?.style).not.toBe("none");
  expect(outline?.width).toBe("3px");
});

test("Quran text keeps no material treatment", async ({ page }) => {
  await page.goto("/surah/1");
  const arabic = page.locator(".qr-verse__arabic").first();
  await expect(arabic).not.toBeEmpty();
  const style = await arabic.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      shadow: computed.textShadow,
      filter: computed.filter,
      direction: computed.direction,
    };
  });
  expect(style.shadow).toBe("none");
  expect(style.filter).toBe("none");
  expect(style.direction).toBe("rtl");
});

test("the home page reflows at 320px with no horizontal scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("reduced motion removes movement and keeps only short colour feedback", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const primary = page.locator(".hx-quick__primary");
  // globals.css keeps colour, fill and opacity feedback (120ms) but never animates movement.
  const transition = await primary.evaluate((element) => {
    const style = getComputedStyle(element);
    const toMs = (value: string) =>
      value.endsWith("ms")
        ? Number.parseFloat(value)
        : Number.parseFloat(value) * 1000;
    return {
      properties: style.transitionProperty,
      longestMs: Math.max(...style.transitionDuration.split(",").map((part) => toMs(part.trim()))),
    };
  });
  expect(transition.properties).not.toMatch(/\b(transform|all|translate|scale)\b/);
  expect(transition.longestMs).toBeLessThanOrEqual(150);

  await primary.hover();
  const transform = await primary.evaluate(
    (element) => getComputedStyle(element).transform,
  );
  expect(transform).toBe("none");
});
