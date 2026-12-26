import { describe, expect, it } from "vitest";
import {
  costItems,
  donationLinks,
  getSupporters,
  getSupportLinks,
  isSafeSupportLink,
  serviceNeeds,
  sponsorEmail,
  sponsorPrinciples,
  supporters,
} from "./support-config";

describe("support config", () => {
  it("ships empty so nothing is shown until real values are supplied", () => {
    expect(donationLinks).toHaveLength(0);
    expect(supporters).toHaveLength(0);
  });

  it("accepts only absolute https links without credentials", () => {
    expect(isSafeSupportLink({ label: "Donate", href: "https://example.org/donate" })).toBe(true);
    expect(isSafeSupportLink({ label: "Donate", href: "http://example.org/donate" })).toBe(false);
    expect(isSafeSupportLink({ label: "Donate", href: "javascript:alert(1)" })).toBe(false);
    expect(isSafeSupportLink({ label: "Donate", href: "//example.org" })).toBe(false);
    expect(isSafeSupportLink({ label: "Donate", href: "https://user:pass@example.org" })).toBe(false);
    expect(isSafeSupportLink({ label: "  ", href: "https://example.org" })).toBe(false);
  });

  it("filters unsafe links and blank supporter names", () => {
    expect(
      getSupportLinks([
        { label: "Good", href: "https://example.org" },
        { label: "Bad", href: "ftp://example.org" },
      ]),
    ).toEqual([{ label: "Good", href: "https://example.org" }]);
    expect(getSupporters([{ name: "Aisha" }, { name: " " }])).toEqual([{ name: "Aisha" }]);
  });

  it("publishes no invented amounts in the cost notes", () => {
    for (const cost of costItems) expect(cost.note).not.toMatch(/[$₹€£]\s?\d|\d\s?(USD|INR|EUR|GBP)/u);
  });

  it("lists service needs with no invented amounts and a valid sponsor address", () => {
    expect(serviceNeeds.length).toBeGreaterThan(0);
    for (const need of serviceNeeds) {
      expect(need.title && need.inUse && need.ask).toBeTruthy();
      expect(`${need.inUse} ${need.ask}`).not.toMatch(/[$₹€£]\s?\d|\d\s?(USD|INR|EUR|GBP)/u);
    }
    expect(sponsorEmail).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/u);
    expect(sponsorPrinciples.join(" ")).toMatch(/free/iu);
  });
});
