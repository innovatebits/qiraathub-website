import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSwitcherData } from "./switcher-data";

afterEach(() => vi.unstubAllEnvs());

describe("buildSwitcherData", () => {
  it("includes 114 surahs, 30 juz and 604 pages, including in production builds", () => {
    vi.stubEnv("NODE_ENV", "production");
    const data = buildSwitcherData();
    expect(data.surahs).toHaveLength(114);
    expect(data.juz).toHaveLength(30);
    expect(data.pages).toHaveLength(604);
  });

  it("labels each page with its first verse", () => {
    const { pages } = buildSwitcherData();
    expect(pages[0]).toMatchObject({ number: 1, surah: 1, ayah: 1, meta: expect.stringContaining("1:1") });
    expect(pages[2]).toMatchObject({ number: 3, surah: 2, ayah: 6, meta: expect.stringContaining("2:6") });
  });
});
