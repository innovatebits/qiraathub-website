"use client";

import Link from "next/link";
import { useRef, useState } from "react";

export type SwitcherSurah = Readonly<{ number: number; name: string; arabic: string; ayahCount: number }>;
export type SwitcherJuz = Readonly<{ number: number; surah: number; ayah: number; meta: string }>;

/** The verse a Mushaf page begins on. */
export type SwitcherPage = Readonly<{ number: number; surah: number; ayah: number; meta: string }>;

type Tab = "surah" | "verse" | "juz" | "page";

const TAB_LABEL: Record<Tab, string> = { surah: "Surah", verse: "Verse", juz: "Juz", page: "Page" };

/** Clamp a typed verse number to 1..max; empty or invalid input falls back to 1. */
export function clampAyah(value: string, max: number): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(Math.max(parsed, 1), max);
}

const DEFAULT_TRIGGER = { label: "Surahs", className: "qr-context__chip qr-context__button" } as const;

/** Lowercase, strip diacritics, and drop spaces, hyphens and apostrophes so "fatiha" finds "Al-Fātiĥah" and "imran" finds "Āli `Imrān". */
function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

/** Surahs whose number, transliterated name or Arabic name contains the query. An empty query keeps all. */
export function filterSurahs(surahs: readonly SwitcherSurah[], query: string): readonly SwitcherSurah[] {
  const needle = fold(query);
  if (!needle) return surahs;
  return surahs.filter(
    (surah) => String(surah.number) === query.trim() || fold(surah.name).includes(needle) || surah.arabic.includes(query.trim()),
  );
}

/**
 * Surah and Juz switcher: a left side panel opened from the reading bar or
 * the home page so another surah is one tap away. Plain links inside a native modal <dialog> (focus
 * trap, Escape and inert background come from the platform). Data comes from the bundled corpus.
 */
export function SurahSwitcher({
  surahs,
  juz,
  pages,
  currentSurah,
  currentJuz,
  trigger = DEFAULT_TRIGGER,
}: Readonly<{
  surahs: readonly SwitcherSurah[];
  juz: readonly SwitcherJuz[];
  /** Page index for the Page tab; the tab is hidden when absent or empty. Pages link to their first verse. */
  pages?: readonly SwitcherPage[] | undefined;
  currentSurah?: number | undefined;
  currentJuz?: number | undefined;
  /** The opener button; defaults to the reader's "Surahs" chip. */
  trigger?: Readonly<{ label: string | undefined; className: string }>;
}>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("surah");
  const [query, setQuery] = useState("");
  const visible = filterSurahs(surahs, query);
  const [verseSurah, setVerseSurah] = useState(currentSurah ?? 1);
  const [verseAyah, setVerseAyah] = useState("1");
  const tabs: Tab[] = pages && pages.length > 0 ? ["surah", "verse", "juz", "page"] : ["surah", "verse", "juz"];
  const verseMax = surahs.find((surah) => surah.number === verseSurah)?.ayahCount ?? 1;
  const verseTarget = clampAyah(verseAyah, verseMax);

  function close() {
    dialogRef.current?.close();
  }

  function open() {
    dialogRef.current?.showModal();
    // Bring the current surah into view in the long list.
    window.requestAnimationFrame(() => document.getElementById("switcher-current")?.scrollIntoView({ block: "center" }));
  }

  return (
    <>
      <button aria-controls="surah-switcher" aria-haspopup="dialog" className={trigger.className} onClick={open} type="button">
        {trigger.label}
      </button>
      <dialog
        aria-label="Browse surahs and juz"
        className="surah-switcher"
        id="surah-switcher"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        onClose={() => setQuery("")}
        ref={dialogRef}
      >
        <div className="surah-switcher__head">
          <div aria-label="Index views" className="qx-tabs" role="tablist">
            {tabs.map((id) => (
              <button
                aria-selected={tab === id}
                className="qx-tab"
                key={id}
                onClick={() => setTab(id)}
                role="tab"
                type="button"
              >
                {TAB_LABEL[id]}
              </button>
            ))}
          </div>
          <button aria-label="Close" className="qh-icon-button" onClick={close} type="button">
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
            </svg>
          </button>
        </div>
        {tab === "surah" ? (
          <>
            <input
              aria-label="Search surah"
              autoComplete="off"
              className="surah-switcher__search"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search Surah"
              type="search"
              value={query}
            />
            <p aria-live="polite" className="surah-switcher__empty" role="status">
              {query && visible.length === 0 ? "No surah found" : ""}
            </p>
          <ol aria-label="Surahs" className="surah-switcher__list">
            {visible.map((surah) => (
              <li key={surah.number}>
                <Link
                  aria-current={surah.number === currentSurah ? "page" : undefined}
                  href={`/surah/${surah.number}`}
                  id={surah.number === currentSurah ? "switcher-current" : undefined}
                  onClick={close}
                >
                  <span className="search-suggest__num">{surah.number}</span>
                  <span className="search-suggest__name">
                    {surah.name}
                    <small>{surah.ayahCount} ayahs</small>
                  </span>
                  <span className="search-suggest__arabic" dir="rtl" lang="ar">
                    {surah.arabic}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          </>
        ) : tab === "verse" ? (
          <div className="surah-switcher__verse">
            <label htmlFor="switcher-verse-surah">Surah</label>
            <select
              className="surah-switcher__search"
              id="switcher-verse-surah"
              onChange={(event) => setVerseSurah(Number(event.target.value))}
              value={verseSurah}
            >
              {surahs.map((surah) => (
                <option key={surah.number} value={surah.number}>
                  {surah.number}. {surah.name}
                </option>
              ))}
            </select>
            <label htmlFor="switcher-verse-ayah">Verse (1 to {verseMax})</label>
            <input
              className="surah-switcher__search"
              id="switcher-verse-ayah"
              inputMode="numeric"
              max={verseMax}
              min={1}
              onChange={(event) => setVerseAyah(event.target.value)}
              type="number"
              value={verseAyah}
            />
            <Link className="hx-quick__primary" href={`/surah/${verseSurah}/${verseTarget}`} onClick={close}>
              Go to {verseSurah}:{verseTarget}
            </Link>
          </div>
        ) : tab === "page" && pages ? (
          <ol aria-label="Pages" className="surah-switcher__list">
            {pages.map((item) => (
              <li key={item.number}>
                <Link href={`/surah/${item.surah}#ayah-${item.ayah}`} onClick={close}>
                  <span className="search-suggest__num">{item.number}</span>
                  <span className="search-suggest__name">
                    Page {item.number}
                    <small>{item.meta}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <ol aria-label="Juz" className="surah-switcher__list">
            {juz.map((item) => (
              <li key={item.number}>
                <Link
                  aria-current={item.number === currentJuz ? "true" : undefined}
                  href={`/surah/${item.surah}#ayah-${item.ayah}`}
                  onClick={close}
                >
                  <span className="search-suggest__num">{item.number}</span>
                  <span className="search-suggest__name">
                    Juz {item.number}
                    <small>{item.meta}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </dialog>
    </>
  );
}
