import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "../features/features";
import { getHelpTopics } from "./help";

const topics = (flags: Record<string, string> = {}) => getHelpTopics(buildFeatureFlags(flags));
const ids = (flags: Record<string, string> = {}) => topics(flags).map((topic) => topic.id);

describe("getHelpTopics", () => {
  it("always explains reading, and nothing for features that are off", () => {
    expect(ids()).toEqual(["reading", "place"]);
  });

  it("adds a topic only when its feature is on", () => {
    expect(ids({ audio: "true" })).toContain("listening");
    expect(ids({ search: "true" })).toContain("searching");
    expect(ids({ readerPreferences: "true" })).toContain("settings");
    expect(ids({ offline: "true" })).toContain("offline");
    expect(ids()).not.toContain("listening");
  });

  it("mentions the verse menu, and the reading tabs only when mushaf layout is on", () => {
    const plain = topics()[0]!.steps.join(" ");
    expect(plain).toContain("···");
    expect(plain).not.toContain("Verse by Verse");
    const rich = topics({ mushafLayout: "true" })[0]!.steps.join(" ");
    expect(rich).toContain("Verse by Verse");
  });

  it("describes the account topic only with a sign-in method and an account feature", () => {
    expect(ids({ bookmarks: "true" })).not.toContain("account");
    expect(ids({ authEmailPassword: "true" })).not.toContain("account");
    const flags = { authEmailPassword: "true", bookmarks: "true", notes: "true" };
    const account = topics(flags).find((topic) => topic.id === "account");
    expect(account?.steps[0]).toBe("Sign in to save bookmarks, notes.");
  });

  it("has unique ids and no empty topics", () => {
    const all = topics({ audio: "true", search: "true", readerPreferences: "true", offline: "true" });
    expect(new Set(all.map((topic) => topic.id)).size).toBe(all.length);
    for (const topic of all) expect(topic.steps.length).toBeGreaterThan(0);
  });
});
