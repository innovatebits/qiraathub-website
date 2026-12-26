import { describe, expect, it } from "vitest";
import { createVoiceStatus, getSpeechRecognition, transcriptOf, voiceErrorMessage } from "./voice-search";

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

describe("voice status line", () => {
  const track = () => {
    const messages: string[] = [];
    return { messages, status: createVoiceStatus((message) => messages.push(message)) };
  };

  it("clears Listening… when a session ends without an error", () => {
    const { messages, status } = track();
    status.listening();
    status.ended();
    expect(messages).toEqual(["Listening…", ""]);
  });

  it("keeps the error message when the session ends after an error", () => {
    const { messages, status } = track();
    status.listening();
    status.error("no-speech");
    status.ended();
    expect(messages).toEqual(["Listening…", "No speech was heard. Try again."]);
  });

  it("starts each session clean after an earlier error", () => {
    const { messages, status } = track();
    status.error("network");
    status.listening();
    status.ended();
    expect(messages.at(-1)).toBe("");
  });

  it("clears the line when the browser reports an abort", () => {
    const { messages, status } = track();
    status.listening();
    status.error("aborted");
    status.ended();
    expect(messages.at(-1)).toBe("");
  });
});
