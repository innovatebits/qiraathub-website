import {
  featureFlags,
  hasEnabledAuthMethod,
  type FeatureFlags,
} from "./features";

export function getFeatureAvailability(
  flags: FeatureFlags = featureFlags,
): FeatureFlags {
  return {
    ...flags,
    accountProfile: flags.accountProfile && hasEnabledAuthMethod(flags),
  };
}
