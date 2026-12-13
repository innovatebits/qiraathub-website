"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveLastPosition } from "@/lib/last-position";
import { recordAyahOpened } from "@/lib/use-reading-goal";
import { AyahAudioPlayer } from "@/components/audio/AyahAudioPlayer";
import type { QuranReaderSurah, QuranSurahDetails, QuranSurahSummary } from "@qiraathub/quran-data/reader";
import type { FeatureFlags } from "@/lib/features";
import { PersonalAyahControls } from "./PersonalAyahControls";
import { StudyAid } from "./StudyAid";
import { OPEN_SETTINGS_EVENT } from "@/components/site/SettingsDrawer";
import { dispatchPersonalAyahCommand, usePersonalAyahState } from "@/lib/personal-ayah-store";
import { useReaderPreferences } from "./ReaderPreferences";
import { VerseMoreMenu } from "./VerseMoreMenu";
import { SurahSwitcher, type SwitcherJuz, type SwitcherPage, type SwitcherSurah } from "./SurahSwitcher";

type SurahReaderV2Props = {
  surah: QuranReaderSurah;
  details?: QuranSurahDetails;
  features: FeatureFlags;
  previousSurah?: QuranSurahSummary;
  nextSurah?: QuranSurahSummary;
  /** Data for the Surah/Juz side panel; the panel is omitted when not given. */
  switcher?: { surahs: readonly SwitcherSurah[]; juz: readonly SwitcherJuz[]; pages?: readonly SwitcherPage[] };
};

type ActionStatus = { ayah: number; message: string } | null;

const PLACE_LABEL = { makkah: "Makkah", madinah: "Madinah" } as const;

function Icon({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <svg aria-hidden="true" className="qr-icon" fill="none" viewBox="0 0 24 24">
      {children}
    </svg>
  );
}

/**
 * Verse-by-verse reader in the quran.com layout (feature flag `readerV2`).
 * Text is the canonical Unicode Uthmani corpus. Page-accurate glyph rendering is a later phase
 * and is blocked on recording the rights for the QPC V2 fonts and data.
 */
