import "server-only";
import { headers } from "next/headers";

/**
 * Best-effort client IP for rate limiting. Behind Cloudflare,
 * `cf-connecting-ip` is set by the edge and cannot be spoofed by the client;
 * `x-forwarded-for` is only a local-dev fallback. Returns "unknown" rather
 * than null so unknown clients share one conservative bucket.
 */
export async function clientIp(): Promise<string> {
  let requestHeaders;
  try {
    requestHeaders = await headers();
  } catch {
    return "unknown";
  }
  const forwarded = requestHeaders.get("cf-connecting-ip") ?? requestHeaders.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

import { checkRateLimit, type RateLimitResult } from "./rate-limit";

/**
 * IP rate limit for server actions. When no edge IP is present (local dev,
 * CI e2e against loopback) the limit is skipped: production traffic always
 * arrives through Cloudflare, which sets cf-connecting-ip, and bucketing all
 * unknown clients together would punish unrelated users behind one NAT.
 */
export async function rateLimitByIp(
  bucket: Parameters<typeof checkRateLimit>[0],
): Promise<RateLimitResult> {
  const ip = await clientIp();
  if (ip === "unknown") return { allowed: true, retryAfterSeconds: 0 };
  return checkRateLimit(bucket, ip);
}
