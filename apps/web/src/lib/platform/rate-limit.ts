/**
 * App-level fixed-window rate limiting (Phase 2, #92, ADR-025).
 *
 * Honest limits: counters live in Worker isolate memory, so they are
 * per-isolate and reset on cold start — a determined attacker spread across
 * isolates/regions gets a multiple of the nominal limit. This is a cheap
 * abuse brake in front of Supabase Auth / database caps, not a substitute
 * for the Cloudflare edge rules specified in docs/DEPLOYMENT.md, which are
 * the authoritative limit once the owner configures them.
 */

export type RateLimitRule = { limit: number; windowMs: number };

export const RATE_LIMITS = {
  /**
   * Failed credential attempts per IP (password sign-in, OTP verify).
   * Failure-counted, not attempt-counted: this is credential-stuffing
   * protection, so a successful sign-in must not consume the bucket —
   * attempt counting locked out legitimate users sharing one IP (and the
   * account e2e suite, whose ~20 successful sign-ins from loopback tripped
   * it mid-run on 2026-12-20). See ADR-025 amendment.
   */
  authPassword: { limit: 10, windowMs: 5 * 60_000 },
  /** Sign-up / OAuth-initiation attempts per IP (account-spam brake). */
  authSignup: { limit: 10, windowMs: 5 * 60_000 },
  /** Email-sending auth actions (OTP, magic link, reset) per IP: mail-bomb brake. */
  authEmail: { limit: 5, windowMs: 15 * 60_000 },
  /** Contact submissions per IP, in front of the database caps (5/hour/hash). */
  contact: { limit: 5, windowMs: 60 * 60_000 },
  /** Account export downloads per user. */
  export: { limit: 10, windowMs: 60 * 60_000 },
  /** Account deletion attempts per user. */
  deletion: { limit: 3, windowMs: 60 * 60_000 },
  /** Client error reports per IP (observability endpoint). */
  clientError: { limit: 20, windowMs: 5 * 60_000 },
} as const satisfies Record<string, RateLimitRule>;

type Window = { count: number; resetAt: number };

const windows = new Map<string, Window>();
const MAX_KEYS = 10_000;

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

export function checkRateLimit(
  bucket: keyof typeof RATE_LIMITS,
  key: string,
  now: number = Date.now(),
): RateLimitResult {
  const rule = RATE_LIMITS[bucket];
  const mapKey = `${bucket}:${key}`;
  const existing = windows.get(mapKey);

  if (!existing || existing.resetAt <= now) {
    if (windows.size >= MAX_KEYS) {
      // Bound memory: drop expired windows, then oldest if still full.
      for (const [candidate, window] of windows) {
        if (window.resetAt <= now) windows.delete(candidate);
      }
      while (windows.size >= MAX_KEYS) {
        const oldest = windows.keys().next().value;
        if (oldest === undefined) break;
        windows.delete(oldest);
      }
    }
    windows.set(mapKey, { count: 1, resetAt: now + rule.windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  existing.count += 1;
  if (existing.count > rule.limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Failure-counted limiting for credential checks: peek before the attempt
 * (no consumption), record only a failure, clear on success. After `limit`
 * failures inside the window the peek blocks further attempts until the
 * window expires; any number of successes leaves the bucket untouched.
 */
export function peekRateLimit(
  bucket: keyof typeof RATE_LIMITS,
  key: string,
  now: number = Date.now(),
): RateLimitResult {
  const rule = RATE_LIMITS[bucket];
  const existing = windows.get(`${bucket}:${key}`);
  if (!existing || existing.resetAt <= now || existing.count < rule.limit) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  return {
    allowed: false,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function recordRateLimitFailure(
  bucket: keyof typeof RATE_LIMITS,
  key: string,
  now: number = Date.now(),
): RateLimitResult {
  const rule = RATE_LIMITS[bucket];
  const mapKey = `${bucket}:${key}`;
  const existing = windows.get(mapKey);
  if (!existing || existing.resetAt <= now) {
    windows.set(mapKey, { count: 1, resetAt: now + rule.windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  existing.count += 1;
  return peekRateLimit(bucket, key, now);
}

/** A success proves the credentials; earlier failures from this key are forgiven. */
export function clearRateLimit(bucket: keyof typeof RATE_LIMITS, key: string): void {
  windows.delete(`${bucket}:${key}`);
}

/** Test-only: clears all counters so suites do not leak limits into each other. */
export function resetRateLimitsForTests(): void {
  windows.clear();
}
