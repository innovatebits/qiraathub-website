"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveLastPosition } from "@/lib/last-position";
import { recordAyahOpened } from "@/lib/use-reading-goal";
import { useRecordReading } from "@/lib/use-record-reading";
import { AyahAudioPlayer } from "@/components/audio/AyahAudioPlayer";
import type {
  QuranReaderSurah,
  QuranSurahDetails,
  QuranSurahSummary,
} from "@qiraathub/quran-data/reader";
import type { FeatureFlags } from "@/lib/features";
import { PersonalAyahControls } from "./PersonalAyahControls";
import { StudyAid } from "./StudyAid";
import { VerseResources, type TafsirChoice } from "./VerseResources";
import {
  loadTranslationFile,
  loadTransliterationFile,
  useExtraTransliterationId,
  useExtraTranslationId,
} from "@/lib/extra-translation";
import { TranslationSelect } from "@/components/site/SettingsDrawer";
import { OPEN_SETTINGS_EVENT } from "@/lib/reader-events";
import {
  dispatchPersonalAyahCommand,
  usePersonalAyahState,
} from "@/lib/personal-ayah-store";
import { useReaderPreferences } from "./ReaderPreferences";
import {
  arabicSizeRem,
  translationSizeRem,
  useReaderDisplay,
  wordSizeRem,
} from "@/lib/reader-display";
import { VerseMoreMenu } from "./VerseMoreMenu";
import {
  SurahSwitcher,
  type SwitcherJuz,
  type SwitcherPage,
  type SwitcherSurah,
} from "./SurahSwitcher";
import { describeLocation, type AyahLocation } from "@/lib/ayah-locations";
import type { SurahGlyphs } from "@/lib/glyph-data";

