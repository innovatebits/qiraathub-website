import { describe, expect, it } from "vitest";
import { getApplyMethod, hasInternships, hasOpenings, internshipProgramme, openings } from "./careers-config";
import { buildFeatureFlags } from "../features/features";
import { footerNav, visibleLinks } from "./site-config";

describe("careers config", () => {
  it("ships empty so nothing is published until the owner supplies real opportunities", () => {
    expect(openings).toHaveLength(0);
    expect(internshipProgramme).toBeNull();
    expect(hasOpenings).toBe(false);
    expect(hasInternships).toBe(false);
  });

  it("hides careers and internship links even when their flags are on but there is no content", () => {
    const hrefs = visibleLinks(footerNav, buildFeatureFlags({ pageCareers: "true", pageInternships: "true" })).map((l) => l.href);
    expect(hrefs).not.toContain("/careers");
    expect(hrefs).not.toContain("/internships");
  });
});

describe("getApplyMethod", () => {
  const placeholderEmail = "[Support email: to be confirmed]";

  it("prefers an absolute https application page", () => {
    expect(getApplyMethod("https://example.org/apply", { contactEnabled: true, supportEmail: "jobs@example.test" })).toEqual({
      kind: "url",
      href: "https://example.org/apply",
      label: "Apply",
    });
  });

  it("rejects unsafe urls and falls back to email, then the contact form", () => {
    expect(getApplyMethod("http://example.org", { contactEnabled: false, supportEmail: "jobs@example.test" })?.kind).toBe("email");
    expect(getApplyMethod("javascript:alert(1)", { contactEnabled: true, supportEmail: placeholderEmail })?.kind).toBe("contact");
  });

  it("returns nothing when no safe way to apply exists", () => {
    expect(getApplyMethod(undefined, { contactEnabled: false, supportEmail: placeholderEmail })).toBeUndefined();
  });
});
