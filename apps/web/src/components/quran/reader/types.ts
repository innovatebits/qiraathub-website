import type {
  QuranReaderSurah,
  QuranSurahDetails,
  QuranSurahSummary,
} from "@qiraathub/quran-data/reader";
import type { FeatureFlags } from "@/lib/features/features";
import type { TafsirChoice } from "../VerseResources";
import type { SwitcherJuz, SwitcherPage, SwitcherSurah } from "../SurahSwitcher";
import type { AyahLocation } from "@/lib/reader/ayah-locations";
import type { SurahGlyphs } from "@/lib/reader/glyph-data";

export type SurahReaderV2Props = {
  surah: QuranReaderSurah;
  details?: QuranSurahDetails;
  features: FeatureFlags;
  previousSurah?: QuranSurahSummary;
  nextSurah?: QuranSurahSummary;
  /** Data for the Surah/Juz side panel; the panel is omitted when not given. */
  switcher?: {
    surahs: readonly SwitcherSurah[];
    juz: readonly SwitcherJuz[];
    pages?: readonly SwitcherPage[];
  };
  /** Page, Juz and Hizb per ayah (index 0 = ayah 1) for the centre of the context bar. */
  locations?: readonly AyahLocation[];
  /** English meaning of the surah name ("The Opener"); shown only when the data has been imported. */
  translatedName?: string;
  /** Short English introduction to the surah; shown only when the data has been imported. */
  description?: string;
  /** QPC V2 glyph words per ayah. When given, the Arabic is drawn from the per-page fonts in `glyphFonts`. */
  glyphs?: SurahGlyphs;
  /** Downloaded translations the reader can switch to (device-local choice); omitted when none were imported. */
  translationChoices?: readonly { id: string; name: string; language: string; rtl: boolean }[];
  /** Downloaded transliterations (device-local choice); the bundled English one is used when none is chosen. */
  transliterationChoices?: readonly {
    id: string;
    name: string;
    language: string;
  }[];
  /** Tafsirs with per-surah files; the Tafsirs tab shows a picker over them when given. */
  tafsirSources?: readonly TafsirChoice[];
  glyphFonts?: readonly { page: number; url: string }[];
  /** English gloss of each word per ayah (index 0 = word 1); drives the inline word-by-word display. */
  wordGlosses?: Readonly<Record<number, readonly (string | null)[]>>;
};

/** Page, Juz and Hizb of the selected ayah, for the centre of the context bar. */
export type ReaderWhere = { page?: number; juz?: number; hizb?: number };
