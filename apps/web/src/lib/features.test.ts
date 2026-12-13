import { describe, expect, it } from "vitest";
import {
  buildFeatureFlags,
  featureConfig,
  featureFlags,
  isFeatureEnabled,
  parseFlag,
  parseTestFeatureOverrides,
  protectedCapabilities,
} from "./features";

describe("parseFlag", () => {
  it("uses the default when unset, empty or unrecognised", () => {
    expect(parseFlag(undefined, true)).toBe(true);
    expect(parseFlag(undefined, false)).toBe(false);
    expect(parseFlag("", true)).toBe(true);
    expect(parseFlag("maybe", false)).toBe(false);
    expect(parseFlag("fasle", true)).toBe(true);
  });

  it("accepts documented true and false spellings case-insensitively", () => {
    for (const value of ["true", "TRUE", " 1 ", "yes", "on"]) expect(parseFlag(value, false)).toBe(true);
    for (const value of ["false", "False", "0", "no", " OFF "]) expect(parseFlag(value, true)).toBe(false);
  });
});

describe("feature flags", () => {
  it("keeps optional capabilities off until readiness is verified", () => {
    const flags = buildFeatureFlags({});
    for (const key of [
      "translations",
      "mushafLayout",
      "surahHeaders",
      "transliteration",
      "tafsir",
      "wordByWord",
      "search",
      "audio",
      "offline",
      "readerV2",
      "bookmarks",
      "notes",
      "readingProgress",
      "readerPreferences",
      "accountProfile",
      "authEmailPassword",
      "authPasswordReset",
      "authEmailOtp",
      "authMagicLink",
      "authGoogle",
      "authMicrosoft",
      "authFacebook",
    ] as const) {
      expect(flags[key], key).toBe(false);
    }
  });

  it("keeps new public pages off until they are enabled", () => {
    const flags = buildFeatureFlags({});
    for (const key of [
      "pageAbout",
      "pageFaq",
      "pageContact",
      "pageSponsor",
      "pageCareers",
      "pageInternships",
      "pageChangelog",
      "announcementBanner",
      "searchVoice",
      "homeLearningPaths",
      "homeResourceDiscovery",
      "homePersonalization",
      "homeTrustContent",
      "analytics",
    ] as const) {
      expect(flags[key]).toBe(false);
    }
    expect(buildFeatureFlags({ pageAbout: "true" }).pageAbout).toBe(true);
    expect(buildFeatureFlags({ homeLearningPaths: "true" }).homeLearningPaths).toBe(true);
  });

  it("lets a flag be disabled independently", () => {
    const flags = buildFeatureFlags({ bookmarks: "false" });
    expect(flags.bookmarks).toBe(false);
    expect(flags.notes).toBe(false);
    expect(buildFeatureFlags({ notes: "true" }).notes).toBe(true);
  });

  it("does not expose protected core capabilities as flags", () => {
    const keys = Object.keys(featureFlags);
    for (const capability of protectedCapabilities) expect(keys).not.toContain(capability);
    expect(keys).not.toContain("legalPages");
    expect(keys).not.toContain("quranReader");
  });

  it("exposes a typed lookup for application gates", () => {
    expect(isFeatureEnabled("search")).toBe(featureFlags.search);
    expect(isFeatureEnabled("authEmailOtp")).toBe(featureFlags.authEmailOtp);
  });

  it("manages flags in code: featureConfig is the source of truth for the live flag set", () => {
    expect(Object.keys(featureConfig).sort()).toEqual(Object.keys(featureFlags).sort());
    for (const value of Object.values(featureConfig)) expect(typeof value).toBe("boolean");
    expect(Object.keys(buildFeatureFlags({})).sort()).toEqual(Object.keys(featureConfig).sort());
  });

  it("does not read per-flag environment variables", async () => {
    const fs = await import("node:fs");
    const source = fs.readFileSync(new URL("./features.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/process\.env\.NEXT_PUBLIC_FEATURE_/);
  });
});

describe("parseTestFeatureOverrides", () => {
  it("turns flags on, or off with a leading minus, and ignores unknown names", () => {
    expect(parseTestFeatureOverrides("audio, -search ,nope,,-alsoNope")).toEqual({ audio: true, search: false });
    expect(parseTestFeatureOverrides(undefined)).toEqual({});
  });
});
