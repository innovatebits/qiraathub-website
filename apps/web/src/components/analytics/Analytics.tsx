"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { beaconConfig, shouldTrackPath, visitorOptedOut } from "../../lib/platform/analytics";

/** Loads the cookieless Cloudflare Web Analytics beacon on public pages only. */
export function Analytics({ token }: Readonly<{ token: string }>) {
  const pathname = usePathname();
  if (!shouldTrackPath(pathname)) return null;
  if (typeof navigator !== "undefined") {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (visitorOptedOut({ doNotTrack: nav.doNotTrack, globalPrivacyControl: nav.globalPrivacyControl })) return null;
  }

  return (
    <Script
      data-cf-beacon={beaconConfig(token)}
      defer
      src="https://static.cloudflareinsights.com/beacon.min.js"
      strategy="afterInteractive"
    />
  );
}
