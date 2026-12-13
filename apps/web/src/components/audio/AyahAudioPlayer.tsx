"use client";

import { useEffect, useRef, useState } from "react";
import {
  getAyahAudioUrl,
  getStreamableQuranAudioReciters,
  QURAN_AUDIO_RECITERS,
  QURAN_AUDIO_SOURCE,
} from "@qiraathub/quran-data/audio";

type AyahAudioPlayerProps = {
  surahNumber: number;
  ayahNumber: number;
  ayahCount: number;
  onAyahChange: (ayahNumber: number) => void;
  audioEnabled: boolean;
  title?: string;
  /** "bar" is the compact sticky player for the redesigned reader (feature flag `readerV2`). */
  variant?: "card" | "bar";
  /**
   * Playback starts on its own while this is above zero, and a new value restarts the current ayah.
   * Playback then continues to the next ayah when one finishes (unless "Repeat ayah" is on).
   */
  autoPlayNonce?: number;
};

/** The ayah to move to when one finishes, or null to stop. Exported for tests. */
export function ayahAfterEnded(ayahNumber: number, ayahCount: number, autoPlaying: boolean, repeat: boolean) {
  return autoPlaying && !repeat && ayahNumber < ayahCount ? ayahNumber + 1 : null;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

export function AyahAudioPlayer({
  surahNumber,
  ayahNumber,
  ayahCount,
  onAyahChange,
  audioEnabled,
  title = "Ayah recitation",
  variant = "card",
  autoPlayNonce = 0,
}: AyahAudioPlayerProps) {
  const [reciterId, setReciterId] = useState(QURAN_AUDIO_RECITERS[0]?.identifier ?? "");
  const [playbackRate, setPlaybackRate] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const reciters = audioEnabled ? getStreamableQuranAudioReciters() : [];
  const reciter = reciters.find((item) => item.identifier === reciterId) ?? reciters[0];
  const audioUrl = reciter
    ? getAyahAudioUrl(surahNumber, ayahNumber, reciter.identifier, audioEnabled)
    : undefined;
  const unavailable = audioUrl !== undefined && failedUrl === audioUrl;

  useEffect(() => {
    const updateOnlineState = () => setIsOnline(navigator.onLine);
    const frame = window.requestAnimationFrame(updateOnlineState);
    window.addEventListener("online", updateOnlineState);
    window.addEventListener("offline", updateOnlineState);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("online", updateOnlineState);
      window.removeEventListener("offline", updateOnlineState);
    };
  }, []);

  if (!audioEnabled || !reciter) {
    return (
      <p className="audio-unavailable mt-5" role="status">
        Recitation is not available right now.
      </p>
    );
  }

  const autoPlaying = autoPlayNonce > 0;
  const statusText = !isOnline
    ? "Audio streaming needs an internet connection and is not available offline."
    : unavailable
      ? "This stream is unavailable right now. Try another reciter or continue reading."
      : `${reciter.englishName} recitation is streamed from AlQuran Cloud.`;

  if (variant === "bar") {
    return (
      <section aria-label="Ayah recitation" className="audio-bar">
        <div className="audio-bar__main">
          <button
            aria-label="Previous ayah"
            className="qr-icon-button"
            disabled={ayahNumber <= 1}
            onClick={() => onAyahChange(ayahNumber - 1)}
            type="button"
          >
            <svg aria-hidden="true" className="qr-icon" fill="none" viewBox="0 0 24 24">
              <path d="m15 6-6 6 6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
          </button>
          <span className="audio-bar__label">
            {title} · {surahNumber}:{ayahNumber}
            <span className="audio-bar__of"> of {ayahCount}</span>
          </span>
          {isOnline && audioUrl ? (
            <audio
              key={`${audioUrl}:${autoPlaying ? autoPlayNonce : 0}`}
              ref={audioRef}
              aria-label={`Recitation for ayah ${ayahNumber}`}
              autoPlay={autoPlaying}
              className="audio-bar__audio"
              controls
              loop={repeat}
              onEnded={() => {
                const next = ayahAfterEnded(ayahNumber, ayahCount, autoPlaying, repeat);
                if (next !== null) onAyahChange(next);
              }}
              onError={() => {
                if (audioUrl) setFailedUrl(audioUrl);
              }}
              onLoadedMetadata={(event) => {
                event.currentTarget.playbackRate = playbackRate;
                setFailedUrl(null);
              }}
              preload="none"
              src={audioUrl}
            />
          ) : (
            <span className="audio-bar__audio audio-bar__offline">Recitation is unavailable offline.</span>
          )}
          <button
            aria-label="Next ayah"
            className="qr-icon-button"
            disabled={ayahNumber >= ayahCount}
            onClick={() => onAyahChange(ayahNumber + 1)}
            type="button"
          >
            <svg aria-hidden="true" className="qr-icon" fill="none" viewBox="0 0 24 24">
              <path d="m9 6 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
          </button>
        </div>
        <details className="audio-bar__options">
          <summary>Playback options</summary>
          <div className="audio-bar__fields">
            <label htmlFor={`bar-reciter-${surahNumber}`}>
              Reciter
              <select
                id={`bar-reciter-${surahNumber}`}
                onChange={(event) => setReciterId(event.currentTarget.value)}
                value={reciter.identifier}
              >
                {reciters.map((item) => (
                  <option key={item.identifier} value={item.identifier}>
                    {item.englishName} · {item.style}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor={`bar-rate-${surahNumber}`}>
              Speed
              <select
                id={`bar-rate-${surahNumber}`}
                onChange={(event) => {
                  const rate = Number(event.currentTarget.value);
                  setPlaybackRate(rate);
                  if (audioRef.current) audioRef.current.playbackRate = rate;
                }}
                value={playbackRate}
              >
                {PLAYBACK_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}×
                  </option>
                ))}
              </select>
            </label>
            <label className="audio-bar__check">
              <input checked={repeat} onChange={(event) => setRepeat(event.currentTarget.checked)} type="checkbox" />
              Repeat ayah
            </label>
          </div>
          <p aria-live="polite" className="audio-bar__status" role="status">
            {statusText}{" "}
            <a href={QURAN_AUDIO_SOURCE.documentationUrl} rel="noreferrer" target="_blank">
              AlQuran Cloud source details
            </a>
          </p>
        </details>
      </section>
    );
  }

  return (
    <section aria-label="Ayah recitation" className="audio-player mt-5">
      <div className="audio-player__heading">
        <h2>{title}</h2>
        <span className="audio-player__position-label">Ayah {ayahNumber} of {ayahCount}</span>
      </div>
      <div className="audio-player__position">
        <progress aria-label="Selected ayah position" max={ayahCount} value={ayahNumber} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-[var(--ink)]" htmlFor={`reciter-${surahNumber}`}>
          Reciter
          <select
            className="mt-2 block w-full field px-3 py-2.5"
            id={`reciter-${surahNumber}`}
            onChange={(event) => setReciterId(event.currentTarget.value)}
            value={reciter.identifier}
          >
            {reciters.map((item) => (
              <option key={item.identifier} value={item.identifier}>
                {item.englishName} · {item.style}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-[var(--ink)]" htmlFor={`playback-rate-${surahNumber}`}>
          Playback speed
          <select
            className="mt-2 block w-full field px-3 py-2.5"
            id={`playback-rate-${surahNumber}`}
            onChange={(event) => {
              const rate = Number(event.currentTarget.value);
              setPlaybackRate(rate);
              if (audioRef.current) audioRef.current.playbackRate = rate;
            }}
            value={playbackRate}
          >
            {PLAYBACK_RATES.map((rate) => (
              <option key={rate} value={rate}>
                {rate}×
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          className="personal-actions__button disabled:opacity-50"
          disabled={ayahNumber <= 1}
          onClick={() => onAyahChange(ayahNumber - 1)}
          type="button"
        >
          Previous ayah
        </button>
        <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
          <input checked={repeat} onChange={(event) => setRepeat(event.currentTarget.checked)} type="checkbox" />
          Repeat ayah
        </label>
        <button
          className="personal-actions__button disabled:opacity-50"
          disabled={ayahNumber >= ayahCount}
          onClick={() => onAyahChange(ayahNumber + 1)}
          type="button"
        >
          Next ayah
        </button>
      </div>

      {isOnline && audioUrl ? (
        <audio
          key={audioUrl}
          ref={audioRef}
          aria-label={`Recitation for ayah ${ayahNumber}`}
          className="mt-4 w-full"
          controls
          loop={repeat}
          onError={() => {
            if (audioUrl) setFailedUrl(audioUrl);
          }}
          onLoadedMetadata={(event) => {
            event.currentTarget.playbackRate = playbackRate;
            setFailedUrl(null);
          }}
          preload="none"
          src={audioUrl}
        />
      ) : null}

      <p aria-live="polite" className="mt-3 text-xs leading-5 text-[var(--muted)]" role="status">
        {!isOnline
          ? "Audio streaming needs an internet connection and is not available offline."
          : unavailable
            ? "This stream is unavailable right now. Try another reciter or continue reading."
            : `${reciter.englishName} recitation is streamed from AlQuran Cloud.`}
      </p>
      <a
        className="mt-2 inline-block text-xs font-medium text-[var(--green)] underline underline-offset-2"
        href={QURAN_AUDIO_SOURCE.documentationUrl}
        rel="noreferrer"
        target="_blank"
      >
        AlQuran Cloud source details
      </a>
    </section>
  );
}