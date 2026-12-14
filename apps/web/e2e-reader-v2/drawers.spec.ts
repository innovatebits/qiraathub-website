import { expect, test, type Page } from "@playwright/test";

/**
 * Navigation and settings drawers in the live shell (`readerV2` on).
 *
 * Proves the parts a screenshot cannot: keyboard operation, focus containment and restore, the 44px
 * row target, the single 3px focus ring, and that neither drawer overflows at 1280px or 420px.
 */
const VIEWPORTS = [
  { width: 1280, height: 900 },
  { width: 420, height: 900 },
] as const;

const THEMES = ["light", "dark"] as const;

const FOCUS_RING = { width: "3px", style: "solid" } as const;

async function useTheme(page: Page, theme: (typeof THEMES)[number]) {
  await page.addInitScript(
    (value) => localStorage.setItem("reader-theme", value),
    theme,
  );
}

async function openWithKeyboard(page: Page, name: string) {
  const trigger = page.getByRole("button", { name });
  await trigger.focus();
  await page.keyboard.press("Enter");
}

async function activeInsideDialog(page: Page) {
  return page.evaluate(
    () => document.activeElement?.closest("dialog") !== null,
  );
}

async function activeOutline(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      width: style.outlineWidth,
      style: style.outlineStyle,
      insideDialog: element.closest("dialog") !== null,
      label:
        element.getAttribute("aria-label") ??
        element.textContent?.trim().slice(0, 24) ??
        "",
    };
  });
}

