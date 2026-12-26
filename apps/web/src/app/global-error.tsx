"use client";

import { useEffect, useState } from "react";
import { canAttemptRetry, classifyError, MAX_RETRY_ATTEMPTS } from "../lib/platform/error-recovery";
import { reportClientError } from "../lib/platform/report-client-error";
import { siteConfig } from "../lib/site/site-config";

export default function GlobalError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    reportClientError(error);
  }, [error]);
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
  const presentation = classifyError(error, { isOffline, context: "general" });
  const retryAllowed = presentation.canRetry && canAttemptRetry(retryCount, MAX_RETRY_ATTEMPTS);

  const handleRetry = () => {
    if (!canAttemptRetry(retryCount, MAX_RETRY_ATTEMPTS)) return;
    setRetryCount((count) => count + 1);
    reset();
  };

  return (
    <html lang={siteConfig.locale}>
      <body
        style={{
          margin: 0,
          backgroundColor: "#f4f6f5",
          color: "#1c2e37",
          fontFamily: "system-ui, -apple-system, sans-serif",
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "24px",
        }}
      >
        <main id="main-content" style={{ maxWidth: "42rem", width: "100%" }}>
          <p style={{ color: "#234f67", fontSize: "0.875rem", fontWeight: 600, margin: "0 0 8px" }}>
            {siteConfig.name}
          </p>
          <div role="alert" aria-live="polite">
            <h1 style={{ color: "#234f67", fontSize: "2rem", fontWeight: 500, margin: 0 }}>
              {presentation.title}
            </h1>
            <p style={{ color: "#596c74", fontSize: "1rem", lineHeight: 1.7, marginTop: "16px" }}>
              {presentation.message}
            </p>
            {!retryAllowed && presentation.canRetry ? (
              <p style={{ color: "#596c74", fontSize: "0.875rem", marginTop: "12px" }}>
                Automatic retry limit reached. Please open the Quran reader or return home.
              </p>
            ) : null}
            {presentation.digest ? (
              <p style={{ color: "#596c74", fontSize: "0.75rem", marginTop: "12px" }}>
                Reference: <code>{presentation.digest}</code>
              </p>
            ) : null}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "24px" }}>
            {retryAllowed ? (
              <button
                onClick={handleRetry}
                style={{
                  backgroundColor: "#234f67",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "9999px",
                  padding: "10px 20px",
                  fontSize: "0.875rem",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
                type="button"
              >
                Try again
              </button>
            ) : null}
            <a
              href="/quran"
              style={{
                backgroundColor: "#ffffff",
                color: "#234f67",
                border: "1px solid #b7c8ce",
                borderRadius: "9999px",
                padding: "10px 20px",
                fontSize: "0.875rem",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              Open the Quran
            </a>
            {/* Full-document navigation is intentional in global-error because RootLayout may have failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                backgroundColor: "#ffffff",
                color: "#234f67",
                border: "1px solid #b7c8ce",
                borderRadius: "9999px",
                padding: "10px 20px",
                fontSize: "0.875rem",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              Go home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
