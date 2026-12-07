/**
 * Which failures of a queued operation can never succeed on a retry (ADR-020 step 2b, ADR-019 decision 4).
 *
 * Such an operation is moved to the quarantine list instead of blocking the queue behind it forever. It is never
 * dropped. Everything else (no network, a timeout, an expired session, a server error, a lock or serialization
 * failure, a missing function during a rollout) is treated as temporary and retried with backoff as before.
 *
 * Deliberately narrow: only a database answer that says the data or the permission is wrong counts.
 *  - class 22, data exception (a value out of range or malformed)
 *  - class 23, integrity constraint violation (a check, not-null, unique or foreign-key rule)
 *  - 42501, insufficient privilege (the sync function refused the owner)
 * The error code is the only thing recorded about the failure: server messages can echo user data.
 */
export interface PermanentRejection {
  code: string;
}

const PERMANENT_CODE = /^(22|23)[0-9A-Z]{3}$/u;

export function classifyPermanentRejection(error: unknown): PermanentRejection | null {
  if (typeof error !== "object" || error === null || !("code" in error)) return null;
  const { code } = error as { code: unknown };
  if (typeof code !== "string") return null;
  if (code === "42501" || PERMANENT_CODE.test(code)) return { code };
  return null;
}
