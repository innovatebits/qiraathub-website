"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { searchResponseSchema, type SearchHit } from "@/lib/platform/search-response";
import type { SurahMatch } from "@/lib/reader/surah-search";
import { QuranText } from "@/components/quran/QuranText";
import { GlyphFontFaces } from "@/components/quran/GlyphFontFaces";
import { glyphPagesOf } from "@/lib/reader/glyph-font";
import { SearchSuggestions, SurahMatchList, type SuggestedSurah } from "./SearchSuggestions";
import { VoiceSearchButton } from "./VoiceSearchButton";

type SearchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; query: string; results: SearchHit[]; surahs: SurahMatch[] }
  | { kind: "error" };

const DEBOUNCE_MS = 250;

/**
 * Header search as a modal dialog with live results (quran.com-style). It is a real link to
 * `/search`, so it still works if JavaScript has not loaded; with JavaScript it opens the dialog.
 */
export function SearchDialog({
  href,
  surahs = [],
  voice = false,
}: Readonly<{ href: string; surahs?: readonly SuggestedSurah[]; voice?: boolean }>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [voiceMessage, setVoiceMessage] = useState("");
  const statusId = useId();

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setState({ kind: "loading" });
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("search failed");
        const parsed = searchResponseSchema.safeParse(await response.json());
        if (!parsed.success) throw new Error("search response malformed");
        const data = parsed.data;
        setState({ kind: "done", query: trimmed, results: data.results, surahs: data.surahs ?? [] });
      } catch (error) {
        if ((error as Error).name !== "AbortError") setState({ kind: "error" });
      }
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function close() {
    dialogRef.current?.close();
  }

  const trimmed = query.trim();
  const visibleState: SearchState = trimmed ? state : { kind: "idle" };
  const message =
    visibleState.kind === "loading"
      ? "Searching…"
      : visibleState.kind === "error"
        ? "Search is unavailable right now. Try again in a moment."
        : visibleState.kind === "done"
          ? visibleState.results.length === 0 && visibleState.surahs.length === 0
            ? `No matching surahs or ayahs for “${visibleState.query}”.`
            : `${visibleState.surahs.length + visibleState.results.length} quick ${visibleState.surahs.length + visibleState.results.length === 1 ? "result" : "results"}`
          : "";
  const statusMessage = voiceMessage && visibleState.kind !== "done" ? voiceMessage : message;

  return (
    <>
      <Link
        aria-haspopup="dialog"
        aria-label="Search"
        className="qh-icon-button"
        href={href}
        onClick={(event) => {
          event.preventDefault();
          dialogRef.current?.showModal();
          inputRef.current?.focus();
        }}
      >
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="m16 16 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
      </Link>
      <dialog
        aria-label="Search the Quran"
        className="search-dialog"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        ref={dialogRef}
      >
        <form action={href} className="search-dialog__form" method="get" role="search">
          <input
            aria-describedby={statusId}
            aria-label="Search the Quran"
            autoComplete="off"
            className="search-dialog__input"
            maxLength={100}
            name="q"
            onChange={(event) => {
              setVoiceMessage("");
              setQuery(event.currentTarget.value);
            }}
            placeholder="Search the Quran"
            ref={inputRef}
            type="search"
            value={query}
          />
          {voice ? (
            <VoiceSearchButton
              onStatus={setVoiceMessage}
              onTranscript={(text, final) => {
                setQuery(text);
                if (final) setVoiceMessage("");
              }}
            />
          ) : null}
          <button aria-label="Close search" className="qh-icon-button" onClick={close} type="button">
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
            </svg>
          </button>
        </form>
        <p aria-live="polite" className="search-dialog__status" id={statusId} role="status">
          {statusMessage}
        </p>
        {visibleState.kind === "idle" && surahs.length > 0 ? <SearchSuggestions onNavigate={close} surahs={surahs} /> : null}
        {visibleState.kind === "done" && visibleState.surahs.length > 0 ? (
          <SurahMatchList matches={visibleState.surahs} onNavigate={close} />
        ) : null}
        {visibleState.kind === "done" && visibleState.results.length > 0 ? (
          <>
            <GlyphFontFaces pages={glyphPagesOf(visibleState.results.map((hit) => hit.glyphWords))} />
            <ul className="search-dialog__results">
              {visibleState.results.map((hit) => (
                <li key={`${hit.surahNumber}:${hit.ayahNumber}`}>
                  <Link href={`/surah/${hit.surahNumber}#ayah-${hit.ayahNumber}`} onClick={close}>
                    <span className="search-dialog__ref">
                      {hit.surahName} {hit.surahNumber}:{hit.ayahNumber}
                    </span>
                    <QuranText
                      as="span"
                      baseRem={1.375}
                      className="search-dialog__arabic"
                      glyphWords={hit.glyphWords}
                      text={hit.textUthmani}
                    />
                    {hit.translation ? <span className="search-dialog__translation">{hit.translation}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
            <Link className="search-dialog__all" href={`${href}?q=${encodeURIComponent(visibleState.query)}`} onClick={close}>
              See all results
            </Link>
          </>
        ) : null}
      </dialog>
    </>
  );
}
