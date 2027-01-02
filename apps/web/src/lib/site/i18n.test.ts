import { describe, expect, it } from "vitest";
import {
  interfaceDirection,
  interfaceLocaleOptions,
  interfaceMessage,
  resolveInterfaceLocale,
  SUPPORTED_INTERFACE_LOCALES,
} from "./i18n";

describe("interface localization foundation", () => {
  it("advertises only locales with complete strings and QA", () => {
    expect(SUPPORTED_INTERFACE_LOCALES).toEqual(["en"]);
  });
  it("explicit choice wins over browser suggestion; unsupported falls back", () => {
    expect(resolveInterfaceLocale({ explicit: "en-GB", browserLanguages: ["ur"] })).toBe("en");
    expect(resolveInterfaceLocale({ explicit: "ur", browserLanguages: ["fr"] })).toBe("en");
    expect(resolveInterfaceLocale({})).toBe("en");
  });
  it("preserves an unsupported saved choice, labelled unavailable, never replaced", () => {
    expect(interfaceLocaleOptions("ur")).toEqual([
      { value: "en", label: "English", available: true },
      { value: "ur", label: "ur (not yet available)", available: false },
    ]);
    expect(interfaceLocaleOptions("en-GB")).toEqual([
      { value: "en", label: "English", available: true },
    ]);
    expect(interfaceLocaleOptions(null)).toHaveLength(1);
    expect(interfaceLocaleOptions("  ")).toHaveLength(1);
  });
  it("knows RTL direction and resolves messages", () => {
    expect(interfaceDirection("ur-PK")).toBe("rtl");
    expect(interfaceDirection("en")).toBe("ltr");
    expect(interfaceMessage("en", "nav.read")).toBe("Read");
  });
});
