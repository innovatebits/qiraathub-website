/**
 * Domain contracts for verified Quran content (Phase 3B, ADR-028: moved
 * here from the retired `@qiraathub/quran` stub package).
 *
 * Do not populate these contracts with generated or unverified Quran text.
 * Each dataset must carry source, edition, version and licensing metadata.
 *
 * `AyahReference` is deliberately NOT redeclared here: the single canonical
 * definition is the Zod-backed `AyahReference` in `./index.ts`
 * (`{ surahNumber, ayahNumber }`). The retired package carried a second,
 * incompatible `{ surah, ayah }` shape; Phase 3B unifies on the schema one.
 */

export type SurahNumber = number & { readonly __brand: "SurahNumber" };
export type AyahNumber = number & { readonly __brand: "AyahNumber" };

export interface ContentProvenance {
  sourceName: string;
  sourceUrl: string;
  edition: string;
  version: string;
  license: string;
  retrievedAt: string;
}

export interface SurahMetadata {
  number: SurahNumber;
  nameArabic: string;
  nameTransliteration: string;
  nameTranslation: string;
  ayahCount: number;
}
