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
    accountHub: flags.accountHub && hasEnabledAuthMethod(flags),
    readingHistory: flags.readingHistory && hasEnabledAuthMethod(flags),
    learningPlans: flags.learningPlans && hasEnabledAuthMethod(flags),
  };
}
