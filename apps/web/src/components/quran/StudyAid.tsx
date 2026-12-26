"use client";

import { useEffect, useState } from "react";
import { QuranText } from "./QuranText";
import { GlyphFontFaces } from "./GlyphFontFaces";
import { glyphPagesOf, type GlyphWord } from "@/lib/reader/glyph-font";
import { QuranStudyAyahPublicSchema, type QuranStudyAyahPublic } from "@qiraathub/quran-data";

type StudyAidProps = {
  surahNumber: number;
  ayahNumber: number;
  tafsirEnabled: boolean;
  wordByWordEnabled: boolean;
  /** The ayah's Arabic text; its words are shown beside the glosses when the two lists line up. */
  arabicText?: string;
  /** The ayah's glyph words; used per word, like the Arabic text, only when they line up with the glosses. */
  glyphWords?: readonly GlyphWord[] | null;
};

type LoadStatus = "idle" | "loading" | "ready" | "error";

/** The Arabic word for each gloss position, or null for all when the counts differ (never guessed). */
export function arabicWordsForGlosses(arabicText: string | undefined, glossCount: number): (string | null)[] {
  const words = arabicText?.trim().split(/\s+/).filter(Boolean) ?? [];
  return words.length === glossCount ? words : Array.from({ length: glossCount }, () => null);
}

export function StudyAid({
  surahNumber,
  ayahNumber,
  tafsirEnabled,
  wordByWordEnabled,
  arabicText,
  glyphWords,
}: StudyAidProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [studyAyah, setStudyAyah] = useState<QuranStudyAyahPublic | null>(null);
  const [status, setStatus] = useState<LoadStatus>("idle");
  const panelId = `study-${surahNumber}-${ayahNumber}`;

  useEffect(() => {
    if (!isOpen || studyAyah || (!tafsirEnabled && !wordByWordEnabled)) return;

    const controller = new AbortController();
    let active = true;
    void fetch(`/api/study/${surahNumber}/${ayahNumber}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Study content is unavailable.");
        const result = QuranStudyAyahPublicSchema.safeParse((await response.json()) as unknown);
        if (!result.success) throw new Error("Study content did not pass validation.");
        return result.data;
      })
      .then((result) => {
        if (!active) return;
        setStudyAyah(result);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof Error && error.name === "AbortError")) return;
        setStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [ayahNumber, isOpen, studyAyah, surahNumber, tafsirEnabled, wordByWordEnabled]);

  if (!tafsirEnabled && !wordByWordEnabled) return null;

  const arabicWords = arabicWordsForGlosses(arabicText, studyAyah?.words.length ?? 0);

  return (
    <section className="study-aid">
      <button
        aria-controls={panelId}
        aria-expanded={isOpen}
        className="study-aid__toggle"
        onClick={() => {
          if (!isOpen && !studyAyah) setStatus("loading");
          setIsOpen((open) => !open);
        }}
        type="button"
      >
        {tafsirEnabled && wordByWordEnabled ? "Tafsir and word-by-word study" : tafsirEnabled ? "Tafsir" : "Word-by-word study"} {isOpen ? "−" : "+"}
      </button>
      {isOpen ? (
        <div className="study-aid__content space-y-5" id={panelId}>
          {status === "loading" || status === "idle" ? (
            <p className="text-sm text-[var(--muted)]" role="status">Loading study resources…</p>
          ) : status === "error" ? (
            <p className="text-sm text-[var(--muted)]" role="status">
              Study resources are unavailable right now. Quran reading remains available.
            </p>
          ) : studyAyah ? (
            <>
              {tafsirEnabled && studyAyah.tafsir ? (
              <section aria-labelledby={`${panelId}-tafsir-title`}>
                <h3 className="font-semibold text-[var(--green)]" id={`${panelId}-tafsir-title`}>
                  Tafsir · Abridged Explanation of the Quran
                </h3>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Explanatory commentary, not Quran text.{" "}
                  <a className="underline" href={studyAyah.sources.tafsir.url} rel="noreferrer" target="_blank">
                    Source details
                  </a>
                </p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[var(--ink)]">{studyAyah.tafsir}</p>
              </section>
              ) : null}
              {wordByWordEnabled && studyAyah.words.length > 0 ? (
              <section aria-labelledby={`${panelId}-words-title`}>
                <h3 className="font-semibold text-[var(--green)]" id={`${panelId}-words-title`}>
                  Arabic and English word-by-word glosses
                </h3>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Glosses follow the source’s word positions; missing glosses are not reconstructed.{" "}
                  <a className="underline" href={studyAyah.sources.wordByWord.url} rel="noreferrer" target="_blank">
                    Source details
                  </a>
                </p>
                <GlyphFontFaces pages={glyphPagesOf([glyphWords])} />
                <ol className="mt-3 flex flex-wrap gap-2">
                  {studyAyah.words.map((word, index) => {
                    const arabic = arabicWords[index];
                    return (
                      <li key={word.number} className="rounded-lg bg-[var(--paper)] px-3 py-2 text-sm">
                        <span className="mr-2 text-xs text-[var(--muted)]">{word.number}</span>
                        {arabic ? (
                          <QuranText
                            as="span"
                            baseRem={1.125}
                            className="mr-2"
                            glyphWords={glyphWords && glyphWords.length === studyAyah.words.length ? [glyphWords[index]!] : null}
                            text={arabic}
                          />
                        ) : null}
                        {word.gloss ?? <span className="text-[var(--muted)]">No gloss in source</span>}
                      </li>
                    );
                  })}
                </ol>
              </section>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}