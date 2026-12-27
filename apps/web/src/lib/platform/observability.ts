import "server-only";
import { APP_VERSION } from "./version";

/**
 * Structured logging + env-gated error tracking (Phase 2, ADR-026).
 *
 * Logs are single-line JSON so Cloudflare Workers Logs can filter on fields.
 * Error tracking is a minimal Sentry envelope client: when SENTRY_DSN is not
 * set (the state until the owner creates the Sentry project, decision D3) it
 * is a no-op and only the structured log line is emitted. No DSN is invented
 * here and no event leaves the Worker without one.
 *
 * Never log emails, tokens, message bodies, or other personal data: pass
 * codes, statuses, route names, and counts only.
 */

export type LogLevel = "info" | "warn" | "error";

export function logEvent(
  level: LogLevel,
  event: string,
  fields: Record<string, string | number | boolean | null> = {},
): void {
  const line = JSON.stringify({
    level,
    event,
    version: APP_VERSION,
    time: new Date().toISOString(),
    ...fields,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export function newRequestId(): string {
  return crypto.randomUUID();
}

type SentryDsn = { publicKey: string; host: string; projectId: string; protocol: string };

export function parseSentryDsn(dsn: string | undefined): SentryDsn | null {
  if (!dsn) return null;
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\//u, "");
    if (!url.username || !projectId) return null;
    return { publicKey: url.username, host: url.host, projectId, protocol: url.protocol };
  } catch {
    return null;
  }
}

export type CapturedError = {
  /** Stable event name, e.g. "server.request_error" or "client.error_boundary". */
  event: string;
  message: string;
  requestId?: string | undefined;
  path?: string | undefined;
  digest?: string | undefined;
};

/**
 * Reports an error to Sentry when SENTRY_DSN is configured; always emits a
 * structured log line. Fire-and-forget safe: never throws, so error paths
 * cannot cascade. Message is truncated; callers must not pass personal data.
 */
export async function captureError(captured: CapturedError): Promise<void> {
  const message = captured.message.slice(0, 500);
  logEvent("error", captured.event, {
    message,
    requestId: captured.requestId ?? null,
    path: captured.path ?? null,
    digest: captured.digest ?? null,
  });

  const dsn = parseSentryDsn(process.env.SENTRY_DSN);
  if (!dsn) return;

  const eventId = crypto.randomUUID().replace(/-/gu, "");
  const envelope = [
    JSON.stringify({
      event_id: eventId,
      sent_at: new Date().toISOString(),
      dsn: process.env.SENTRY_DSN,
    }),
    JSON.stringify({ type: "event" }),
    JSON.stringify({
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: "javascript",
      level: "error",
      release: process.env.SENTRY_RELEASE ?? APP_VERSION,
      environment: process.env.SENTRY_ENVIRONMENT ?? "production",
      logger: captured.event,
      message: { formatted: message },
      tags: { requestId: captured.requestId ?? "none", path: captured.path ?? "none" },
      extra: { digest: captured.digest ?? null },
    }),
  ].join("\n");

  try {
    await fetch(`${dsn.protocol}//${dsn.host}/api/${dsn.projectId}/envelope/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_client=web/${APP_VERSION}, sentry_key=${dsn.publicKey}`,
      },
      body: envelope,
    });
  } catch {
    // Tracking must never break the request path; the log line above stands.
  }
}
