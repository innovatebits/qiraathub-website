"use client";

import type { QuranReaderAyah } from "@qiraathub/quran-data/reader";
import type { FeatureFlags } from "@/lib/features/features";
import {
  dispatchPersonalAyahCommand,
  type PersonalAyahState,
} from "@/lib/personal/personal-ayah-store";
import type { SurahGlyphs } from "@/lib/reader/glyph-data";
import { StudyAid } from "../StudyAid";
import { VerseResources, type TafsirChoice } from "../VerseResources";
import { VerseMoreMenu } from "../VerseMoreMenu";
import { ArabicText } from "./ArabicText";
import { Icon } from "./Icon";

/** One verse: toolbar actions, Arabic, transliteration/translation, study aids and status line. */
export function VerseCard({
  ayah,
  surahNumber,
  features,
  selected,
  personal,
  glyphWords,
  glosses,
  wordsBelow,
  wordsHover,
  showTransliteration,
  transliteration,
  transliterationLanguage,
  showTranslation,
  flowingTranslation,
  translation,
  translationRtl,
  tafsirSources,
  statusMessage,
  onSelectAyah,
  onPlayAyah,
  copyVerse,
  copyVerseLink,
  shareVerse,
}: Readonly<{
  ayah: QuranReaderAyah;
  surahNumber: number;
  features: FeatureFlags;
  selected: boolean;
  personal: PersonalAyahState;
  glyphWords: SurahGlyphs[number] | undefined;
  glosses: readonly (string | null)[] | undefined;
  wordsBelow: boolean;
  wordsHover: boolean;
  showTransliteration: boolean;
  transliteration: string | null;
  transliterationLanguage: string | undefined;
  showTranslation: boolean;
  flowingTranslation: boolean;
  translation: string | null;
  translationRtl: boolean | undefined;
  tafsirSources: readonly TafsirChoice[] | undefined;
  statusMessage: string;
  onSelectAyah: (ayahNumber: number) => void;
  onPlayAyah: (ayahNumber: number) => void;
  copyVerse: (ayahNumber: number) => Promise<void>;
  copyVerseLink: (ayahNumber: number, path: string) => Promise<void>;
  shareVerse: (ayahNumber: number) => Promise<void>;
}>) {
  return (
    <article
      aria-label={`Ayah ${ayah.number}`}
      className="ayah-card qr-verse"
      data-selected={selected}
      id={`ayah-${ayah.number}`}
      key={ayah.number}
    >
      <div className="qr-verse__toolbar">
        <div className="qr-verse__lead">
          <a
            aria-label={`Link to ayah ${surahNumber}:${ayah.number}`}
            className="qr-verse__ref"
            href={`#ayah-${ayah.number}`}
            onClick={() => onSelectAyah(ayah.number)}
          >
            {surahNumber}:{ayah.number}
          </a>
          {features.audio ? (
            <button
              aria-label={`Play ayah ${ayah.number}`}
              className="qr-icon-button"
              onClick={() => onPlayAyah(ayah.number)}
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
              disabled={!personal.ready}
              onClick={() => {
                onSelectAyah(ayah.number);
                dispatchPersonalAyahCommand({
                  type: "toggle-bookmark",
                  surahNumber: surahNumber,
                  ayahNumber: ayah.number,
                });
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
        </div>
        <div className="qr-verse__actions">
          {features.notes ? (
            <button
              aria-label={`Notes for ayah ${ayah.number}${personal.noteCounts[ayah.number] ? ` (${personal.noteCounts[ayah.number]})` : ""}`}
              className="qr-icon-button"
              disabled={!personal.ready}
              onClick={() => {
                onSelectAyah(ayah.number);
                dispatchPersonalAyahCommand({
                  type: "open-notes",
                  surahNumber: surahNumber,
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
                <span className="qr-badge">{personal.noteCounts[ayah.number]}</span>
              ) : null}
            </button>
          ) : null}
          {features.readingProgress ? (
            <button
              aria-label={`Save reading position at ayah ${ayah.number}`}
              className="qr-icon-button"
              disabled={!personal.ready}
              onClick={() => {
                onSelectAyah(ayah.number);
                dispatchPersonalAyahCommand({
                  type: "save-progress",
                  surahNumber: surahNumber,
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
            surahNumber={surahNumber}
          />
        </div>
      </div>
      <p
        className={`arabic surah-reader__arabic qr-verse__arabic${glyphWords ? " qr-verse__arabic--glyph" : ""}`}
        dir="rtl"
        lang="ar"
      >
        {
          <ArabicText
            ayah={ayah}
            glosses={glosses}
            glyphWords={glyphWords}
            wordByWord={features.wordByWord}
            wordsBelow={wordsBelow}
            wordsHover={wordsHover}
          />
        }
      </p>
      {showTransliteration && transliteration ? (
        <p
          className="surah-reader__transliteration qr-verse__transliteration"
          lang={transliterationLanguage === "Turkish" ? "tr-Latn" : "en-Latn"}
        >
          {transliteration}
        </p>
      ) : null}
      {showTranslation && !flowingTranslation && translation ? (
        <p
          className="surah-reader__translation qr-verse__translation"
          dir={translationRtl ? "rtl" : undefined}
        >
          {translation}
        </p>
      ) : null}
      {(features.tafsir && !features.verseResources) || features.wordByWord ? (
        <StudyAid
          ayahNumber={ayah.number}
          surahNumber={surahNumber}
          tafsirEnabled={features.tafsir && !features.verseResources}
          wordByWordEnabled={features.wordByWord}
          arabicText={ayah.textUthmani}
          glyphWords={glyphWords ?? null}
        />
      ) : null}
      {features.verseResources ? (
        <VerseResources
          ayahNumber={ayah.number}
          surahNumber={surahNumber}
          tafsirSources={tafsirSources}
        />
      ) : null}
      <p aria-live="polite" className="qr-verse__status" role="status">
        {statusMessage}
      </p>
    </article>
  );
}
