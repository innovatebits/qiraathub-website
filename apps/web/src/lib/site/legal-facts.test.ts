import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "../features/features";
import { getLegalFacts } from "./legal-facts";

describe("legal facts", () => {
  it("reports no accounts or personal features when every auth method is off", () => {
    const facts = getLegalFacts(buildFeatureFlags({ bookmarks: true, notes: true, accountProfile: true }), false);
    expect(facts.accounts).toBe(false);
    expect(facts.personalReading).toBe(false);
    expect(facts.notes).toBe(false);
    expect(facts.preferenceSync).toBe(false);
    expect(facts.analytics).toBe(false);
  });

  it("reports account features only when a sign-in method is on", () => {
    const facts = getLegalFacts(
      buildFeatureFlags({ authGoogle: true, notes: true, readerPreferences: true, accountProfile: true }),
      true,
    );
    expect(facts.accounts).toBe(true);
    expect(facts.socialSignIn).toBe(true);
    expect(facts.emailSignIn).toBe(false);
    expect(facts.notes).toBe(true);
    expect(facts.bookmarks).toBe(false);
    expect(facts.preferenceSync).toBe(true);
    expect(facts.analytics).toBe(true);
  });

  it("tracks third-party and storage capabilities from the flags", () => {
    const facts = getLegalFacts(buildFeatureFlags({ audio: true, offline: true, pageContact: true, translations: true }), false);
    expect(facts.audio).toBe(true);
    expect(facts.offline).toBe(true);
    expect(facts.contactForm).toBe(true);
    expect(facts.companionTexts).toBe(true);
    expect(facts.tafsir).toBe(false);
  });
});
