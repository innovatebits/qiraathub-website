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

import {
  checkRateLimit,
  clearRateLimit,
  peekRateLimit,
  recordRateLimitFailure,
  type RateLimitResult,
} from "./rate-limit";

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

export type FailureRateLimitGate = {
  allowed: boolean;
  recordFailure: () => void;
  clear: () => void;
};

/**
 * Failure-counted IP gate for credential checks (ADR-025 amendment):
 * peeking consumes nothing, only a failed attempt counts, and a success
 * clears the bucket — so legitimate sign-ins from a shared IP (NAT,
 * loopback e2e) never trip the credential-stuffing brake. Unknown IP
 * (no edge header) skips, matching rateLimitByIp; production traffic
 * always carries cf-connecting-ip from Cloudflare.
 */
export async function failureRateLimitByIp(
  bucket: Parameters<typeof peekRateLimit>[0],
): Promise<FailureRateLimitGate> {
  const ip = await clientIp();
  if (ip === "unknown") {
    return { allowed: true, recordFailure: () => undefined, clear: () => undefined };
  }
  return {
    allowed: peekRateLimit(bucket, ip).allowed,
    recordFailure: () => {
      recordRateLimitFailure(bucket, ip);
    },
    clear: () => {
      clearRateLimit(bucket, ip);
    },
  };
}
