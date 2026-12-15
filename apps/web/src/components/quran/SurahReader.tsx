"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AyahAudioPlayer } from "@/components/audio/AyahAudioPlayer";
import type { QuranReaderSurah, QuranSurahSummary } from "@qiraathub/quran-data/reader";
import type { FeatureFlags } from "@/lib/features";
import { PersonalAyahControls } from "./PersonalAyahControls";
import { StudyAid } from "./StudyAid";
import { useReaderPreferences } from "./ReaderPreferences";

type SurahReaderProps = {
  surah: QuranReaderSurah;
  features: FeatureFlags;
  previousSurah?: QuranSurahSummary;
  nextSurah?: QuranSurahSummary;
};

export function SurahReader({ surah, features, previousSurah, nextSurah }: SurahReaderProps) {
  const { preferences } = useReaderPreferences();
  const [selectedAyah, setSelectedAyah] = useState(1);
  const isMushaf = features.mushafLayout && preferences.readingMode === "mushaf";
  const arabicSize = preferences.arabicFontSize === "large" ? "text-4xl" : "text-3xl";
  const headerImage =
    surah.number > 1 ? `/surah-headers/surah-${String(surah.number).padStart(3, "0")}.svg` : null;

  function navigateToAyah(ayahNumber: number) {
    setSelectedAyah(ayahNumber);
    document.getElementById(`ayah-${ayahNumber}`)?.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(null, "", `#ayah-${ayahNumber}`);
  }

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const ayahNumber = Number(window.location.hash.match(/^#ayah-(\d+)$/u)?.[1]);
      const isValidAyah =
        Number.isInteger(ayahNumber) && ayahNumber >= 1 && ayahNumber <= surah.ayahs.length;
      setSelectedAyah(isValidAyah ? ayahNumber : 1);
      if (isValidAyah) {
        document.getElementById(`ayah-${ayahNumber}`)?.scrollIntoView({ block: "start" });
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [surah]);

  return (
    <div className="surah-reader">
      <div className="surah-reader__heading">
        <div>
          {isMushaf && features.surahHeaders && headerImage ? (
            <>
              <Image
                alt=""
                aria-hidden="true"
                className="mx-auto mb-4 mt-3 h-auto w-full max-w-[28rem]"
                height={205}
                loading="eager"
                unoptimized
                src={headerImage}
                width={455}
              />
              <p className="mb-3 text-xs leading-5 text-[var(--muted)]">
                Surah header artwork by Naveed Ahmad and Muath Ahmed Ibn-Hassan ·{" "}
                <a
                  className="underline underline-offset-2"
                  href="https://qul.tarteel.ai/resources/font/surah-name-header-svg"
                  rel="noreferrer"
                  target="_blank"
                >
                  QUL source
                </a>
              </p>
            </>
          ) : null}
          <h1 className="surah-reader__title">
            {surah.nameTransliteration}
          </h1>
          <p className="surah-reader__count">{surah.ayahCount} ayahs</p>
          {surah.nameArabic ? (
            <p className="arabic mt-2 text-2xl text-[var(--muted)]" dir="rtl" lang="ar">
              {surah.nameArabic}
            </p>
          ) : null}
        </div>
        <div className="surah-reader__actions">
          <label className="sr-only" htmlFor="jump-to-ayah">
            Jump to ayah
          </label>
          <select
            className="reader-select"
            id="jump-to-ayah"
            onChange={(event) => navigateToAyah(Number(event.currentTarget.value))}
            value={selectedAyah}
          >
            {surah.ayahs.map((ayah) => (
              <option key={ayah.number} value={ayah.number}>
                Ayah {ayah.number}
              </option>
            ))}
          </select>
          {features.readerPreferences ? (
            <Link className="button-secondary" href="/settings">Reading settings</Link>
          ) : null}
        </div>
      </div>

      <nav aria-label="Surah navigation" className="surah-navigation">
        {previousSurah ? (
          <Link aria-label={`Previous surah: ${previousSurah.nameTransliteration}`} className="surah-navigation__link" href={`/surah/${previousSurah.number}`}>
            <svg aria-hidden="true" className="size-4 shrink-0" fill="none" viewBox="0 0 20 20">
              <path d="M16 10H5m4-4-4 4 4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
            {previousSurah.nameTransliteration}
          </Link>
        ) : (
          <span />
        )}
        {nextSurah ? (
          <Link aria-label={`Next surah: ${nextSurah.nameTransliteration}`} className="surah-navigation__link" href={`/surah/${nextSurah.number}`}>
            {nextSurah.nameTransliteration}
            <svg aria-hidden="true" className="size-4 shrink-0" fill="none" viewBox="0 0 20 20">
              <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
          </Link>
        ) : null}
      </nav>

      {features.audio ? (
        <AyahAudioPlayer
          ayahCount={surah.ayahCount}
          ayahNumber={selectedAyah}
          audioEnabled={features.audio}
          onAyahChange={navigateToAyah}
          surahNumber={surah.number}
        />
      ) : null}
      {(features.bookmarks || features.notes || features.readingProgress) ? (
        <PersonalAyahControls ayahNumber={selectedAyah} surahNumber={surah.number} />
      ) : null}

      <div
        className={
          isMushaf ? "reader-content mushaf-page" : "reader-content reader-content--continuous"
        }
        data-reading-mode={isMushaf ? "mushaf" : "continuous"}
      >
        {surah.ayahs.map((ayah) => (
          <article
            aria-label={`Ayah ${ayah.number}`}
            className={
              isMushaf ? "ayah-card ayah-card--mushaf" : "ayah-card"
            }
            data-selected={ayah.number === selectedAyah}
            id={`ayah-${ayah.number}`}
            key={ayah.number}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="ayah-number grid size-8 place-items-center rounded-full text-xs font-semibold">
                {ayah.number}
              </span>
              <a
                aria-label={`Link to ayah ${surah.number}:${ayah.number}`}
                className="text-xs text-[var(--muted)] hover:text-[var(--green)]"
                href={`#ayah-${ayah.number}`}
              >
                {surah.number}:{ayah.number}
              </a>
            </div>
            <p
              className={`arabic ${arabicSize} surah-reader__arabic text-right leading-[2.1] text-[var(--brand)] sm:leading-[2.2]`}
              dir="rtl"
              lang="ar"
            >
              {ayah.textUthmani}
            </p>
            {features.transliteration && preferences.showTransliteration && ayah.transliteration ? (
              <p className="surah-reader__transliteration" lang="en-Latn">
                {ayah.transliteration}
              </p>
            ) : null}
            {features.translations && preferences.translationId !== "none" && ayah.translation ? (
              <p className="surah-reader__translation">
                {ayah.translation}
              </p>
            ) : null}
            {(features.tafsir || features.wordByWord) ? (
              <StudyAid
                ayahNumber={ayah.number}
                surahNumber={surah.number}
                tafsirEnabled={features.tafsir}
                wordByWordEnabled={features.wordByWord}
                arabicText={ayah.textUthmani}
              />
            ) : null}
          </article>
        ))}
      </div>

      <nav aria-label="Surah navigation, end of surah" className="surah-navigation surah-navigation--bottom">
        {previousSurah ? (
          <Link className="surah-navigation__link" href={`/surah/${previousSurah.number}`}>
            <svg aria-hidden="true" className="size-4 shrink-0" fill="none" viewBox="0 0 20 20">
              <path d="M16 10H5m4-4-4 4 4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
            Previous surah
          </Link>
        ) : (
          <span />
        )}
        {nextSurah ? (
          <Link className="surah-navigation__link" href={`/surah/${nextSurah.number}`}>
            Next surah
            <svg aria-hidden="true" className="size-4 shrink-0" fill="none" viewBox="0 0 20 20">
              <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
          </Link>
        ) : null}
      </nav>
    </div>
  );
}