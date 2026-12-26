import { describe, expect, it } from "vitest";
import { announcement, dismissedStorageKey, getActiveAnnouncement, isSafeLink, type Announcement } from "./announcement-config";

const base: Announcement = { id: "launch-1", message: "We have launched." };
const now = new Date("2026-12-10T12:00:00Z");

describe("announcement config", () => {
  it("ships empty", () => {
    expect(announcement).toBeNull();
    expect(getActiveAnnouncement(null, now)).toBeNull();
  });

  it("returns an active announcement", () => {
    expect(getActiveAnnouncement(base, now)).toEqual(base);
  });

  it("hides blank or expired announcements", () => {
    expect(getActiveAnnouncement({ ...base, message: "  " }, now)).toBeNull();
    expect(getActiveAnnouncement({ ...base, id: "" }, now)).toBeNull();
    expect(getActiveAnnouncement({ ...base, expiresOn: "2026-12-09" }, now)).toBeNull();
    expect(getActiveAnnouncement({ ...base, expiresOn: "2026-12-10" }, now)).not.toBeNull();
    expect(getActiveAnnouncement({ ...base, expiresOn: "not-a-date" }, now)).toBeNull();
  });

  it("accepts only safe links and requires a label", () => {
    expect(isSafeLink("/changelog")).toBe(true);
    expect(isSafeLink("https://example.org/post")).toBe(true);
    expect(isSafeLink("//evil.example")).toBe(false);
    expect(isSafeLink("/\\evil.example")).toBe(false);
    expect(isSafeLink("javascript:alert(1)")).toBe(false);
    expect(isSafeLink("http://example.org")).toBe(false);
    expect(isSafeLink("https://user:pw@example.org")).toBe(false);
    expect(isSafeLink(undefined)).toBe(false);

    expect(getActiveAnnouncement({ ...base, linkHref: "/changelog", linkLabel: "See what is new" }, now)).toMatchObject({
      linkHref: "/changelog",
      linkLabel: "See what is new",
    });
    const unsafe = getActiveAnnouncement({ ...base, linkHref: "javascript:alert(1)", linkLabel: "Click" }, now);
    expect(unsafe).toEqual(base);
    expect(getActiveAnnouncement({ ...base, linkHref: "/changelog" }, now)).toEqual(base);
  });

  it("namespaces the local dismissal key by announcement id", () => {
    expect(dismissedStorageKey("launch-1")).toBe("qiraathub:announcement-dismissed:launch-1");
    expect(dismissedStorageKey("launch-2")).not.toBe(dismissedStorageKey("launch-1"));
  });
});
