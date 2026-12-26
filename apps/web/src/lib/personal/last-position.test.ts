import { describe, expect, it } from "vitest";
import { parseLastPosition } from "./last-position";

describe("parseLastPosition", () => {
  it("reads a valid saved position", () => {
    expect(parseLastPosition('{"surah":2,"ayah":255}')).toEqual({ surah: 2, ayah: 255 });
  });

  it("treats missing, corrupt or out-of-range data as no position", () => {
    for (const raw of [null, "", "{", "[]", '{"surah":0,"ayah":1}', '{"surah":115,"ayah":1}', '{"surah":1,"ayah":0}', '{"surah":"1","ayah":1}', '{"surah":1.5,"ayah":1}', '{"surah":1,"ayah":287}']) {
      expect(parseLastPosition(raw)).toBeNull();
    }
  });
});
