import type { Instrumentation } from "next";

/**
 * Server error hook (Phase 2C, ADR-026): every unhandled server error gets
 * a structured log line and, once the owner sets SENTRY_DSN, a Sentry event
 * tagged with the release version. Import is dynamic so the observability
 * module stays out of the edge/client bundles that do not need it.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  const { captureError } = await import("./lib/platform/observability");
  await captureError({
    event: "server.request_error",
    message: error instanceof Error ? `${error.name}: ${error.message}` : "Unknown server error",
    path: request.path,
    digest:
      typeof error === "object" && error !== null && "digest" in error
        ? String((error as { digest?: unknown }).digest ?? "")
        : undefined,
  });
};
