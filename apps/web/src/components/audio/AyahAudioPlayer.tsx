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
};

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

export function AyahAudioPlayer({
  surahNumber,
  ayahNumber,
  ayahCount,
  onAyahChange,
  audioEnabled,
  title = "Ayah recitation",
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
            className="mt-2 block w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2.5"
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
            className="mt-2 block w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2.5"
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