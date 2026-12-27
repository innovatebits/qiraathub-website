"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import {
  VERSE_RESOURCE_KINDS,
  VERSE_RESOURCE_LABELS,
  type PublicVerseResource,
  type VerseResourceKind,
} from "@/lib/reader/verse-resource-types";

export type TafsirChoice = Readonly<{ id: string; name: string; url: string }>;
type Props = { surahNumber: number; ayahNumber: number; tafsirSources?: readonly TafsirChoice[] | undefined };
// A number is an alias to another ayah's entry (shared tafsir text).
const surahTafsirSchema = z.record(z.string(), z.union([z.string(), z.number()]));
type SurahTafsir = z.infer<typeof surahTafsirSchema>;

// One surah file per tafsir, shared by every verse row on the page.
const tafsirFiles = new Map<string, Promise<SurahTafsir>>();

function loadTafsirFile(id: string, surah: number): Promise<SurahTafsir> {
  const key = `${id}/${surah}`;
  let file = tafsirFiles.get(key);
  if (!file) {
    file = fetch(`/tafsir/${id}/${surah}.json`).then(async (response) => {
      if (!response.ok) throw new Error("unavailable");
      return surahTafsirSchema.parse(await response.json());
    });
    file.catch(() => tafsirFiles.delete(key));
    tafsirFiles.set(key, file);
  }
  return file;
}

function pickTafsir(file: SurahTafsir, ayah: number): string | undefined {
  const value = file[String(ayah)];
  const resolved = typeof value === "number" ? file[String(value)] : value;
  return typeof resolved === "string" ? resolved : undefined;
}

/** The Tafsirs tab when per-surah tafsir files exist: a picker over the imported tafsirs. */
function TafsirPanel({ sources, surahNumber, ayahNumber }: { sources: readonly TafsirChoice[]; surahNumber: number; ayahNumber: number }) {
  const [choice, setChoice] = useState(sources[0]!.id);
  const [state, setState] = useState<{ id: string; text: string | null; failed: boolean } | null>(null);
  const source = sources.find((item) => item.id === choice) ?? sources[0]!;

  useEffect(() => {
    let active = true;
    loadTafsirFile(choice, surahNumber)
      .then((file) => active && setState({ id: choice, text: pickTafsir(file, ayahNumber) ?? null, failed: false }))
      .catch(() => active && setState({ id: choice, text: null, failed: true }));
    return () => {
      active = false;
    };
  }, [choice, surahNumber, ayahNumber]);

  const current = state?.id === choice ? state : null;
  return (
    <div>
      <label className="qr-resources__picker">
        <span className="sr-only">Tafsir</span>
        <select onChange={(event) => setChoice(event.currentTarget.value)} value={choice}>
          {sources.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      {!current ? (
        <p className="qr-resources__note" role="status">
          Loading tafsir…
        </p>
      ) : current.failed ? (
        <p className="qr-resources__note" role="status">
          This tafsir is unavailable right now. Quran reading is not affected.
        </p>
      ) : current.text === null ? (
        <p className="qr-resources__note" role="status">
          This tafsir has no commentary for this verse.
        </p>
      ) : (
        <>
          <p className="qr-resources__body">{current.text}</p>
          <p className="qr-resources__source">
            Source:{" "}
            <a href={source.url} rel="noreferrer" target="_blank">
              {source.name}
            </a>
          </p>
        </>
      )}
    </div>
  );
}
type Load = { status: "loading" } | { status: "error" } | { status: "ready"; data: PublicVerseResource };

function isPublicVerseResource(value: unknown): value is PublicVerseResource {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<PublicVerseResource>;
  return typeof candidate.available === "boolean" && Array.isArray(candidate.entries);
}

/**
 * The row under each verse (Tafsirs, Lessons, Reflections, Answers, Hadith, Related Content). A tab loads
 * its content on first open. A kind with no imported data says so plainly. Bodies render as plain text.
 */
export function VerseResources({ surahNumber, ayahNumber, tafsirSources }: Props) {
  const [open, setOpen] = useState<VerseResourceKind | null>(null);
  const [loads, setLoads] = useState<Partial<Record<VerseResourceKind, Load>>>({});
  const panelId = `verse-resources-${surahNumber}-${ayahNumber}`;

  useEffect(() => {
    if (!open || loads[open] || (open === "tafsir" && tafsirSources && tafsirSources.length > 0)) return;
    const kind = open;
    const controller = new AbortController();
    void fetch(`/api/verse-resources/${surahNumber}/${ayahNumber}/${kind}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("unavailable");
        const body: unknown = await response.json();
        if (!isPublicVerseResource(body)) throw new Error("invalid");
        setLoads((current) => ({ ...current, [kind]: { status: "ready", data: body } }));
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setLoads((current) => ({ ...current, [kind]: { status: "error" } }));
      });
    return () => controller.abort();
    // `loads` is read only to skip a kind that has already loaded or failed; no entry means still loading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, surahNumber, ayahNumber]);

  const load = open ? loads[open] : undefined;

  return (
    <div className="qr-resources">
      <div aria-label={`Resources for ayah ${surahNumber}:${ayahNumber}`} className="qr-resources__tabs" role="group">
        {VERSE_RESOURCE_KINDS.map((kind) => (
          <button
            aria-controls={panelId}
            aria-expanded={open === kind}
            className="qr-resources__tab"
            key={kind}
            onClick={() => setOpen((current) => (current === kind ? null : kind))}
            type="button"
          >
            {VERSE_RESOURCE_LABELS[kind]}
          </button>
        ))}
      </div>
      {open ? (
        <div className="qr-resources__panel" id={panelId} role="region" aria-label={VERSE_RESOURCE_LABELS[open]}>
          {open === "tafsir" && tafsirSources && tafsirSources.length > 0 ? (
            <TafsirPanel ayahNumber={ayahNumber} sources={tafsirSources} surahNumber={surahNumber} />
          ) : !load || load.status === "loading" ? (
            <p className="qr-resources__note" role="status">
              Loading {VERSE_RESOURCE_LABELS[open].toLowerCase()}…
            </p>
          ) : load.status === "error" ? (
            <p className="qr-resources__note" role="status">
              {VERSE_RESOURCE_LABELS[open]} are unavailable right now. Quran reading is not affected.
            </p>
          ) : !load.data.available ? (
            <p className="qr-resources__note" role="status">
              {VERSE_RESOURCE_LABELS[open]} have not been added yet.
            </p>
          ) : load.data.entries.length === 0 ? (
            <p className="qr-resources__note" role="status">
              No {VERSE_RESOURCE_LABELS[open].toLowerCase()} for this verse.
            </p>
          ) : (
            <ul className="qr-resources__list">
              {load.data.entries.map((entry, index) => (
                <li key={`${entry.sourceName}-${index}`}>
                  <h3>{entry.title ?? entry.sourceName}</h3>
                  <p className="qr-resources__body">{entry.body}</p>
                  <p className="qr-resources__source">
                    Source:{" "}
                    <a href={entry.url ?? entry.sourceUrl} rel="noreferrer" target="_blank">
                      {entry.sourceName}
                    </a>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
