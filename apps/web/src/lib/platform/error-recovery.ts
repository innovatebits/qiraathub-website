export type ErrorKind =
  | "not_found"
  | "network_offline"
  | "feature_unavailable"
  | "access_denied"
  | "quran_resource_unavailable"
  | "server_error"
  | "unexpected";

export type ErrorPresentation = {
  kind: ErrorKind;
  title: string;
  message: string;
  canRetry: boolean;
  digest?: string | undefined;
};

export const MAX_RETRY_ATTEMPTS = 3;

export function canAttemptRetry(attemptCount: number, maxAttempts: number = MAX_RETRY_ATTEMPTS): boolean {
  return attemptCount < maxAttempts;
}

/**
 * Extract only a safe, opaque Next.js digest if present.
 * Never expose raw error messages, stack traces, SQL errors, or provider details.
 */
export function extractSafeDigest(error: unknown): string | undefined {
  if (!error || typeof error !== "object" || !("digest" in error)) return undefined;
  const digest = (error as { digest?: unknown }).digest;
  if (typeof digest !== "string") return undefined;
  const trimmed = digest.trim();
  return /^[A-Za-z0-9_-]{4,64}$/u.test(trimmed) ? trimmed : undefined;
}

export function classifyError(
  error: unknown,
  options: { isOffline?: boolean; context?: "general" | "quran" | "account" | "search" } = {},
): ErrorPresentation {
  const digest = extractSafeDigest(error);

  if (options.isOffline) {
    return {
      kind: "network_offline",
      title: "You appear to be offline",
      message:
        "Check your internet connection and try again. Public Quran reading does not require an account, and any pages already cached on your device remain available.",
      canRetry: true,
      digest,
    };
  }

  if (options.context === "quran") {
    return {
      kind: "quran_resource_unavailable",
      title: "We could not load this Quran view",
      message:
        "Please try again or return to the Surah index. We never substitute unverified text when a Quran resource is unavailable.",
      canRetry: true,
      digest,
    };
  }

  if (options.context === "account") {
    return {
      kind: "access_denied",
      title: "We could not load your account view",
      message:
        "Please try again or sign in again if your session expired. You can always read the Quran without signing in.",
      canRetry: true,
      digest,
    };
  }

  if (options.context === "search") {
    return {
      kind: "server_error",
      title: "Search is temporarily unavailable",
      message:
        "Please try your search again, or browse Surahs and Juz directly in the Quran reader.",
      canRetry: true,
      digest,
    };
  }

  return {
    kind: "unexpected",
    title: "We could not load this page",
    message:
      "Please try again. If the problem continues, you can still read the Quran, which does not depend on your account.",
    canRetry: true,
    digest,
  };
}
