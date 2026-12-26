"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  canAttemptRetry,
  classifyError,
  MAX_RETRY_ATTEMPTS,
} from "../../lib/platform/error-recovery";
import { featureFlags } from "../../lib/features/features";
import { reportClientError } from "../../lib/platform/report-client-error";

type ErrorRecoveryProps = Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
  context?: "general" | "quran" | "account" | "search";
}>;

export function ErrorRecovery({ error, reset, context = "general" }: ErrorRecoveryProps) {
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    reportClientError(error);
  }, [error]);
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
  const presentation = classifyError(error, { isOffline, context });
  const retryAllowed = presentation.canRetry && canAttemptRetry(retryCount, MAX_RETRY_ATTEMPTS);

  const handleRetry = () => {
    if (!canAttemptRetry(retryCount, MAX_RETRY_ATTEMPTS)) return;
    setRetryCount((count) => count + 1);
    reset();
  };

  return (
    <main className="mx-auto max-w-2xl px-5 py-20 sm:px-8" id="main-content">
      <div role="alert" aria-live="polite">
        <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">
          {presentation.title}
        </h1>
        <p className="mt-4 text-base leading-7 text-[var(--muted)]">{presentation.message}</p>
        {!retryAllowed && presentation.canRetry ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            Automatic retry limit reached. Please open the Quran reader or return home.
          </p>
        ) : null}
        {presentation.digest ? (
          <p className="mt-3 text-xs text-[var(--muted)]">
            Reference: <code>{presentation.digest}</code>
          </p>
        ) : null}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        {retryAllowed ? (
          <button className="button-primary" onClick={handleRetry} type="button">
            Try again
          </button>
        ) : null}
        <Link className={retryAllowed ? "button-secondary" : "button-primary"} href="/quran">
          Open the Quran
        </Link>
        <Link className="button-secondary" href="/">
          Go home
        </Link>
        {featureFlags.pageContact ? (
          <Link className="button-secondary" href="/contact">
            Report a problem
          </Link>
        ) : null}
      </div>
    </main>
  );
}
