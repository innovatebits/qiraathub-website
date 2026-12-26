/**
 * Classifies errors from Supabase Auth without exposing anything user-specific.
 * The result is safe to log: only the provider error code, HTTP status and error name, never the email or message.
 */
const RATE_LIMIT_CODES = new Set([
  "over_email_send_rate_limit",
  "over_request_rate_limit",
  "over_sms_send_rate_limit",
]);

type AuthErrorLike = { code?: unknown; status?: unknown; name?: unknown };

function asAuthErrorLike(error: unknown): AuthErrorLike {
  return typeof error === "object" && error !== null ? (error as AuthErrorLike) : {};
}

export function isRateLimited(error: unknown): boolean {
  const { code, status } = asAuthErrorLike(error);
  return status === 429 || (typeof code === "string" && RATE_LIMIT_CODES.has(code));
}

export function describeAuthError(error: unknown): { code: string; status: number | null; name: string } {
  const { code, status, name } = asAuthErrorLike(error);
  return {
    code: typeof code === "string" ? code.slice(0, 64) : "unknown",
    status: typeof status === "number" ? status : null,
    name: typeof name === "string" ? name.slice(0, 64) : "Error",
  };
}
