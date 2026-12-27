import { resolveAnalyticsToken } from "./analytics";
import { featureFlags } from "../features/features";

/** Resolved at build time from the flag and the public token. Null when analytics is off. */
export const analyticsToken = resolveAnalyticsToken(featureFlags.analytics, process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN);
export const analyticsEnabled = analyticsToken !== null;
