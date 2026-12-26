import { describe, expect, it } from "vitest";
import { parseThemePreference, resolveTheme, THEME_INIT_SCRIPT, THEME_STORAGE_KEY } from "./theme";

describe("theme preference", () => {
  it("accepts only known values and falls back to following the device", () => {
    expect(["light", "dark", "system"].map(parseThemePreference)).toEqual(["light", "dark", "system"]);
    for (const bad of [null, undefined, "", "sepia", 1, "DARK"]) expect(parseThemePreference(bad)).toBe("system");
  });

  it("resolves system from the device and honours an explicit choice", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("theme init script", () => {
  const sandbox = (stored: string | null, prefersDark: boolean) => {
    const root = { dataset: {} as Record<string, string> };
    new Function("localStorage", "window", "document", THEME_INIT_SCRIPT)(
      { getItem: (key: string) => (key === THEME_STORAGE_KEY ? stored : null) },
      { matchMedia: () => ({ matches: prefersDark }) },
      { documentElement: root },
    );
    return root.dataset.theme;
  };

  it("applies the stored or device theme before paint, matching resolveTheme", () => {
    expect(sandbox("dark", false)).toBe("dark");
    expect(sandbox("light", true)).toBe("light");
    expect(sandbox(null, true)).toBe("dark");
    expect(sandbox("garbage", false)).toBe("light");
  });

  it("never throws when storage is unavailable", () => {
    const run = () =>
      new Function("localStorage", "window", "document", THEME_INIT_SCRIPT)(
        { getItem: () => { throw new Error("blocked"); } },
        { matchMedia: () => ({ matches: true }) },
        { documentElement: { dataset: {} } },
      );
    expect(run).not.toThrow();
  });
});
