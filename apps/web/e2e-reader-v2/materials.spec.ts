import { expect, test } from "@playwright/test";

/**
 * Guard rails for the material layer of the live shell (`readerV2` on): glass navigation, the one
 * brutalist plate, 44px targets, one 3px focus ring, and Arabic text with no material treatment.
 */
test("the header is a translucent glass pane", async ({ page }) => {
  await page.goto("/");
  const header = page.locator("header.site-header").first();
  const blur = await header.evaluate(
    (element) => getComputedStyle(element).backdropFilter,
  );
  expect(blur).toContain("blur(");
});

test("exactly one brutalist plate is visible on the home page", async ({
  page,
}) => {
  await page.goto("/");
  const plates = page.locator(".hx-quick__primary");
  await expect(plates).toHaveCount(1);
  const radius = await plates
    .first()
    .evaluate((element) => getComputedStyle(element).borderRadius);
  expect(radius).toBe("0px");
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

test("reduced motion removes movement and drops transitions to an instant", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const plate = page.locator(".hx-quick__primary");
  const durationMs = await plate.evaluate((element) => {
    const value = getComputedStyle(element).transitionDuration;
    return value.endsWith("ms")
      ? Number.parseFloat(value)
      : Number.parseFloat(value) * 1000;
  });
  expect(durationMs).toBeLessThanOrEqual(0.01);

  await plate.hover();
  const transform = await plate.evaluate(
    (element) => getComputedStyle(element).transform,
  );
  expect(transform).toBe("none");
});
