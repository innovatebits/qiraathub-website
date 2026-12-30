"use client";

import { useEffect } from "react";
import { APP_VERSION } from "../lib/platform/version";

export function getServiceWorkerUrl(offlineEnabled: boolean) {
  return `/sw.js?offline=${offlineEnabled ? "true" : "false"}&v=${APP_VERSION}`;
}

/** Minimum gap between explicit update checks for a long-lived installed app. */
export const SERVICE_WORKER_UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export function shouldCheckForServiceWorkerUpdate(lastCheckedAt: number, now: number): boolean {
  return now - lastCheckedAt >= SERVICE_WORKER_UPDATE_CHECK_INTERVAL_MS;
}

export function PwaRegistrar({ offlineRequested }: { offlineRequested: boolean }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let cleanup = () => undefined;

    void navigator.serviceWorker
      .getRegistrations()
      .then(async (registrations) => {
        const hasQiraathubWorker = registrations.some((registration) =>
          [registration.active, registration.installing, registration.waiting].some(
            (worker) => worker !== null && new URL(worker.scriptURL).pathname === "/sw.js",
          ),
        );
        if (!offlineRequested && !hasQiraathubWorker) return;

        let offlineEnabled = false;
        if (offlineRequested) {
          try {
            const response = await fetch("/api/offline-availability", { cache: "no-store" });
            if (response.ok) {
              const result = (await response.json()) as { available?: unknown };
              offlineEnabled = result.available === true;
            }
          } catch {
            offlineEnabled = false;
          }
        }

        return navigator.serviceWorker.register(getServiceWorkerUrl(offlineEnabled), { scope: "/" });
      })
      .then((registration) => {
        if (!registration) return;
        // An installed app can stay open for days; browsers only check for
        // a new worker on navigation (and at most daily), so a deployed fix
        // could strand the reader on stale assets. Check when the app
        // returns to the foreground, throttled. The new worker activates
        // itself (skipWaiting + clients.claim in sw.js); the open page is
        // not reloaded, so the reading position is never lost.
        let lastCheckedAt = Date.now();
        const checkForUpdate = () => {
          if (document.visibilityState !== "visible") return;
          const now = Date.now();
          if (!shouldCheckForServiceWorkerUpdate(lastCheckedAt, now)) return;
          lastCheckedAt = now;
          void registration.update().catch(() => undefined);
        };
        document.addEventListener("visibilitychange", checkForUpdate);
        window.addEventListener("focus", checkForUpdate);
        cleanup = () => {
          document.removeEventListener("visibilitychange", checkForUpdate);
          window.removeEventListener("focus", checkForUpdate);
        };
      })
      .catch(() => undefined);
    return () => cleanup();
  }, [offlineRequested]);

  return null;
}