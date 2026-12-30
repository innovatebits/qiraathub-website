import { describe, expect, it } from "vitest";
import { APP_VERSION } from "../lib/platform/version";
import {
  getServiceWorkerUrl,
  SERVICE_WORKER_UPDATE_CHECK_INTERVAL_MS,
  shouldCheckForServiceWorkerUpdate,
} from "./PwaRegistrar";

describe("service worker availability", () => {
  it("communicates the rights-checked offline result to the worker", () => {
    expect(getServiceWorkerUrl(false)).toBe(`/sw.js?offline=false&v=${APP_VERSION}`);
    expect(getServiceWorkerUrl(true)).toBe(`/sw.js?offline=true&v=${APP_VERSION}`);
  });

  it("throttles explicit update checks for a long-lived installed app", () => {
    const start = 1_000_000;
    expect(shouldCheckForServiceWorkerUpdate(start, start)).toBe(false);
    expect(
      shouldCheckForServiceWorkerUpdate(start, start + SERVICE_WORKER_UPDATE_CHECK_INTERVAL_MS - 1),
    ).toBe(false);
    expect(
      shouldCheckForServiceWorkerUpdate(start, start + SERVICE_WORKER_UPDATE_CHECK_INTERVAL_MS),
    ).toBe(true);
  });
});
