"use client";

import Link from "next/link";
import { AyahAudioPlayer } from "@/components/audio/AyahAudioPlayer";
import { PersonalAyahControls } from "./PersonalAyahControls";
import { usePersonalAyahState } from "@/lib/personal/personal-ayah-store";
import { useReaderPreferences } from "./ReaderPreferences";
import {
  arabicSizeRem,
  translationSizeRem,
  useReaderDisplay,
  wordSizeRem,
} from "@/lib/reader/reader-display";
import { describeLocation } from "@/lib/reader/ayah-locations";
import type { SurahReaderV2Props } from "./reader/types";
import { ReaderContextBar } from "./reader/ReaderContextBar";
import { SurahCard } from "./reader/SurahCard";
import { VerseCard } from "./reader/VerseCard";
import { useExtraTexts } from "./reader/use-extra-texts";
import { useReaderSelection } from "./reader/use-reader-selection";
import { useVerseActions } from "./reader/use-verse-actions";

const PLACE_LABEL = { makkah: "Makkah", madinah: "Madinah" } as const;

/**
 * Verse-by-verse reader in the quran.com layout.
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
  const { selectedAyah, setSelectedAyah, selectAyah, playNonce, setPlayNonce } =
    useReaderSelection(surah);
  // Header artwork exists for surahs 2 to 114 only, and is shown only when both flags allow it.
  const headerImage =
    features.mushafLayout && features.surahHeaders && surah.number > 1
      ? `/surah-headers/surah-${String(surah.number).padStart(3, "0")}.svg`
      : null;
  const flowing = features.mushafLayout && preferences.readingMode === "mushaf";
  const display = useReaderDisplay();
  const showTranslation = features.translations && preferences.translationId !== "none";
  const flowingTranslation = showTranslation && display.translationLayout === "text";
  const wordsBelow = display.wordBelow.includes("translation");
  const wordsHover = display.wordHover.includes("translation");
  const showTransliteration = features.transliteration && preferences.showTransliteration;
  const { extra, translationFor, translit, transliterationFor } = useExtraTexts({
    surahNumber: surah.number,
    showTranslation,
    showTransliteration,
    translationChoices,
    transliterationChoices,
  });
  const personal = usePersonalAyahState(surah.number);
  const { status, copyVerse, copyVerseLink, shareVerse } = useVerseActions({
    surah,
    showTranslation,
    translationFor,
  });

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
      <ReaderContextBar
        features={features}
        flowing={flowing}
        hasGlyphs={Boolean(glyphs)}
        startJuz={details?.startJuz}
        surahName={surah.nameTransliteration}
        surahNumber={surah.number}
        switcher={switcher}
        updatePreference={updatePreference}
        where={where}
      />

      <SurahCard
        description={description}
        features={features}
        headerImage={headerImage}
        onListen={() => {
          selectAyah(1);
          setPlayNonce((value) => value + 1);
        }}
        placeLabel={placeLabel}
        selectAyah={selectAyah}
        selectedAyah={selectedAyah}
        surah={surah}
        translatedName={translatedName}
        translationChoices={translationChoices}
      />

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
          flowing ? "reader-content qr-verses qr-verses--flowing" : "reader-content qr-verses"
        }
        data-reading-mode={flowing ? "mushaf" : "continuous"}
      >
        {details?.bismillahText ? (
          <p aria-label="Bismillah" className="arabic qr-bismillah" dir="rtl" lang="ar">
            {details.bismillahText}
          </p>
        ) : null}
        {surah.ayahs.map((ayah) => (
          <VerseCard
            ayah={ayah}
            copyVerse={copyVerse}
            copyVerseLink={copyVerseLink}
            features={features}
            flowingTranslation={flowingTranslation}
            glosses={wordGlosses?.[ayah.number]}
            glyphWords={glyphs?.[ayah.number]}
            key={ayah.number}
            onPlayAyah={(ayahNumber) => {
              selectAyah(ayahNumber, false);
              setPlayNonce((value) => value + 1);
            }}
            onSelectAyah={setSelectedAyah}
            personal={personal}
            selected={ayah.number === selectedAyah}
            shareVerse={shareVerse}
            showTranslation={showTranslation}
            showTransliteration={showTransliteration}
            statusMessage={status?.ayah === ayah.number ? status.message : ""}
            surahNumber={surah.number}
            tafsirSources={tafsirSources}
            translation={translationFor(ayah)}
            translationRtl={extra?.rtl}
            transliteration={transliterationFor(ayah)}
            transliterationLanguage={translit?.language}
            wordsBelow={wordsBelow}
            wordsHover={wordsHover}
          />
        ))}
        {flowingTranslation ? (
          <section aria-label="Translation" className="qr-flow-translation">
            <p className="qr-verse__translation" dir={extra?.rtl ? "rtl" : undefined}>
              {surah.ayahs.map((ayah) => {
                const text = translationFor(ayah);
                return text ? (
                  <span key={ayah.number}>
                    <sup className="qr-flow-translation__number">{ayah.number}</sup> {text}{" "}
                  </span>
                ) : null;
              })}
            </p>
          </section>
        ) : null}
      </div>

      {features.bookmarks || features.notes || features.readingProgress ? (
        <PersonalAyahControls ayahNumber={selectedAyah} compact surahNumber={surah.number} />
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
