import { describe, expect, it } from "vitest";
import { beaconConfig, isValidAnalyticsToken, resolveAnalyticsToken, shouldTrackPath, visitorOptedOut } from "./analytics";

const token = "0123456789abcdef0123456789abcdef";

describe("analytics token", () => {
  it("accepts only 32-character hexadecimal tokens", () => {
    expect(isValidAnalyticsToken(token)).toBe(true);
    expect(isValidAnalyticsToken(` ${token.toUpperCase()} `)).toBe(true);
    expect(isValidAnalyticsToken("short")).toBe(false);
    expect(isValidAnalyticsToken(`${token}0`)).toBe(false);
    expect(isValidAnalyticsToken('"}</script><script>alert(1)')).toBe(false);
    expect(isValidAnalyticsToken(undefined)).toBe(false);
  });

  it("is off unless the flag is on and the token is valid", () => {
    expect(resolveAnalyticsToken(false, token)).toBeNull();
    expect(resolveAnalyticsToken(true, undefined)).toBeNull();
    expect(resolveAnalyticsToken(true, "nope")).toBeNull();
    expect(resolveAnalyticsToken(true, ` ${token} `)).toBe(token);
  });
});

describe("shouldTrackPath", () => {
  it("tracks public pages", () => {
    for (const path of ["/", "/quran", "/juz", "/surah/2", "/privacy", "/about", "/search"]) {
      expect(shouldTrackPath(path)).toBe(true);
    }
  });

  it("never tracks account, auth or API routes", () => {
    for (const path of ["/account", "/bookmarks", "/settings", "/sign-in", "/reset-password", "/auth/callback", "/api/study/2/181"]) {
      expect(shouldTrackPath(path)).toBe(false);
    }
  });

  it("does not over-match similarly named public routes", () => {
    expect(shouldTrackPath("/accounts-faq")).toBe(true);
  });
});

describe("beacon and opt-out", () => {
  it("disables SPA route tracking", () => {
    expect(JSON.parse(beaconConfig(token))).toEqual({ token, spa: false });
  });

  it("honours Do Not Track and Global Privacy Control", () => {
    expect(visitorOptedOut({ doNotTrack: "1" })).toBe(true);
    expect(visitorOptedOut({ globalPrivacyControl: true })).toBe(true);
    expect(visitorOptedOut({ doNotTrack: "0" })).toBe(false);
    expect(visitorOptedOut(undefined)).toBe(false);
  });
});
