"use client";

import Link from "next/link";
import type { FeatureFlags } from "@/lib/features/features";
import { OPEN_SETTINGS_EVENT } from "@/lib/reader/reader-events";
import type { useReaderPreferences } from "../ReaderPreferences";
import { SurahSwitcher } from "../SurahSwitcher";
import { Icon } from "./Icon";
import type { ReaderWhere, SurahReaderV2Props } from "./types";

/** Top bar: surah switcher, page/juz location, reading-layout tabs and the settings button. */
export function ReaderContextBar({
  switcher,
  surahNumber,
  surahName,
  where,
  startJuz,
  features,
  flowing,
  hasGlyphs,
  updatePreference,
}: Readonly<{
  switcher: SurahReaderV2Props["switcher"];
  surahNumber: number;
  surahName: string;
  where: ReaderWhere;
  startJuz: number | null | undefined;
  features: FeatureFlags;
  flowing: boolean;
  hasGlyphs: boolean;
  updatePreference: ReturnType<typeof useReaderPreferences>["updatePreference"];
}>) {
  return (
    <div className="qr-context">
      <div className="qr-context__trail">
        {switcher ? (
          <SurahSwitcher
            currentJuz={where.juz ?? startJuz ?? undefined}
            currentSurah={surahNumber}
            juz={switcher.juz}
            pages={switcher.pages}
            surahs={switcher.surahs}
            trigger={{
              label: `${surahNumber}. ${surahName}`,
              className: "qr-context__surah qr-context__dropdown",
            }}
          />
        ) : (
          <Link className="qr-context__surah" href="/quran">
            {surahNumber}. {surahName}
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
            {hasGlyphs ? (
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
            onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))}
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
  );
}
