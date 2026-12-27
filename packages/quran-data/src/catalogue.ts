import tafsirJson from "./data/tafsir-library.json";
import translationJson from "./data/translation-library.json";
import transliterationJson from "./data/transliteration-library.json";
import { TafsirLibrarySchema } from "./tafsir-text";
import { TranslationLibrarySchema } from "./translation-library";

/**
 * The data-driven content catalogue (ADR-030, issue #81): every shipped
 * translation, transliteration and tafsir edition as data, with its rights
 * metadata carried verbatim from the library records. Rights status is
 * reported honestly (`unreviewed` / `unknown` where that is the record) and
 * is never a runtime gate (ADR-022); this module only makes the inventory
 * queryable in one place instead of three library files.
 */
export type CatalogueKind = "translation" | "transliteration" | "tafsir";

export interface CatalogueEntry {
  kind: CatalogueKind;
  id: string;
  name: string;
  /** Display language; null for tafsir records that do not carry one. */
  language: string | null;
  sourceUrl: string;
  rights: {
    reviewStatus: string;
    attributionStatus: string;
    permissions: {
      publicDisplay: string;
      redistribution: string;
      offlineCaching: string;
      commercialUse: string;
    };
  };
}

function rightsOf(source: {
  rightsReview: {
    reviewStatus: string;
    attribution: { status: string };
    permissions: CatalogueEntry["rights"]["permissions"];
  };
}): CatalogueEntry["rights"] {
  return {
    reviewStatus: source.rightsReview.reviewStatus,
    attributionStatus: source.rightsReview.attribution.status,
    permissions: { ...source.rightsReview.permissions },
  };
}

const translations = TranslationLibrarySchema.parse(translationJson as unknown);
const transliterations = TranslationLibrarySchema.parse(transliterationJson as unknown);
const tafsirs = TafsirLibrarySchema.parse(tafsirJson as unknown);

const ENTRIES: CatalogueEntry[] = [
  ...translations.sources.map((e) => ({
    kind: "translation" as const,
    id: e.id,
    name: e.name,
    language: e.language,
    sourceUrl: e.source.url,
    rights: rightsOf(e.source),
  })),
  ...transliterations.sources.map((e) => ({
    kind: "transliteration" as const,
    id: e.id,
    name: e.name,
    language: e.language,
    sourceUrl: e.source.url,
    rights: rightsOf(e.source),
  })),
  ...tafsirs.sources.map((e) => ({
    kind: "tafsir" as const,
    id: e.id,
    name: e.name,
    language: null,
    sourceUrl: e.source.url,
    rights: rightsOf(e.source),
  })),
];

export function getCatalogue(kind?: CatalogueKind): CatalogueEntry[] {
  return kind ? ENTRIES.filter((e) => e.kind === kind) : [...ENTRIES];
}

export function getCatalogueEntry(kind: CatalogueKind, id: string): CatalogueEntry | undefined {
  return ENTRIES.find((e) => e.kind === kind && e.id === id);
}

/** Languages with at least one shipped translation edition, sorted. */
export function getCatalogueLanguages(): string[] {
  return [...new Set(getCatalogue("translation").map((e) => e.language!))].sort();
}
