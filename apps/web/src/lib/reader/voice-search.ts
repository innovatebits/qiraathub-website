/** Minimal typing for the browser Web Speech API, which has no lib.dom types in every TypeScript version. */
export type SpeechRecognitionResultLike = { readonly 0: { readonly transcript: string }; readonly isFinal: boolean };
export type SpeechRecognitionEventLike = { readonly results: ArrayLike<SpeechRecognitionResultLike> };
export type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export const VOICE_LANGUAGES = [
  { code: "ar-SA", label: "Arabic" },
  { code: "en-US", label: "English" },
] as const;

export type VoiceLanguage = (typeof VOICE_LANGUAGES)[number]["code"];

export function getSpeechRecognition(
  scope: { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor } | undefined = typeof window === "undefined"
    ? undefined
    : (window as unknown as { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor }),
): SpeechRecognitionConstructor | null {
  return scope?.SpeechRecognition ?? scope?.webkitSpeechRecognition ?? null;
}

/** Joins the transcript of every result, trimmed and cut to the search box limit. */
export function transcriptOf(event: SpeechRecognitionEventLike, maxLength = 100): string {
  const parts: string[] = [];
  for (let index = 0; index < event.results.length; index += 1) parts.push(event.results[index]![0].transcript);
  return parts.join(" ").trim().slice(0, maxLength);
}

export function voiceErrorMessage(error: string): string {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow it in your browser to search by voice.";
    case "no-speech":
      return "No speech was heard. Try again.";
    case "audio-capture":
      return "No microphone was found.";
    case "network":
      return "Voice search needs a network connection.";
    case "aborted":
      return "";
    default:
      return "Voice search is unavailable right now.";
  }
}

/**
 * Keeps the status line honest for one listening session: "Listening…" is cleared when the session
 * ends unless an error message has replaced it, so it never outlives the microphone.
 */
export function createVoiceStatus(onStatus?: (message: string) => void) {
  let failed = false;
  return {
    listening() {
      failed = false;
      onStatus?.("Listening…");
    },
    error(code: string) {
      failed = true;
      onStatus?.(voiceErrorMessage(code));
    },
    ended() {
      if (!failed) onStatus?.("");
    },
  };
}
