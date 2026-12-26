import { describe, expect, it } from "vitest";
import { VERSE_RESOURCE_KINDS as serverKinds, VERSE_RESOURCE_LABELS as serverLabels } from "@qiraathub/quran-data/verse-resources";
import { VERSE_RESOURCE_KINDS, VERSE_RESOURCE_LABELS } from "./verse-resource-types";

describe("client verse-resource types", () => {
  it("match the data package", () => {
    expect([...VERSE_RESOURCE_KINDS]).toEqual([...serverKinds]);
    expect(VERSE_RESOURCE_LABELS).toEqual(serverLabels);
  });
});
