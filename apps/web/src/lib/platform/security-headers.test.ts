import { QURAN_AUDIO_SOURCE } from "@qiraathub/quran-data/audio";
import { describe, expect, it } from "vitest";
import {
  ANALYTICS_CONNECT_ORIGIN,
  ANALYTICS_SCRIPT_ORIGIN,
  AUDIO_ORIGIN,
  TURNSTILE_ORIGIN,
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  originOf,
} from "./security-headers";

const directive = (policy: string, name: string) =>
  policy.split("; ").find((part) => part.startsWith(`${name} `))?.slice(name.length + 1).split(" ") ?? [];

describe("content security policy", () => {
  const production = buildContentSecurityPolicy({ supabaseUrl: "https://abc.supabase.co/rest/v1" });

  it("locks down the dangerous defaults", () => {
    expect(directive(production, "default-src")).toEqual(["'self'"]);
    expect(directive(production, "object-src")).toEqual(["'none'"]);
    expect(directive(production, "base-uri")).toEqual(["'self'"]);
    expect(directive(production, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(production, "form-action")).toEqual(["'self'", "https://abc.supabase.co"]);
    expect(production).toContain("upgrade-insecure-requests");
  });

  it("never allows eval or wildcard script sources in production", () => {
    const scripts = directive(production, "script-src");
    expect(scripts).not.toContain("'unsafe-eval'");
    expect(scripts).not.toContain("*");
    expect(production).not.toMatch(/ ws:| wss:/u);
  });

  it("allows only the origins the app needs", () => {
    expect(directive(production, "connect-src")).toEqual(["'self'", ANALYTICS_CONNECT_ORIGIN, "https://abc.supabase.co"]);
    expect(directive(production, "script-src")).toEqual(["'self'", "'unsafe-inline'", TURNSTILE_ORIGIN, ANALYTICS_SCRIPT_ORIGIN]);
    expect(directive(production, "frame-src")).toEqual([TURNSTILE_ORIGIN]);
    expect(directive(production, "media-src")).toContain(AUDIO_ORIGIN);
  });

  it("keeps the audio origin in sync with the audio data package", () => {
    expect(AUDIO_ORIGIN).toBe(QURAN_AUDIO_SOURCE.cdnOrigin);
  });

  it("omits Supabase when it is unset or invalid", () => {
    expect(directive(buildContentSecurityPolicy({}), "connect-src")).toEqual(["'self'", ANALYTICS_CONNECT_ORIGIN]);
    expect(directive(buildContentSecurityPolicy({ supabaseUrl: "javascript:alert(1)" }), "connect-src")).not.toContain("javascript:alert(1)");
  });

  it("permits eval and websockets only in development", () => {
    const dev = buildContentSecurityPolicy({ isDevelopment: true });
    expect(directive(dev, "script-src")).toContain("'unsafe-eval'");
    expect(directive(dev, "connect-src")).toContain("ws:");
    expect(dev).not.toContain("upgrade-insecure-requests");
  });
});

describe("security headers", () => {
  const names = (options = {}) => buildSecurityHeaders(options).map((header) => header.key);

  it("sets the standard protective headers in production", () => {
    expect(names()).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
        "Strict-Transport-Security",
      ]),
    );
  });

  it("can ship the policy as report-only and skips HSTS in development", () => {
    expect(names({ reportOnly: true })).toContain("Content-Security-Policy-Report-Only");
    expect(names({ reportOnly: true })).not.toContain("Content-Security-Policy");
    expect(names({ isDevelopment: true })).not.toContain("Strict-Transport-Security");
  });

  it("extracts origins safely", () => {
    expect(originOf("https://x.supabase.co/anything")).toBe("https://x.supabase.co");
    expect(originOf("not a url")).toBeNull();
    expect(originOf(undefined)).toBeNull();
  });
});
