"use client";

import { useEffect } from "react";
import { APP_VERSION } from "../lib/platform/version";

export function getServiceWorkerUrl(offlineEnabled: boolean) {
  return `/sw.js?offline=${offlineEnabled ? "true" : "false"}&v=${APP_VERSION}`;
}

export function PwaRegistrar({ offlineRequested }: { offlineRequested: boolean }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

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
      .catch(() => undefined);
  }, [offlineRequested]);

  return null;
}