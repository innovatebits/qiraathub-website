import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "./features";
import { getCredits } from "./credits";

const ids = (flags: Record<string, string> = {}) => getCredits(buildFeatureFlags(flags)).map((credit) => credit.id);

describe("getCredits", () => {
  it("always credits the Arabic text, surah names and juz sources, and never lists an empty entry", () => {
    const credits = getCredits(buildFeatureFlags({}));
    expect(credits.map((credit) => credit.id)).toEqual(["qul", "quran-com-api", "barlow"]);
    expect(credits[0]?.provides).toEqual(["Arabic text (Uthmani Simple)", "Surah names"]);
    for (const credit of credits) {
      expect(credit.provides.length).toBeGreaterThan(0);
      expect(credit.url).toMatch(/^https:\/\//u);
    }
  });

  it("credits only what is enabled", () => {
    expect(ids({ audio: "true" })).toContain("alquran-cloud");
    expect(ids()).not.toContain("alquran-cloud");
    expect(ids({ translations: "true" })).toContain("saheeh-international");
    expect(ids()).not.toContain("saheeh-international");
  });

  it("lists the reciters that are actually offered", () => {
    const audio = getCredits(buildFeatureFlags({ audio: "true" })).find((credit) => credit.id === "alquran-cloud");
    expect(audio?.provides.join(" ")).toContain("Mishary Rashid Alafasy");
  });

  it("credits the artwork creators only when the artwork can be shown", () => {
    const text = (flags: Record<string, string>) =>
      getCredits(buildFeatureFlags(flags))[0]!.provides.join(" ");
    expect(text({ surahHeaders: "true" })).not.toContain("Naveed Ahmad");
    expect(text({ surahHeaders: "true", mushafLayout: "true" })).toContain("Naveed Ahmad and Muath Ahmed Ibn-Hassan");
  });

  it("credits the font that is in use for the active design", () => {
    expect(ids({ readerV2: "true" })).toContain("figtree");
    expect(ids({ readerV2: "true" })).not.toContain("barlow");
    expect(ids()).toContain("barlow");
  });
});
