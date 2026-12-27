import { privateRoutes } from "../site/seo";

/**
 * Privacy-friendly analytics (Cloudflare Web Analytics). Cookieless: the beacon does not use cookies, local
 * storage or other client-side storage. Disabled unless the `analytics` flag is on AND a valid token is set.
 * Never loaded on account, sign-in or other personal-data routes (see `privateRoutes`), and skipped when the
 * visitor sends Do Not Track or Global Privacy Control.
 */

/** Cloudflare Web Analytics site tokens are 32 hexadecimal characters. The token is public, not a secret. */
export function isValidAnalyticsToken(token: string | undefined): token is string {
  return typeof token === "string" && /^[0-9a-f]{32}$/iu.test(token.trim());
}

export function resolveAnalyticsToken(enabled: boolean, token: string | undefined): string | null {
  if (!enabled || !isValidAnalyticsToken(token)) return null;
  return token.trim();
}

/** True when analytics may run on this path. Private and API routes never load it. */
export function shouldTrackPath(pathname: string): boolean {
  return !privateRoutes.some((route) => pathname === route.replace(/\/$/u, "") || pathname.startsWith(route.endsWith("/") ? route : `${route}/`));
}

/**
 * Beacon configuration. `spa: false` turns off automatic single-page-app route tracking, so a client-side
 * move from a public page to a private page is never reported after the beacon has loaded.
 */
export function beaconConfig(token: string): string {
  return JSON.stringify({ token, spa: false });
}

export function visitorOptedOut(nav: { doNotTrack?: string | null; globalPrivacyControl?: boolean | undefined } | undefined): boolean {
  if (!nav) return false;
  return nav.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

