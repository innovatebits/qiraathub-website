import { describe, expect, it } from "vitest";
import { getServiceWorkerUrl } from "./PwaRegistrar";

describe("service worker availability", () => {
  it("communicates the rights-checked offline result to the worker", () => {
    expect(getServiceWorkerUrl(false)).toBe("/sw.js?offline=false");
    expect(getServiceWorkerUrl(true)).toBe("/sw.js?offline=true");
  });
});
