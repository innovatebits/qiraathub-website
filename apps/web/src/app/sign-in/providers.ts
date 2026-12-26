import { featureFlags, type FeatureFlags } from "../../lib/features/features";

export const socialAuthProviders = [
  { id: "google", name: "Google", feature: "authGoogle" },
  { id: "azure", name: "Microsoft", feature: "authMicrosoft" },
  { id: "facebook", name: "Facebook", feature: "authFacebook" },
] as const;

export type SocialAuthProvider = (typeof socialAuthProviders)[number]["id"];

export function getEnabledSocialAuthProviders(flags: FeatureFlags = featureFlags) {
  return socialAuthProviders.filter(({ feature }) => flags[feature]);
}

export function isSocialAuthProvider(
  value: string,
  flags: FeatureFlags = featureFlags,
): value is SocialAuthProvider {
  return socialAuthProviders.some(
    (provider) => provider.id === value && flags[provider.feature],
  );
}
