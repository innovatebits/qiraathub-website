"use client";

import Link from "next/link";
import { useRef, useState } from "react";

export type SwitcherSurah = Readonly<{ number: number; name: string; arabic: string; ayahCount: number }>;
export type SwitcherJuz = Readonly<{ number: number; surah: number; ayah: number; meta: string }>;

type Tab = "surah" | "juz";

/**
 * Surah and Juz switcher for the reader (feature flag `readerV2`): a side panel opened from the
 * reading bar so another surah is one tap away. Plain links inside a native modal <dialog> (focus
 * trap, Escape and inert background come from the platform). Data comes from the bundled corpus.
 */
export function SurahSwitcher({
  surahs,
  juz,
  currentSurah,
  currentJuz,
}: Readonly<{ surahs: readonly SwitcherSurah[]; juz: readonly SwitcherJuz[]; currentSurah: number; currentJuz?: number }>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("surah");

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
      <button aria-controls="surah-switcher" aria-haspopup="dialog" className="qr-context__chip qr-context__button" onClick={open} type="button">
        Surahs
      </button>
      <dialog
        aria-label="Browse surahs and juz"
        className="surah-switcher"
        id="surah-switcher"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        ref={dialogRef}
      >
        <div className="surah-switcher__head">
          <div aria-label="Index views" className="qx-tabs" role="tablist">
            {(["surah", "juz"] as const).map((id) => (
              <button
                aria-selected={tab === id}
                className="qx-tab"
                key={id}
                onClick={() => setTab(id)}
                role="tab"
                type="button"
              >
                {id === "surah" ? "Surah" : "Juz"}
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
          <ol aria-label="Surahs" className="surah-switcher__list">
            {surahs.map((surah) => (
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