for (const theme of THEMES) {
  for (const viewport of VIEWPORTS) {
    if (viewport.width !== 420) {
      // Navigation drawer trigger is hidden on desktop; only test it on mobile.
    } else {
    test.describe(`navigation drawer, ${theme}, ${viewport.width}px`, () => {
      test.beforeEach(async ({ page }) => {
        await useTheme(page, theme);
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.goto("/");
      });

      test("opens by keyboard, traps focus, shows one 3px ring and restores focus on Escape", async ({
        page,
      }) => {
        await openWithKeyboard(page, "Open navigation menu");

        const dialog = page.getByRole("dialog", { name: "Navigation" });
        await expect(dialog).toBeVisible();
        expect(await activeInsideDialog(page)).toBe(true);

        const rows = dialog.locator(".nav-drawer__link");
        const count = await rows.count();
        expect(count).toBeGreaterThan(0);
        for (let index = 0; index < count; index += 1) {
          const box = await rows.nth(index).boundingBox();
          expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        }

        // Tab past every control plus a few extra cycles: focus must never leave the dialog.
        for (let step = 0; step < count + 4; step += 1) {
          await page.keyboard.press("Tab");
          const outline = await activeOutline(page);
          expect(outline?.insideDialog, `Tab ${step + 1} left the dialog`).toBe(
            true,
          );
          expect(outline?.style).toBe(FOCUS_RING.style);
          expect(outline?.width).toBe(FOCUS_RING.width);
        }

        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(
          page.getByRole("button", { name: "Open navigation menu" }),
        ).toBeFocused();
      });

      test("fits the viewport with no horizontal overflow or clipped rows", async ({
        page,
      }) => {
        await openWithKeyboard(page, "Open navigation menu");
        const dialog = page.getByRole("dialog", { name: "Navigation" });
        await expect(dialog).toBeVisible();

        const metrics = await evaluateDrawer(page, "nav-drawer");
        expect(metrics.documentScrollWidth).toBeLessThanOrEqual(
          metrics.innerWidth,
        );
        expect(metrics.clientWidth).toBeLessThanOrEqual(metrics.innerWidth);
        expect(metrics.right).toBeLessThanOrEqual(metrics.innerWidth);
        expect(metrics.scrollWidth).toBeLessThanOrEqual(
          metrics.clientWidth + 1,
        );
      });
    });
    }

    test.describe(`settings drawer, ${theme}, ${viewport.width}px`, () => {
      test.beforeEach(async ({ page }) => {
        await useTheme(page, theme);
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.goto("/");
      });

      test("opens by keyboard, moves between tabs with arrows and restores focus on Escape", async ({
        page,
      }) => {
        await openWithKeyboard(page, "Reading settings");

        const dialog = page.getByRole("dialog", { name: "Reading settings" });
        await expect(dialog).toBeVisible();

        const arabicTab = dialog.getByRole("tab", { name: "Arabic" });
        await arabicTab.focus();
        await page.keyboard.press("ArrowRight");
        const translationTab = dialog.getByRole("tab", { name: "Translation" });
        await expect(translationTab).toBeFocused();
        await expect(translationTab).toHaveAttribute("aria-selected", "true");

        const outline = await activeOutline(page);
        expect(outline?.style).toBe(FOCUS_RING.style);
        expect(outline?.width).toBe(FOCUS_RING.width);

        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(
          page.getByRole("button", { name: "Reading settings" }),
        ).toBeFocused();
      });

      test("every row and control is at least 44px in each tab", async ({
        page,
      }) => {
        await openWithKeyboard(page, "Reading settings");
        const dialog = page.getByRole("dialog", { name: "Reading settings" });
        await expect(dialog).toBeVisible();

        // The tab set follows the enabled features; walk whatever this build renders.
        const tabButtons = dialog.locator(".settings-drawer__tab");
        const tabCount = await tabButtons.count();
        expect(tabCount).toBeGreaterThan(0);
        for (let index = 0; index < tabCount; index += 1) {
          const tab =
            (await tabButtons.nth(index).textContent())?.trim() ??
            `tab ${index}`;
          await tabButtons.nth(index).click();
          const panel = dialog.getByRole("tabpanel");
          await expect(panel).toBeVisible();

          const heights = await panel.evaluate((element) => {
            const selector = [
              "button",
              "select",
              "input[type=checkbox]",
              "input[type=radio]",
              "label.settings-drawer__check",
              "label.settings-drawer__card",
            ].join(",");
            return [...element.querySelectorAll<HTMLElement>(selector)].map(
              (item) => ({
                label:
                  item.getAttribute("aria-label") ??
                  item.textContent?.trim().slice(0, 24) ??
                  item.tagName,
                // A native checkbox or radio is smaller than its clickable label row; measure the row.
                height: Math.round(
                  (
                    item.closest<HTMLElement>("label") ?? item
                  ).getBoundingClientRect().height,
                ),
              }),
            );
          });
          for (const item of heights) {
            expect(
              item.height,
              `${tab}: ${item.label} is ${item.height}px`,
            ).toBeGreaterThanOrEqual(44);
          }
        }

        const tabs = dialog.locator(".settings-drawer__tab");
        for (let index = 0; index < (await tabs.count()); index += 1) {
          const box = await tabs.nth(index).boundingBox();
          expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        }
      });

      test("fits the viewport in every tab with no horizontal overflow", async ({
        page,
      }) => {
        await openWithKeyboard(page, "Reading settings");
        const dialog = page.getByRole("dialog", { name: "Reading settings" });
        await expect(dialog).toBeVisible();

        const tabButtons = dialog.locator(".settings-drawer__tab");
        const tabCount = await tabButtons.count();
        expect(tabCount).toBeGreaterThan(0);
        for (let index = 0; index < tabCount; index += 1) {
          const tab =
            (await tabButtons.nth(index).textContent())?.trim() ??
            `tab ${index}`;
          await tabButtons.nth(index).click();
          const metrics = await evaluateDrawer(page, "settings-drawer");
          expect(
            metrics.documentScrollWidth,
            `${tab}: page overflow`,
          ).toBeLessThanOrEqual(metrics.innerWidth);
          expect(
            metrics.scrollWidth,
            `${tab}: drawer overflow`,
          ).toBeLessThanOrEqual(metrics.clientWidth + 1);
          expect(
            metrics.right,
            `${tab}: drawer past the viewport`,
          ).toBeLessThanOrEqual(metrics.innerWidth);
        }
      });
    });
  }
}

async function evaluateDrawer(page: Page, className: string) {
  return page.evaluate((name) => {
    const dialog = document.querySelector<HTMLDialogElement>(`.${name}`);
    if (!dialog) throw new Error("drawer not found");
    return {
      innerWidth: window.innerWidth,
      documentScrollWidth: document.documentElement.scrollWidth,
      clientWidth: dialog.clientWidth,
      scrollWidth: dialog.scrollWidth,
      right: Math.round(dialog.getBoundingClientRect().right),
    };
  }, className);
}
