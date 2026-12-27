import { describe, expect, it } from "vitest";
import { contactCategories } from "./contact";
import { feedbackTopics } from "./feedback";

describe("feedbackTopics", () => {
  it("only offers values the contact server already accepts, so no database change is needed", () => {
    const allowed = new Set<string>(contactCategories.map((category) => category.value));
    for (const topic of feedbackTopics) expect(allowed.has(topic.value)).toBe(true);
  });

  it("words the topics for feedback", () => {
    expect(feedbackTopics.map((topic) => topic.label)).toContain("Feedback or a suggestion");
  });
});