type SurahReaderV2Props = {
  surah: QuranReaderSurah;
  details?: QuranSurahDetails;
  features: FeatureFlags;
  previousSurah?: QuranSurahSummary;
  nextSurah?: QuranSurahSummary;
  /** Data for the Surah/Juz side panel; the panel is omitted when not given. */
  switcher?: {
    surahs: readonly SwitcherSurah[];
    juz: readonly SwitcherJuz[];
    pages?: readonly SwitcherPage[];
  };
  /** Page, Juz and Hizb per ayah (index 0 = ayah 1) for the centre of the context bar. */
  locations?: readonly AyahLocation[];
  /** English meaning of the surah name ("The Opener"); shown only when the data has been imported. */
  translatedName?: string;
  /** Short English introduction to the surah; shown only when the data has been imported. */
  description?: string;
  /** QPC V2 glyph words per ayah. When given, the Arabic is drawn from the per-page fonts in `glyphFonts`. */
  glyphs?: SurahGlyphs;
  /** Downloaded translations the reader can switch to (device-local choice); omitted when none were imported. */
  translationChoices?: readonly { id: string; name: string; language: string; rtl: boolean }[];
  /** Downloaded transliterations (device-local choice); the bundled English one is used when none is chosen. */
  transliterationChoices?: readonly {
    id: string;
    name: string;
    language: string;
  }[];
  /** Tafsirs with per-surah files; the Tafsirs tab shows a picker over them when given. */
  tafsirSources?: readonly TafsirChoice[];
  glyphFonts?: readonly { page: number; url: string }[];
  /** English gloss of each word per ayah (index 0 = word 1); drives the inline word-by-word display. */
  wordGlosses?: Readonly<Record<number, readonly (string | null)[]>>;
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
export function SurahReaderV2({
  surah,
  details,
  features,
  previousSurah,
  nextSurah,
  switcher,
  locations,
  translatedName,
  description,
  glyphs,
  glyphFonts,
  tafsirSources,
  translationChoices,
  transliterationChoices,
  wordGlosses,
}: SurahReaderV2Props) {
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
  // Signed-in readers only (and only with `readingHistory` on): adds to the day totals shown in Reading History.
  useRecordReading({ surah: surah.number, ayah: selectedAyah });
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Header artwork exists for surahs 2 to 114 only, and is shown only when both flags allow it.
  const headerImage =
    features.mushafLayout && features.surahHeaders && surah.number > 1
      ? `/surah-headers/surah-${String(surah.number).padStart(3, "0")}.svg`
      : null;
  const flowing = features.mushafLayout && preferences.readingMode === "mushaf";
  const display = useReaderDisplay();
  const showTranslation =
    features.translations && preferences.translationId !== "none";
  const flowingTranslation =
    showTranslation && display.translationLayout === "text";
  const wordsBelow = display.wordBelow.includes("translation");
  const wordsHover = display.wordHover.includes("translation");
  const extraId = useExtraTranslationId();
  const extra = translationChoices?.find((item) => item.id === extraId);
  const [extraText, setExtraText] = useState<{
    id: string;
    texts: Record<string, string> | null;
  } | null>(null);
  const personal = usePersonalAyahState(surah.number);

  useEffect(() => {
    if (!extra || !showTranslation) return;
    let active = true;
    loadTranslationFile(extra.id, surah.number)
      .then((texts) => active && setExtraText({ id: extra.id, texts }))
      // A failed load leaves the verse without a translation rather than showing the wrong language.
      .catch(() => active && setExtraText({ id: extra.id, texts: null }));
    return () => {
      active = false;
    };
  }, [extra, showTranslation, surah.number]);
  const showTransliteration =
    features.transliteration && preferences.showTransliteration;
  const translitId = useExtraTransliterationId();
  const translit = transliterationChoices?.find(
    (item) => item.id === translitId,
  );
  const [translitText, setTranslitText] = useState<{
    id: string;
    texts: Record<string, string> | null;
  } | null>(null);
  useEffect(() => {
    if (!translit || !showTransliteration) return;
    let active = true;
    loadTransliterationFile(translit.id, surah.number)
      .then((texts) => active && setTranslitText({ id: translit.id, texts }))
      .catch(() => active && setTranslitText({ id: translit.id, texts: null }));
    return () => {
      active = false;
    };
  }, [translit, showTransliteration, surah.number]);
  const translitTexts =
    translit && translitText?.id === translit.id
      ? translitText.texts
      : undefined;
  const transliterationFor = (ayah: {
    number: number;
    transliteration: string | null;
  }) =>
    translit
      ? (translitTexts?.[String(ayah.number)] ?? null)
      : ayah.transliteration;
  const extraTexts =
    extra && extraText?.id === extra.id ? extraText.texts : undefined;
  const translationFor = (ayah: {
    number: number;
    translation: string | null;
  }) =>
    extra ? (extraTexts?.[String(ayah.number)] ?? null) : ayah.translation;

  const selectAyah = useCallback((ayahNumber: number, scroll = true) => {
    setSelectedAyah(ayahNumber);
    if (scroll)
      document
        .getElementById(`ayah-${ayahNumber}`)
        ?.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(null, "", `#ayah-${ayahNumber}`);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const ayahNumber = Number(
        window.location.hash.match(/^#ayah-(\d+)$/u)?.[1],
      );
      const isValidAyah =
        Number.isInteger(ayahNumber) &&
        ayahNumber >= 1 &&
        ayahNumber <= surah.ayahs.length;
      setSelectedAyah(isValidAyah ? ayahNumber : 1);
      if (isValidAyah)
        document
          .getElementById(`ayah-${ayahNumber}`)
          ?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [surah]);

  useEffect(
    () => () => {
      if (statusTimer.current) clearTimeout(statusTimer.current);
    },
    [],
  );

  function announce(ayah: number, message: string) {
    setStatus({ ayah, message });
    if (statusTimer.current) clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatus(null), 2500);
  }

  async function copyVerse(ayahNumber: number) {
    const ayah = surah.ayahs[ayahNumber - 1];
    if (!ayah) return;
    const reference = `${surah.nameTransliteration} ${surah.number}:${ayah.number}`;
    const text = [
      ayah.textUthmani,
      showTranslation ? translationFor(ayah) : null,
      reference,
    ]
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
        await navigator.share({
          title: `${surah.nameTransliteration} ${surah.number}:${ayahNumber}`,
          url,
        });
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

  /** The ayah's Arabic: glyph words or Unicode text, with each word's gloss when word-by-word is on. */
  function renderArabic(ayah: { number: number; textUthmani: string }) {
    const glyphWords = glyphs?.[ayah.number];
    const glosses = wordGlosses?.[ayah.number];
    const inline = features.wordByWord && (wordsBelow || wordsHover);
    const unicodeWords = ayah.textUthmani.split(/\s+/u).filter(Boolean);
    const count = glyphWords ? glyphWords.length : unicodeWords.length;
    // Glosses are matched by position, so they are used only when both lists have the same length.
    if (inline && glosses && glosses.length === count) {
      return (
        <>
          <span className="sr-only">{ayah.textUthmani}</span>
          <span aria-hidden="true" className="qr-words">
            {Array.from({ length: count }, (_, index) => {
              const gloss = glosses[index] ?? null;
              return (
                <span
                  className="qr-word"
                  data-gloss={wordsHover && gloss ? gloss : undefined}
                  key={index}
                  style={
                    glyphWords
                      ? { fontFamily: `"qpc-p${glyphWords[index]!.page}"` }
                      : undefined
                  }
                  tabIndex={wordsHover && gloss ? 0 : undefined}
                >
                  {glyphWords ? glyphWords[index]!.glyph : unicodeWords[index]}
                  {wordsBelow && gloss ? (
                    <span className="qr-word__below" dir="ltr">
                      {gloss}
                    </span>
                  ) : null}
                </span>
              );
            })}
          </span>
        </>
      );
    }
    if (glyphWords) {
      return (
        <>
          <span className="sr-only">{ayah.textUthmani}</span>
          <span aria-hidden="true" className="qr-glyphs">
            {glyphWords.map((word, index) => (
              // The space is a line-break opportunity; each word's glyph comes from its own page font.
              <span key={index} style={{ fontFamily: `"qpc-p${word.page}"` }}>
                {index > 0 ? " " : ""}
                {word.glyph}
              </span>
            ))}
          </span>
        </>
      );
    }
    return ayah.textUthmani;
  }

  const where = {
    ...(details?.startJuz ? { juz: details.startJuz } : {}),
    ...describeLocation(locations?.[selectedAyah - 1]),
  };
  const placeLabel = details ? PLACE_LABEL[details.revelationPlace] : null;

  return (
    <div
      className="surah-reader qr-reader"
      data-translation-layout={display.translationLayout}
      style={
        {
          "--qr-arabic-size": `${arabicSizeRem(display.arabicScale)}rem`,
          "--qr-translation-size": `${translationSizeRem(display.translationScale)}rem`,
          "--qr-word-size": `${wordSizeRem(display.wordScale)}rem`,
        } as React.CSSProperties
      }
    >
      <div className="qr-context">
        <div className="qr-context__trail">
          {switcher ? (
            <SurahSwitcher
              currentJuz={where.juz ?? details?.startJuz ?? undefined}
              currentSurah={surah.number}
              juz={switcher.juz}
              pages={switcher.pages}
              surahs={switcher.surahs}
              trigger={{
                label: `${surah.number}. ${surah.nameTransliteration}`,
                className: "qr-context__surah qr-context__dropdown",
              }}
            />
          ) : (
            <Link className="qr-context__surah" href="/quran">
              {surah.number}. {surah.nameTransliteration}
            </Link>
          )}
        </div>
        <p aria-live="polite" className="qr-context__where">
          {where.page ? (
            <span className="qr-context__page">
              <svg
                aria-hidden="true"
                className="qr-icon qr-icon--small"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-4-6 4V5.5a1 1 0 0 1 1-1Z"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="1.7"
                />
              </svg>
              Page {where.page}
            </span>
          ) : null}
          {where.juz ? (
            <Link className="qr-context__chip" href="/juz">
              Juz {where.juz}
              {where.hizb ? ` / Hizb ${where.hizb}` : ""}
            </Link>
          ) : null}
        </p>
        <div className="qr-context__end">
          {features.mushafLayout ? (
            <div aria-label="Reading layout" className="qr-tabs" role="tablist">
              <button
                aria-selected={!flowing}
                className="qr-tab"
                onClick={() => updatePreference("readingMode", "continuous")}
                role="tab"
                type="button"
              >
                <Icon>
                  <path
                    d="M6 4.5h12a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Zm3 5h6m-6 3h6m-6 3h4"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="1.7"
                  />
                </Icon>
                Verse by Verse
              </button>
              {glyphs ? (
                <Link
                  aria-selected={false}
                  className="qr-tab"
                  href={`/mushaf/${where.page ?? 1}`}
                  role="tab"
                >
                  <Icon>
                    <path
                      d="M4 5.5C6.7 4.6 9.4 4.8 12 6.5c2.6-1.7 5.3-1.9 8-1v13c-2.7-.9-5.4-.7-8 1-2.6-1.7-5.3-1.9-8-1v-13Zm8 1v13"
                      stroke="currentColor"
                      strokeLinejoin="round"
                      strokeWidth="1.7"
                    />
                  </Icon>
                  Reading
                </Link>
              ) : (
                <button
                  aria-selected={flowing}
                  className="qr-tab"
                  onClick={() => updatePreference("readingMode", "mushaf")}
                  role="tab"
                  type="button"
                >
                  <Icon>
                    <path
                      d="M4 5.5C6.7 4.6 9.4 4.8 12 6.5c2.6-1.7 5.3-1.9 8-1v13c-2.7-.9-5.4-.7-8 1-2.6-1.7-5.3-1.9-8-1v-13Zm8 1v13"
                      stroke="currentColor"
                      strokeLinejoin="round"
                      strokeWidth="1.7"
                    />
                  </Icon>
                  Reading
                </button>
              )}
            </div>
          ) : null}
          {features.readerPreferences ? (
            <button
              aria-label="Reading settings"
              className="qr-icon-button qr-context__gear"
              onClick={() =>
                window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))
              }
              type="button"
            >
              <Icon>
                <path
                  d="M4 8h9m4 0h3M4 16h3m4 0h9M15 5.5v5M9 13.5v5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                />
              </Icon>
            </button>
          ) : null}
        </div>
      </div>

      <section aria-labelledby="surah-title" className="qr-surah-card">
        <div className="qr-surah-card__main">
          {headerImage ? (
            <figure className="qr-surah-card__art">
              <Image
                alt=""
                aria-hidden="true"
                height={205}
                loading="eager"
                src={headerImage}
                unoptimized
                width={455}
              />
              <figcaption>
                Surah header artwork by Naveed Ahmad and Muath Ahmed Ibn-Hassan
                ·{" "}
                <a
                  href="https://qul.tarteel.ai/resources/font/surah-name-header-svg"
                  rel="noreferrer"
                  target="_blank"
                >
                  QUL source
                </a>
              </figcaption>
            </figure>
          ) : null}
          <h1
            className="surah-reader__title qr-surah-card__title"
            id="surah-title"
          >
            <span>{surah.number}.</span> {surah.nameTransliteration}
            {translatedName ? (
              <span className="qr-surah-card__translated">
                {" "}
                {translatedName}
              </span>
            ) : null}
          </h1>
          {surah.nameArabic ? (
            <p
              className={
                headerImage
                  ? "arabic qr-surah-card__arabic sr-only"
                  : "arabic qr-surah-card__arabic"
              }
              dir="rtl"
              lang="ar"
            >
              {surah.nameArabic}
            </p>
          ) : null}
          <p className="surah-reader__count qr-surah-card__meta">
            {placeLabel ? `Revealed in ${placeLabel} · ` : ""}
            {surah.ayahCount} ayahs
          </p>
          {description ? (
            <p className="qr-surah-card__description">{description}</p>
          ) : null}
        </div>
        <div className="qr-surah-card__actions">
          {features.audio ? (
            <button
              className="qr-pill qr-pill--primary"
              onClick={() => {
                selectAyah(1);
                setPlayNonce((value) => value + 1);
              }}
              type="button"
            >
              <Icon>
                <path d="M8 5.5v13l10-6.5-10-6.5Z" fill="currentColor" />
              </Icon>
              Listen
            </button>
          ) : null}
          <Link className="qr-pill" href={`/surah/${surah.number}/info`}>
            <Icon>
              <circle cx="12" cy="12" r="8.5" fill="currentColor" />
              <path
                d="M12 11v5m0-8v.01"
                stroke="var(--surface)"
                strokeLinecap="round"
                strokeWidth="2"
              />
            </Icon>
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
          {features.translations ? (
            <>
              <label className="sr-only" htmlFor="reader-translation">
                Translation
              </label>
              <TranslationSelect
                id="reader-translation"
                translations={translationChoices ?? []}
              />
            </>
          ) : features.readerPreferences ? (
            <button
              className="qr-pill"
              onClick={() =>
                window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))
              }
              type="button"
            >
              Reading settings
              <svg
                aria-hidden="true"
                className="qr-pill__chevron"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  d="m7 10 5 5 5-5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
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
          surahName={surah.nameTransliteration}
          surahNumber={surah.number}
          variant="bar"
        />
      ) : null}

      {glyphs && glyphFonts && glyphFonts.length > 0 ? (
        <style>
          {glyphFonts
            .map(
              ({ page, url }) =>
                `@font-face{font-family:"qpc-p${page}";src:url(${JSON.stringify(url)}) format("woff2");font-display:block}`,
            )
            .join("")}
        </style>
      ) : null}
      <div
        className={
          flowing
            ? "reader-content qr-verses qr-verses--flowing"
            : "reader-content qr-verses"
        }
        data-reading-mode={flowing ? "mushaf" : "continuous"}
      >
        {details?.bismillahText ? (
          <p
            aria-label="Bismillah"
            className="arabic qr-bismillah"
            dir="rtl"
            lang="ar"
          >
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
              <div className="qr-verse__lead">
                <a
                  aria-label={`Link to ayah ${surah.number}:${ayah.number}`}
                  className="qr-verse__ref"
                  href={`#ayah-${ayah.number}`}
                  onClick={() => setSelectedAyah(ayah.number)}
                >
                  {surah.number}:{ayah.number}
                </a>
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
                    aria-label={
                      personal.bookmarkedAyahs.has(ayah.number)
                        ? `Remove bookmark from ayah ${ayah.number}`
                        : `Bookmark ayah ${ayah.number}`
                    }
                    aria-pressed={personal.bookmarkedAyahs.has(ayah.number)}
                    className="qr-icon-button"
                    onClick={() => {
                      setSelectedAyah(ayah.number);
                      dispatchPersonalAyahCommand({
                        type: "toggle-bookmark",
                        surahNumber: surah.number,
                        ayahNumber: ayah.number,
                      });
                    }}
                    type="button"
                  >
                    <Icon>
                      <path
                        d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-4-6 4V5.5a1 1 0 0 1 1-1Z"
                        fill={
                          personal.bookmarkedAyahs.has(ayah.number)
                            ? "currentColor"
                            : "none"
                        }
                        stroke="currentColor"
                        strokeLinejoin="round"
                        strokeWidth="1.7"
                      />
                    </Icon>
                  </button>
                ) : null}
              </div>
              <div className="qr-verse__actions">
                {features.notes ? (
                  <button
                    aria-label={`Notes for ayah ${ayah.number}${personal.noteCounts[ayah.number] ? ` (${personal.noteCounts[ayah.number]})` : ""}`}
                    className="qr-icon-button"
                    onClick={() => {
                      setSelectedAyah(ayah.number);
                      dispatchPersonalAyahCommand({
                        type: "open-notes",
                        surahNumber: surah.number,
                        ayahNumber: ayah.number,
                      });
                    }}
                    type="button"
                  >
                    <Icon>
                      <path
                        d="M5 19h4l10-10a2.1 2.1 0 0 0-3-3L6 16v3Z"
                        stroke="currentColor"
                        strokeLinejoin="round"
                        strokeWidth="1.7"
                      />
                    </Icon>
                    {personal.noteCounts[ayah.number] ? (
                      <span className="qr-badge">
                        {personal.noteCounts[ayah.number]}
                      </span>
                    ) : null}
                  </button>
                ) : null}
                {features.readingProgress ? (
                  <button
                    aria-label={`Save reading position at ayah ${ayah.number}`}
                    className="qr-icon-button"
                    onClick={() => {
                      setSelectedAyah(ayah.number);
                      dispatchPersonalAyahCommand({
                        type: "save-progress",
                        surahNumber: surah.number,
                        ayahNumber: ayah.number,
                      });
                    }}
                    type="button"
                  >
                    <Icon>
                      <path
                        d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z"
                        stroke="currentColor"
                        strokeLinejoin="round"
                        strokeWidth="1.7"
                      />
                      <circle
                        cx="12"
                        cy="11"
                        r="2"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      />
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
                    <rect
                      height="11"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      width="9"
                      x="9"
                      y="9"
                    />
                    <path
                      d="M15 9V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                  </Icon>
                </button>
                <button
                  aria-label={`Share ayah ${ayah.number}`}
                  className="qr-icon-button"
                  onClick={() => void shareVerse(ayah.number)}
                  type="button"
                >
                  <Icon>
                    <path
                      d="M12 15V4m0 0L8 8m4-4 4 4M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.7"
                    />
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
              className={`arabic surah-reader__arabic qr-verse__arabic${glyphs?.[ayah.number] ? " qr-verse__arabic--glyph" : ""}`}
              dir="rtl"
              lang="ar"
            >
              {renderArabic(ayah)}
            </p>
            {showTransliteration && transliterationFor(ayah) ? (
              <p
                className="surah-reader__transliteration qr-verse__transliteration"
                lang={translit?.language === "Turkish" ? "tr-Latn" : "en-Latn"}
              >
                {transliterationFor(ayah)}
              </p>
            ) : null}
            {showTranslation && !flowingTranslation && translationFor(ayah) ? (
              <p
                className="surah-reader__translation qr-verse__translation"
                dir={extra?.rtl ? "rtl" : undefined}
              >
                {translationFor(ayah)}
              </p>
            ) : null}
            {(features.tafsir && !features.verseResources) ||
            features.wordByWord ? (
              <StudyAid
                ayahNumber={ayah.number}
                surahNumber={surah.number}
                tafsirEnabled={features.tafsir && !features.verseResources}
                wordByWordEnabled={features.wordByWord}
                arabicText={ayah.textUthmani}
                glyphWords={glyphs?.[ayah.number] ?? null}
              />
            ) : null}
            {features.verseResources ? (
              <VerseResources
                ayahNumber={ayah.number}
                surahNumber={surah.number}
                tafsirSources={tafsirSources}
              />
            ) : null}
            <p aria-live="polite" className="qr-verse__status" role="status">
              {status?.ayah === ayah.number ? status.message : ""}
            </p>
          </article>
        ))}
        {flowingTranslation ? (
          <section aria-label="Translation" className="qr-flow-translation">
            <p
              className="qr-verse__translation"
              dir={extra?.rtl ? "rtl" : undefined}
            >
              {surah.ayahs.map((ayah) => {
                const text = translationFor(ayah);
                return text ? (
                  <span key={ayah.number}>
                    <sup className="qr-flow-translation__number">
                      {ayah.number}
                    </sup>{" "}
                    {text}{" "}
                  </span>
                ) : null;
              })}
            </p>
          </section>
        ) : null}
      </div>

      {features.bookmarks || features.notes || features.readingProgress ? (
        <PersonalAyahControls
          ayahNumber={selectedAyah}
          compact
          surahNumber={surah.number}
        />
      ) : null}

      <nav aria-label="Surah navigation" className="qr-surah-nav">
        {previousSurah ? (
          <Link
            aria-label={`Previous surah: ${previousSurah.nameTransliteration}`}
            className="qr-pill"
            href={`/surah/${previousSurah.number}`}
          >
            ← {previousSurah.nameTransliteration}
          </Link>
        ) : (
          <span />
        )}
        {nextSurah ? (
          <Link
            aria-label={`Next surah: ${nextSurah.nameTransliteration}`}
            className="qr-pill"
            href={`/surah/${nextSurah.number}`}
          >
            {nextSurah.nameTransliteration} →
          </Link>
        ) : null}
      </nav>
    </div>
  );
}
