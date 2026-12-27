"use client";

import Image from "next/image";
import Link from "next/link";
import type { QuranReaderSurah } from "@qiraathub/quran-data/reader";
import type { FeatureFlags } from "@/lib/features/features";
import { TranslationSelect } from "@/components/site/SettingsDrawer";
import { OPEN_SETTINGS_EVENT } from "@/lib/reader/reader-events";
import { Icon } from "./Icon";
import type { SurahReaderV2Props } from "./types";

/** Surah header card: artwork, name, metadata, Listen/Info, jump-to-ayah and translation choice. */
export function SurahCard({
  surah,
  headerImage,
  translatedName,
  placeLabel,
  description,
  features,
  selectedAyah,
  selectAyah,
  onListen,
  translationChoices,
}: Readonly<{
  surah: QuranReaderSurah;
  headerImage: string | null;
  translatedName: string | undefined;
  placeLabel: string | null;
  description: string | undefined;
  features: FeatureFlags;
  selectedAyah: number;
  selectAyah: (ayahNumber: number, scroll?: boolean) => void;
  onListen: () => void;
  translationChoices: SurahReaderV2Props["translationChoices"];
}>) {
  return (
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
              Surah header artwork by Naveed Ahmad and Muath Ahmed Ibn-Hassan ·{" "}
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
        <h1 className="surah-reader__title qr-surah-card__title" id="surah-title">
          <span>{surah.number}.</span> {surah.nameTransliteration}
          {translatedName ? (
            <span className="qr-surah-card__translated"> {translatedName}</span>
          ) : null}
        </h1>
        {surah.nameArabic ? (
          <p
            className={
              headerImage ? "arabic qr-surah-card__arabic sr-only" : "arabic qr-surah-card__arabic"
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
        {description ? <p className="qr-surah-card__description">{description}</p> : null}
      </div>
      <div className="qr-surah-card__actions">
        {features.audio ? (
          <button className="qr-pill qr-pill--primary" onClick={onListen} type="button">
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
            <TranslationSelect id="reader-translation" translations={translationChoices ?? []} />
          </>
        ) : features.readerPreferences ? (
          <button
            className="qr-pill"
            onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))}
            type="button"
          >
            Reading settings
            <svg aria-hidden="true" className="qr-pill__chevron" fill="none" viewBox="0 0 24 24">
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
  );
}
