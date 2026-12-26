import { describe, expect, it } from "vitest";
import { isPlaceholder, legalConfig, legalNav } from "./legal-config";
import { siteConfig, siteDomain } from "./site-config";

describe("legal config", () => {
  it("detects bracketed placeholders", () => {
    expect(isPlaceholder("[to be confirmed]")).toBe(true);
    expect(isPlaceholder("Example Org")).toBe(false);
  });

  it("has no placeholders left and a distinct address per purpose derived from the canonical domain", () => {
    for (const value of [legalConfig.entityName, legalConfig.jurisdiction, legalConfig.supportEmail, legalConfig.privacyEmail, legalConfig.generalEmail, legalConfig.careersEmail]) {
      expect(isPlaceholder(value)).toBe(false);
    }
    expect(legalConfig.entityName).not.toBe(siteConfig.name);
    expect(legalConfig.supportEmail).toBe(`support@${siteDomain}`);
    expect(legalConfig.privacyEmail).toBe(`privacy@${siteDomain}`);
    expect(legalConfig.generalEmail).toBe(`hello@${siteDomain}`);
    expect(legalConfig.careersEmail).toBe(`careers@${siteDomain}`);
    expect(new Set([legalConfig.supportEmail, legalConfig.privacyEmail, legalConfig.generalEmail, legalConfig.careersEmail]).size).toBe(4);
  });

  it("uses an ISO last-updated date", () => {
    expect(legalConfig.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
  });

  it("lists the four required legal routes", () => {
    expect(legalNav.map((link) => link.href)).toEqual(["/privacy", "/terms", "/cookies", "/disclaimer"]);
  });
});
