/**
 * Client error-boundary reporting (Phase 2C, ADR-026). Sends only the error
 * name, a truncated message, the Next digest, and the pathname to the
 * rate-limited /api/client-error route, which logs it structured and
 * forwards to Sentry when SENTRY_DSN is configured server-side. No DSN or
 * personal data ever reaches the browser. Fire-and-forget.
 */
export function reportClientError(error: Error & { digest?: string }): void {
  try {
    const body = JSON.stringify({
      name: error.name.slice(0, 64),
      message: error.message.slice(0, 300),
      digest: error.digest ?? null,
      path: window.location.pathname,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/client-error", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/client-error", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => undefined);
    }
  } catch {
    // Reporting must never break the error page itself.
  }
}
