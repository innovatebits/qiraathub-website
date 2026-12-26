"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  createVoiceStatus,
  getSpeechRecognition,
  transcriptOf,
  VOICE_LANGUAGES,
  type SpeechRecognitionLike,
  type VoiceLanguage,
} from "@/lib/reader/voice-search";

const subscribe = () => () => {};

type Props = Readonly<{
  /** Called with the live transcript while speaking and the final text when it ends. */
  onTranscript: (text: string, final: boolean) => void;
  /** Called with a short message (or "" to clear) for the caller's status line. */
  onStatus?: (message: string) => void;
}>;

/**
 * Voice search (feature flag `searchVoice`). Uses the browser's Web Speech API, so the browser vendor
 * may process the audio; nothing is recorded or sent by this site. Renders nothing where the API is
 * missing, so the text box keeps working everywhere. Starts only on a click.
 */
export function VoiceSearchButton({ onTranscript, onStatus }: Props) {
  const supported = useSyncExternalStore(subscribe, () => getSpeechRecognition() !== null, () => false);
  const [listening, setListening] = useState(false);
  const [language, setLanguage] = useState<VoiceLanguage>("ar-SA");
  const recognition = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => () => recognition.current?.abort(), []);

  if (!supported) return null;

  function toggle() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Recognition = getSpeechRecognition();
    if (!Recognition) return;
    const instance = new Recognition();
    const status = createVoiceStatus(onStatus);
    instance.lang = language;
    instance.interimResults = true;
    instance.continuous = false;
    instance.maxAlternatives = 1;
    instance.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      onTranscript(transcriptOf(event), last?.isFinal === true);
    };
    instance.onerror = (event) => status.error(event.error);
    instance.onend = () => {
      status.ended();
      setListening(false);
      recognition.current = null;
    };
    recognition.current = instance;
    status.listening();
    setListening(true);
    try {
      instance.start();
    } catch {
      setListening(false);
      status.error("unknown");
    }
  }

  return (
    <>
      <label className="sr-only" htmlFor="voice-search-language">
        Voice search language
      </label>
      <select
        className="voice-search__language"
        disabled={listening}
        id="voice-search-language"
        onChange={(event) => setLanguage(event.currentTarget.value as VoiceLanguage)}
        value={language}
      >
        {VOICE_LANGUAGES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
      <button
        aria-label={listening ? "Stop voice search" : "Search by voice"}
        aria-pressed={listening}
        className={listening ? "qh-icon-button voice-search__button voice-search__button--on" : "qh-icon-button voice-search__button"}
        onClick={toggle}
        type="button"
      >
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <rect height="11" rx="3.5" stroke="currentColor" strokeWidth="1.8" width="7" x="8.5" y="3" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
      </button>
    </>
  );
}
