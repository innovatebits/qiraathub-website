import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "../../lib/features/features";
import { getEnabledSocialAuthProviders, isSocialAuthProvider, socialAuthProviders } from "./providers";

describe("social sign-in providers", () => {
  it("defines Google, Microsoft and Facebook with independent feature flags", () => {
    expect(socialAuthProviders).toEqual([
      { id: "google", name: "Google", feature: "authGoogle" },
      { id: "azure", name: "Microsoft", feature: "authMicrosoft" },
      { id: "facebook", name: "Facebook", feature: "authFacebook" },
    ]);
  });

  it("keeps social sign-in off by default until each provider is configured", () => {
    expect(getEnabledSocialAuthProviders()).toEqual([]);
  });

  it("keeps social sign-in off unless each provider flag is on", () => {
    expect(getEnabledSocialAuthProviders(buildFeatureFlags({}))).toEqual([]);
    const flags = buildFeatureFlags({ authGoogle: "true", authMicrosoft: "true" });
    expect(getEnabledSocialAuthProviders(flags).map(({ id }) => id)).toEqual(["google", "azure"]);
    expect(isSocialAuthProvider("google", flags)).toBe(true);
    expect(isSocialAuthProvider("azure", flags)).toBe(true);
    expect(isSocialAuthProvider("facebook", flags)).toBe(false);
    expect(isSocialAuthProvider("email", flags)).toBe(false);
    expect(isSocialAuthProvider("unknown", flags)).toBe(false);
  });
});
