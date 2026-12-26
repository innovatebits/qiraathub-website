import { describe, expect, it, vi } from "vitest";
import { createReadingRecorder } from "./reading-recorder";

function setup(day = "2026-12-14") {
  let clock = 0;
  let currentDay = day;
  const send = vi.fn().mockResolvedValue(undefined);
  const recorder = createReadingRecorder({ send, now: () => clock, today: () => currentDay });
  return { recorder, send, advance: (ms: number) => (clock += ms), setDay: (d: string) => (currentDay = d) };
}

describe("createReadingRecorder", () => {
  it("counts each ayah once per day and sends one batch", async () => {
    const { recorder, send } = setup();
    recorder.note({ surah: 1, ayah: 1 });
    recorder.note({ surah: 1, ayah: 1 });
    recorder.note({ surah: 1, ayah: 2 });
    await recorder.flush();
    expect(send).toHaveBeenCalledWith({ day: "2026-12-14", ayahs: 2, seconds: 0 });
  });

  it("counts time only while recently active", async () => {
    const { recorder, send, advance } = setup();
    recorder.note({ surah: 2, ayah: 1 });
    recorder.tick(5);
    advance(120_000);
    recorder.tick(5); // idle: ignored
    await recorder.flush();
    expect(send).toHaveBeenCalledWith({ day: "2026-12-14", ayahs: 1, seconds: 5 });
  });

  it("sends nothing when there is nothing to send, and swallows send failures", async () => {
    const { recorder, send } = setup();
    await recorder.flush();
    expect(send).not.toHaveBeenCalled();
    send.mockRejectedValueOnce(new Error("offline"));
    recorder.note({ surah: 3, ayah: 1 });
    await expect(recorder.flush()).resolves.toBeUndefined();
  });

  it("flushes the previous day's batch when the day changes", async () => {
    const { recorder, send, setDay } = setup();
    recorder.note({ surah: 1, ayah: 1 });
    setDay("2026-12-15");
    recorder.note({ surah: 1, ayah: 1 });
    await recorder.flush();
    expect(send.mock.calls.map((call) => call[0])).toEqual([
      { day: "2026-12-14", ayahs: 1, seconds: 0 },
      { day: "2026-12-15", ayahs: 1, seconds: 0 },
    ]);
  });
});
