import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "../features/features";
import { faqItems, getFaqItems, getFaqLink } from "./faq";

describe("faq", () => {
  it("has unique ids and non-empty answers", () => {
    const ids = faqItems.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of faqItems) {
      expect(item.question.trim()).not.toBe("");
      expect(item.answer.trim()).not.toBe("");
    }
  });

  it("hides optional items by default and shows them only when their flags are enabled", () => {
    expect(getFaqItems(buildFeatureFlags({})).map((item) => item.id)).toEqual([
      "account-required",
      "accuracy",
      "rights",
      "data",
      "language",
    ]);
    const enabled = buildFeatureFlags({
      accountProfile: "true",
      offline: "true",
      translations: "true",
      audio: "true",
    });
    expect(getFaqItems(enabled).map((item) => item.id)).toEqual(faqItems.map((item) => item.id));
  });

  it("hides questions about disabled features", () => {
    const ids = getFaqItems(buildFeatureFlags({ audio: "false", offline: "false", accountProfile: "false" })).map((item) => item.id);
    expect(ids).not.toContain("audio");
    expect(ids).not.toContain("offline");
    expect(ids).not.toContain("account-benefits");
    expect(ids).not.toContain("delete-account");
    expect(ids).toContain("account-required");
  });

  it("links to the contact page only when it is enabled", () => {
    const accuracy = faqItems.find((item) => item.id === "accuracy")!;
    expect(getFaqLink(accuracy, buildFeatureFlags({}))).toBeUndefined();
    expect(getFaqLink(accuracy, buildFeatureFlags({ pageContact: "true" }))?.href).toBe("/contact");
    const rights = faqItems.find((item) => item.id === "rights")!;
    expect(getFaqLink(rights, buildFeatureFlags({}))?.href).toBe("/disclaimer");
  });

  it("does not claim rights clearance, and describes deletion only behind the account flag", () => {
    const text = faqItems.map((item) => item.answer).join(" ");
    expect(text).toContain("no clearance is claimed");
    const deletion = faqItems.find((item) => item.id === "delete-account")!;
    expect(deletion.requires).toContain("accountProfile");
    expect(deletion.answer).toContain("cannot be undone");
  });
});
