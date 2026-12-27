import { describe, expect, it } from "vitest";
import { APP_VERSION } from "../lib/platform/version";
import { getServiceWorkerUrl } from "./PwaRegistrar";

describe("service worker availability", () => {
  it("communicates the rights-checked offline result to the worker", () => {
    expect(getServiceWorkerUrl(false)).toBe(`/sw.js?offline=false&v=${APP_VERSION}`);
    expect(getServiceWorkerUrl(true)).toBe(`/sw.js?offline=true&v=${APP_VERSION}`);
  });
});
