import { describe, expect, it } from "vitest";
import { getSpeechRecognition, transcriptOf, voiceErrorMessage } from "./voice-search";

const result = (transcript: string, isFinal = true) => ({ 0: { transcript }, isFinal });

describe("voice search helpers", () => {
  it("finds the standard or prefixed recognition constructor, or none", () => {
    class Standard {}
    class Prefixed {}
    expect(getSpeechRecognition({ SpeechRecognition: Standard as never })).toBe(Standard);
    expect(getSpeechRecognition({ webkitSpeechRecognition: Prefixed as never })).toBe(Prefixed);
    expect(getSpeechRecognition({})).toBeNull();
    expect(getSpeechRecognition(undefined)).toBeNull();
  });

  it("joins result transcripts, trims them and respects the box limit", () => {
    expect(transcriptOf({ results: [result(" بسم "), result("الله ")] })).toBe("بسم  الله");
    expect(transcriptOf({ results: [result("x".repeat(300))] }, 100)).toHaveLength(100);
    expect(transcriptOf({ results: [] })).toBe("");
  });

  it("explains permission, silence and unknown errors, and stays quiet on abort", () => {
    expect(voiceErrorMessage("not-allowed")).toMatch(/Microphone access is blocked/u);
    expect(voiceErrorMessage("no-speech")).toMatch(/No speech/u);
    expect(voiceErrorMessage("aborted")).toBe("");
    expect(voiceErrorMessage("anything-else")).toMatch(/unavailable/u);
  });
});