export function SurahReaderV2({ surah, details, features, previousSurah, nextSurah, switcher }: SurahReaderV2Props) {
  const { preferences, updatePreference } = useReaderPreferences();
  const [selectedAyah, setSelectedAyah] = useState(1);
  const [status, setStatus] = useState<ActionStatus>(null);
  // Above zero = the audio bar plays on its own; each play request bumps it so the same ayah restarts.
  const [playNonce, setPlayNonce] = useState(0);

  // Device-local only: lets the home page offer "Continue reading".
  useEffect(() => {
    saveLastPosition({ surah: surah.number, ayah: selectedAyah });
    recordAyahOpened({ surah: surah.number, ayah: selectedAyah });
  }, [surah.number, selectedAyah]);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Header artwork exists for surahs 2 to 114 only, and is shown only when both flags allow it.
  const headerImage =
    features.mushafLayout && features.surahHeaders && surah.number > 1
      ? `/surah-headers/surah-${String(surah.number).padStart(3, "0")}.svg`
      : null;
  const flowing = features.mushafLayout && preferences.readingMode === "mushaf";
  const arabicSize = preferences.arabicFontSize === "large" ? "text-4xl" : "text-3xl";
  const showTranslation = features.translations && preferences.translationId !== "none";
  const personal = usePersonalAyahState(surah.number);

  const selectAyah = useCallback((ayahNumber: number, scroll = true) => {
    setSelectedAyah(ayahNumber);
    if (scroll) document.getElementById(`ayah-${ayahNumber}`)?.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(null, "", `#ayah-${ayahNumber}`);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const ayahNumber = Number(window.location.hash.match(/^#ayah-(\d+)$/u)?.[1]);
      const isValidAyah =
        Number.isInteger(ayahNumber) && ayahNumber >= 1 && ayahNumber <= surah.ayahs.length;
      setSelectedAyah(isValidAyah ? ayahNumber : 1);
      if (isValidAyah) document.getElementById(`ayah-${ayahNumber}`)?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [surah]);

  useEffect(() => () => {
    if (statusTimer.current) clearTimeout(statusTimer.current);
  }, []);

  function announce(ayah: number, message: string) {
    setStatus({ ayah, message });
    if (statusTimer.current) clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatus(null), 2500);
  }

  async function copyVerse(ayahNumber: number) {
    const ayah = surah.ayahs[ayahNumber - 1];
    if (!ayah) return;
    const reference = `${surah.nameTransliteration} ${surah.number}:${ayah.number}`;
    const text = [ayah.textUthmani, showTranslation ? ayah.translation : null, reference]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      announce(ayahNumber, "Verse copied");
    } catch {
      announce(ayahNumber, "Copy is unavailable in this browser");
    }
  }

  async function copyVerseLink(ayahNumber: number, path: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      announce(ayahNumber, "Link copied");
    } catch {
      announce(ayahNumber, "Copy is unavailable in this browser");
    }
  }

  async function shareVerse(ayahNumber: number) {
    const url = `${window.location.origin}/surah/${surah.number}#ayah-${ayahNumber}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: `${surah.nameTransliteration} ${surah.number}:${ayahNumber}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      announce(ayahNumber, "Link copied");
    } catch (error) {
      // The user dismissing the share sheet is not an error.
      if (error instanceof DOMException && error.name === "AbortError") return;
      announce(ayahNumber, "Sharing is unavailable in this browser");
    }
  }

  const placeLabel = details ? PLACE_LABEL[details.revelationPlace] : null;
  const translationLabel =
    showTranslation && preferences.translationId === "saheeh-international" ? "Saheeh International" : null;

  return (
    <div className="surah-reader qr-reader">
      <div className="qr-context">
        <div className="qr-context__trail">
          <Link className="qr-context__surah" href="/quran">
            {surah.number}. {surah.nameTransliteration}
          </Link>
          {details?.startJuz ? (
            <Link className="qr-context__chip" href="/juz">
              Juz {details.startJuz}
            </Link>
          ) : null}
          {switcher ? (
            <SurahSwitcher
              currentJuz={details?.startJuz ?? undefined}
              currentSurah={surah.number}
              juz={switcher.juz}
              pages={switcher.pages}
              surahs={switcher.surahs}
            />
          ) : null}
        </div>
        {features.mushafLayout ? (
          <div aria-label="Reading layout" className="qr-tabs" role="tablist">
            <button
              aria-selected={!flowing}
              className="qr-tab"
              onClick={() => updatePreference("readingMode", "continuous")}
              role="tab"
              type="button"
            >
              Verse by Verse
            </button>
            <button
              aria-selected={flowing}
              className="qr-tab"
              onClick={() => updatePreference("readingMode", "mushaf")}
              role="tab"
              type="button"
            >
              Reading
            </button>
          </div>
        ) : null}
      </div>

      <section aria-labelledby="surah-title" className="qr-surah-card">
        <div className="qr-surah-card__main">
          {headerImage ? (
            <figure className="qr-surah-card__art">
              <Image alt="" aria-hidden="true" height={205} loading="eager" src={headerImage} unoptimized width={455} />
              <figcaption>
                Surah header artwork by Naveed Ahmad and Muath Ahmed Ibn-Hassan ·{" "}
                <a href="https://qul.tarteel.ai/resources/font/surah-name-header-svg" rel="noreferrer" target="_blank">
                  QUL source
                </a>
              </figcaption>
            </figure>
          ) : null}
          <h1 className="surah-reader__title qr-surah-card__title" id="surah-title">
            <span>{surah.number}.</span> {surah.nameTransliteration}
          </h1>
          {surah.nameArabic ? (
            <p className="arabic qr-surah-card__arabic" dir="rtl" lang="ar">
              {surah.nameArabic}
            </p>
          ) : null}
          <p className="surah-reader__count qr-surah-card__meta">
            {placeLabel ? `Revealed in ${placeLabel} · ` : ""}
            {surah.ayahCount} ayahs
          </p>
        </div>
        <div className="qr-surah-card__actions">
          {features.audio ? (
            <button
              className="qr-pill"
              onClick={() => {
                selectAyah(1);
                setPlayNonce((value) => value + 1);
              }}
              type="button"
            >
              Listen
            </button>
          ) : null}
          <Link className="qr-pill" href={`/surah/${surah.number}/info`}>
            Info
          </Link>
          <label className="sr-only" htmlFor="jump-to-ayah">
            Jump to ayah
          </label>
          <select
            className="qr-pill qr-pill--select"
            id="jump-to-ayah"
            onChange={(event) => selectAyah(Number(event.currentTarget.value))}
            value={selectedAyah}
          >
            {surah.ayahs.map((ayah) => (
              <option key={ayah.number} value={ayah.number}>
                Ayah {ayah.number}
              </option>
            ))}
          </select>
          {features.readerPreferences ? (
            <button
              className="qr-pill"
              onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))}
              type="button"
            >
              {translationLabel ? `Translation: ${translationLabel}` : "Reading settings"}
            </button>
          ) : null}
        </div>
      </section>

      {features.audio ? (
        <AyahAudioPlayer
          ayahCount={surah.ayahCount}
          ayahNumber={selectedAyah}
          audioEnabled={features.audio}
          autoPlayNonce={playNonce}
          onAyahChange={selectAyah}
          surahNumber={surah.number}
          variant="bar"
        />
      ) : null}

      <div
        className={flowing ? "reader-content qr-verses qr-verses--flowing" : "reader-content qr-verses"}
        data-reading-mode={flowing ? "mushaf" : "continuous"}
      >
        {details?.bismillahText ? (
          <p aria-label="Bismillah" className="arabic qr-bismillah" dir="rtl" lang="ar">
            {details.bismillahText}
          </p>
        ) : null}
        {surah.ayahs.map((ayah) => (
          <article
            aria-label={`Ayah ${ayah.number}`}
            className="ayah-card qr-verse"
            data-selected={ayah.number === selectedAyah}
            id={`ayah-${ayah.number}`}
            key={ayah.number}
          >
            <div className="qr-verse__toolbar">
              <a
                aria-label={`Link to ayah ${surah.number}:${ayah.number}`}
                className="qr-verse__ref"
                href={`#ayah-${ayah.number}`}
                onClick={() => setSelectedAyah(ayah.number)}
              >
                {surah.number}:{ayah.number}
              </a>
              <div className="qr-verse__actions">
                {features.audio ? (
                  <button
                    aria-label={`Play ayah ${ayah.number}`}
                    className="qr-icon-button"
                    onClick={() => {
                      selectAyah(ayah.number, false);
                      setPlayNonce((value) => value + 1);
                    }}
                    type="button"
                  >
                    <Icon>
                      <path d="M8 5.5v13l10-6.5-10-6.5Z" fill="currentColor" />
                    </Icon>
                  </button>
                ) : null}
                {features.bookmarks ? (
                  <button
                    aria-label={personal.bookmarkedAyahs.has(ayah.number) ? `Remove bookmark from ayah ${ayah.number}` : `Bookmark ayah ${ayah.number}`}
                    aria-pressed={personal.bookmarkedAyahs.has(ayah.number)}
                    className="qr-icon-button"
                    onClick={() => {
                      setSelectedAyah(ayah.number);
                      dispatchPersonalAyahCommand({ type: "toggle-bookmark", surahNumber: surah.number, ayahNumber: ayah.number });
                    }}
                    type="button"
                  >
                    <Icon>
                      <path
                        d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-4-6 4V5.5a1 1 0 0 1 1-1Z"
                        fill={personal.bookmarkedAyahs.has(ayah.number) ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeLinejoin="round"
                        strokeWidth="1.7"
                      />
                    </Icon>
                  </button>
                ) : null}
                {features.notes ? (
                  <button
                    aria-label={`Notes for ayah ${ayah.number}${personal.noteCounts[ayah.number] ? ` (${personal.noteCounts[ayah.number]})` : ""}`}
                    className="qr-icon-button"
                    onClick={() => {
                      setSelectedAyah(ayah.number);
                      dispatchPersonalAyahCommand({ type: "open-notes", surahNumber: surah.number, ayahNumber: ayah.number });
                    }}
                    type="button"
                  >
                    <Icon>
                      <path d="M5 19h4l10-10a2.1 2.1 0 0 0-3-3L6 16v3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7" />
                    </Icon>
                    {personal.noteCounts[ayah.number] ? <span className="qr-badge">{personal.noteCounts[ayah.number]}</span> : null}
                  </button>
                ) : null}
                {features.readingProgress ? (
                  <button
                    aria-label={`Save reading position at ayah ${ayah.number}`}
                    className="qr-icon-button"
                    onClick={() => {
                      setSelectedAyah(ayah.number);
                      dispatchPersonalAyahCommand({ type: "save-progress", surahNumber: surah.number, ayahNumber: ayah.number });
                    }}
                    type="button"
                  >
                    <Icon>
                      <path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7" />
                      <circle cx="12" cy="11" r="2" stroke="currentColor" strokeWidth="1.7" />
                    </Icon>
                  </button>
                ) : null}
                <button
                  aria-label={`Copy ayah ${ayah.number}`}
                  className="qr-icon-button"
                  onClick={() => void copyVerse(ayah.number)}
                  type="button"
                >
                  <Icon>
                    <rect height="11" rx="2" stroke="currentColor" strokeWidth="1.7" width="9" x="9" y="9" />
                    <path d="M15 9V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" stroke="currentColor" strokeWidth="1.7" />
                  </Icon>
                </button>
                <button
                  aria-label={`Share ayah ${ayah.number}`}
                  className="qr-icon-button"
                  onClick={() => void shareVerse(ayah.number)}
                  type="button"
                >
                  <Icon>
                    <path d="M12 15V4m0 0L8 8m4-4 4 4M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
                  </Icon>
                </button>
                <VerseMoreMenu
                  ayahNumber={ayah.number}
                  onCopyLink={(path) => void copyVerseLink(ayah.number, path)}
                  surahNumber={surah.number}
                />
              </div>
            </div>
            <p
              className={`arabic ${arabicSize} surah-reader__arabic qr-verse__arabic`}
              dir="rtl"
              lang="ar"
            >
              {ayah.textUthmani}
            </p>
            {features.transliteration && preferences.showTransliteration && ayah.transliteration ? (
              <p className="surah-reader__transliteration qr-verse__transliteration" lang="en-Latn">
                {ayah.transliteration}
              </p>
            ) : null}
            {showTranslation && ayah.translation ? (
              <p className="surah-reader__translation qr-verse__translation">{ayah.translation}</p>
            ) : null}
            {features.tafsir || features.wordByWord ? (
              <StudyAid
                ayahNumber={ayah.number}
                surahNumber={surah.number}
                tafsirEnabled={features.tafsir}
                wordByWordEnabled={features.wordByWord}
              />
            ) : null}
            <p aria-live="polite" className="qr-verse__status" role="status">
              {status?.ayah === ayah.number ? status.message : ""}
            </p>
          </article>
        ))}
      </div>

      {features.bookmarks || features.notes || features.readingProgress ? (
        <PersonalAyahControls ayahNumber={selectedAyah} compact surahNumber={surah.number} />
      ) : null}

      <nav aria-label="Surah navigation" className="qr-surah-nav">
        {previousSurah ? (
          <Link aria-label={`Previous surah: ${previousSurah.nameTransliteration}`} className="qr-pill" href={`/surah/${previousSurah.number}`}>
            ← {previousSurah.nameTransliteration}
          </Link>
        ) : (
          <span />
        )}
        {nextSurah ? (
          <Link aria-label={`Next surah: ${nextSurah.nameTransliteration}`} className="qr-pill" href={`/surah/${nextSurah.number}`}>
            {nextSurah.nameTransliteration} →
          </Link>
        ) : null}
      </nav>
    </div>
  );
}
