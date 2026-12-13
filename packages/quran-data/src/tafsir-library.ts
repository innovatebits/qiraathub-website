import libraryJson from "./data/tafsir-library.json";
import { TafsirLibrarySchema } from "./tafsir-text";

const library = TafsirLibrarySchema.parse(libraryJson as unknown);

/** Tafsirs whose per-surah files were generated into `apps/web/public/tafsir/<id>/<surah>.json`. */
export function getTafsirLibrary(): Array<{ id: string; name: string; url: string }> {
  return library.sources.map((entry) => ({ id: entry.id, name: entry.name, url: entry.source.url }));
}
