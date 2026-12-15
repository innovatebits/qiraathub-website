"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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
  /** Transliterated surah name shown on the dock ("Al-Fātiĥah"); the dock falls back to the surah number. */
  surahName?: string;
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

type MediaState = { key: string; playing: boolean; waiting: boolean; time: number; duration: number };

/** m:ss for the dock's elapsed and total time; a dash while the length is unknown. */
export function formatClock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function DockIcon({ children, filled = false }: { children: ReactNode; filled?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="audio-bar__icon"
      fill={filled ? "currentColor" : "none"}
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  );
}

export function AyahAudioPlayer({
  surahNumber,
  ayahNumber,
  ayahCount,
  onAyahChange,
  audioEnabled,
  title = "Ayah recitation",
  surahName,
  variant = "card",
  autoPlayNonce = 0,
}: AyahAudioPlayerProps) {
  const [reciterId, setReciterId] = useState(QURAN_AUDIO_RECITERS[0]?.identifier ?? "");
  const [playbackRate, setPlaybackRate] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [media, setMedia] = useState<MediaState>({ key: "", playing: false, waiting: false, time: 0, duration: 0 });
  const audioRef = useRef<HTMLAudioElement>(null);
  const optionsRef = useRef<HTMLDetailsElement>(null);
  const reciters = audioEnabled ? getStreamableQuranAudioReciters() : [];
  const reciter = reciters.find((item) => item.identifier === reciterId) ?? reciters[0];
  const audioUrl = reciter
    ? getAyahAudioUrl(surahNumber, ayahNumber, reciter.identifier, audioEnabled)
    : undefined;
  const unavailable = audioUrl !== undefined && failedUrl === audioUrl;
  // Pressing play on the dock also keeps going through the surah, not only the "Listen" button.
  const [keepPlaying, setKeepPlaying] = useState(false);
  const autoPlaying = autoPlayNonce > 0 || keepPlaying;
  // Playback state belongs to one <audio> element; a new ayah or reciter remounts it, so state from another key reads as idle.
  const audioKey = `${audioUrl}:${autoPlaying ? autoPlayNonce : 0}`;
  const idle: MediaState = { key: audioKey, playing: false, waiting: false, time: 0, duration: 0 };
  const current = media.key === audioKey ? media : idle;
  const patchMedia = (patch: Partial<MediaState>) =>
    setMedia((previous) => ({ ...(previous.key === audioKey ? previous : idle), ...patch, key: audioKey }));

  useEffect(() => {
    if (variant !== "bar") return undefined;
    const details = optionsRef.current;
    if (!details) return undefined;
    const closeOnOutside = (event: PointerEvent) => {
      if (details.open && !details.contains(event.target as Node)) details.open = false;
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (details.open && event.key === "Escape") {
        details.open = false;
        details.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [variant]);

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

  const statusText = !isOnline
    ? "Audio streaming needs an internet connection and is not available offline."
    : unavailable
      ? "This stream is unavailable right now. Try another reciter or continue reading."
      : `${reciter.englishName} recitation is streamed from AlQuran Cloud.`;

  if (variant === "bar") {
    const canPlay = isOnline && Boolean(audioUrl);
    const progress = current.duration > 0 ? Math.min(100, (current.time / current.duration) * 100) : 0;
    const problem = !isOnline
      ? "Offline: recitation needs a connection"
      : unavailable
        ? "Stream unavailable. Try another reciter"
        : null;
    const togglePlay = () => {
      const element = audioRef.current;
      if (!element) return;
      if (element.paused) {
        setKeepPlaying(true);
        void element.play().catch(() => undefined);
      } else {
        setKeepPlaying(false);
        element.pause();
      }
    };

    return (
      <section
        aria-label="Ayah recitation"
        className="audio-bar"
        data-playing={current.playing}
        data-state={problem ? "problem" : current.waiting ? "loading" : current.playing ? "playing" : "idle"}
      >
        <div className="audio-bar__info">
          <span className="audio-bar__name">{surahName ?? `Surah ${surahNumber}`}</span>
          <span className="audio-bar__meta" data-tone={problem ? "warn" : undefined}>
            {problem ?? (
              <>
                Ayah {ayahNumber} of {ayahCount} · {reciter.englishName}
              </>
            )}
          </span>
        </div>

        <div className="audio-bar__transport">
          <button
            aria-label="Previous ayah"
            className="audio-bar__step"
            disabled={ayahNumber <= 1}
            onClick={() => onAyahChange(ayahNumber - 1)}
            type="button"
          >
            <DockIcon>
              <path d="M7 5v14" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              <path d="M18 5.8v12.4a.6.6 0 0 1-.92.5l-8.6-6.2a.6.6 0 0 1 0-1l8.6-6.2a.6.6 0 0 1 .92.5Z" fill="currentColor" />
            </DockIcon>
          </button>
          <button
            aria-busy={current.waiting}
            aria-label={current.playing ? "Pause recitation" : "Play recitation"}
            className="audio-bar__play"
            disabled={!canPlay}
            onClick={togglePlay}
            type="button"
          >
            {current.playing ? (
              <DockIcon filled>
                <rect height="14" rx="1.4" width="4.2" x="6" y="5" />
                <rect height="14" rx="1.4" width="4.2" x="13.8" y="5" />
              </DockIcon>
            ) : (
              <DockIcon filled>
                <path d="M8.5 5.6v12.8a.9.9 0 0 0 1.38.76l10.1-6.4a.9.9 0 0 0 0-1.52L9.88 4.84A.9.9 0 0 0 8.5 5.6Z" />
              </DockIcon>
            )}
          </button>
          <button
            aria-label="Next ayah"
            className="audio-bar__step"
            disabled={ayahNumber >= ayahCount}
            onClick={() => onAyahChange(ayahNumber + 1)}
            type="button"
          >
            <DockIcon>
              <path d="M17 5v14" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              <path d="M6 5.8v12.4a.6.6 0 0 0 .92.5l8.6-6.2a.6.6 0 0 0 0-1L6.92 5.3a.6.6 0 0 0-.92.5Z" fill="currentColor" />
            </DockIcon>
          </button>
        </div>

        <div className="audio-bar__scrub">
          <span aria-hidden="true" className="audio-bar__time">
            {formatClock(current.time)}
          </span>
          <input
            aria-label="Seek within ayah"
            aria-valuetext={`${formatClock(current.time)} of ${current.duration > 0 ? formatClock(current.duration) : "unknown length"}`}
            className="audio-bar__range"
            disabled={!canPlay || current.duration <= 0}
            max={current.duration > 0 ? current.duration : 1}
            min={0}
            onChange={(event) => {
              const next = Number(event.currentTarget.value);
              if (audioRef.current) audioRef.current.currentTime = next;
              patchMedia({ time: next });
            }}
            step={0.05}
            style={{ "--audio-progress": `${progress}%` } as React.CSSProperties}
            type="range"
            value={current.time}
          />
          <span aria-hidden="true" className="audio-bar__time">
            {current.duration > 0 ? formatClock(current.duration) : "–:––"}
          </span>
        </div>

        <div className="audio-bar__tools">
          <button
            aria-label="Repeat ayah"
            aria-pressed={repeat}
            className="audio-bar__tool"
            onClick={() => setRepeat((value) => !value)}
            type="button"
          >
            <DockIcon>
              <path
                d="M4 11V9.5A2.5 2.5 0 0 1 6.5 7H18m0 0-2.6-2.6M18 7l-2.6 2.6M20 13v1.5a2.5 2.5 0 0 1-2.5 2.5H6m0 0 2.6 2.6M6 17l2.6-2.6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </DockIcon>
          </button>
          <details className="audio-bar__options" ref={optionsRef}>
            <summary aria-label="Playback options" className="audio-bar__tool">
              <DockIcon>
                <path
                  d="M5 8h9m4 0h1M5 16h1m4 0h9M16 5.5v5M8 13.5v5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                />
              </DockIcon>
            </summary>
            <div className="audio-bar__panel">
              <label className="audio-bar__field" htmlFor={`bar-reciter-${surahNumber}`}>
                <span>Reciter</span>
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
              <div aria-label="Playback speed" className="audio-bar__field" role="radiogroup">
                <span aria-hidden="true">Speed</span>
                <div className="audio-bar__speeds">
                  {PLAYBACK_RATES.map((rate) => (
                    <label className="audio-bar__speed" key={rate}>
                      <input
                        checked={playbackRate === rate}
                        name={`bar-rate-${surahNumber}`}
                        onChange={() => {
                          setPlaybackRate(rate);
                          if (audioRef.current) audioRef.current.playbackRate = rate;
                        }}
                        type="radio"
                        value={rate}
                      />
                      <span>{rate}×</span>
                    </label>
                  ))}
                </div>
              </div>
              <p className="audio-bar__source">
                Streamed from AlQuran Cloud.{" "}
                <a href={QURAN_AUDIO_SOURCE.documentationUrl} rel="noreferrer" target="_blank">
                  AlQuran Cloud source details
                </a>
              </p>
            </div>
          </details>
        </div>

        {canPlay ? (
          <audio
            key={audioKey}
            ref={audioRef}
            aria-label={`Recitation for ayah ${ayahNumber}`}
            autoPlay={autoPlaying}
            className="audio-bar__audio"
            loop={repeat}
            onDurationChange={(event) => patchMedia({ duration: event.currentTarget.duration })}
            onEnded={() => {
              patchMedia({ playing: false });
              const next = ayahAfterEnded(ayahNumber, ayahCount, autoPlaying, repeat);
              if (next !== null) onAyahChange(next);
              else setKeepPlaying(false);
            }}
            onError={() => {
              if (audioUrl) setFailedUrl(audioUrl);
              patchMedia({ playing: false, waiting: false });
            }}
            onLoadedMetadata={(event) => {
              event.currentTarget.playbackRate = playbackRate;
              setFailedUrl(null);
              patchMedia({ duration: event.currentTarget.duration });
            }}
            onPause={() => patchMedia({ playing: false })}
            onPlay={() => patchMedia({ playing: true })}
            onPlaying={() => patchMedia({ playing: true, waiting: false })}
            onTimeUpdate={(event) => patchMedia({ time: event.currentTarget.currentTime })}
            onWaiting={() => patchMedia({ waiting: true })}
            preload="none"
            src={audioUrl}
          />
        ) : null}
        <p aria-live="polite" className="sr-only" role="status">
          {statusText}
        </p>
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