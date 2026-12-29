import { QURAN_AUDIO_RECITERS } from "@qiraathub/quran-data/audio";
import { getCatalogue, type CatalogueKind } from "@qiraathub/quran-data/catalogue";
import type { FeatureFlags } from "../features/features";

/**
 * The public Sources & Attributions catalogue (issue #116, ADR-018).
 *
 * This is a curated public projection, never the internal rights register:
 * edition name, language, creator where the record names one, source
 * catalogue/project and source link, and a licence only where the bundled
 * evidence establishes one (the two OFL fonts). Internal rights-review
 * metadata stays in governance records and must never reach this module's
 * output — `findInternalMetadata` below is the guard the tests enforce.
 * A credit here is attribution, not a statement about a source's licence;
 * each work remains under its own terms (see the content disclaimer).
 */
export type AttributionEntry = Readonly<{
  id: string;
  /** The exact resource or edition being credited. */
  name: string;
  /** Creator, translator or reciter, only where the source record names one. */
  creator?: string;
  /** Language or style detail, where it helps tell editions apart. */
  detail?: string;
  /** Source catalogue or provider the resource was obtained from. Distinct from the creator. */
  sourceName: string;
  sourceUrl: string;
  /** Only where bundled evidence establishes the licence (e.g. a shipped OFL.txt). */
  licence?: Readonly<{ name: string; url: string }>;
}>;

export type AttributionFamily = Readonly<{
  id: string;
  title: string;
  entries: readonly AttributionEntry[];
}>;

const QUL = "Quranic Universal Library (QUL)";
const OFL = { name: "SIL Open Font License 1.1", url: "https://scripts.sil.org/OFL" } as const;

/** Catalogue editions as public credits: name, language and source link only. */
function catalogueEntries(kind: CatalogueKind): AttributionEntry[] {
  return getCatalogue(kind).map((entry) => ({
    id: `${kind}-${entry.id}`,
    name: entry.name,
    ...(entry.language ? { detail: entry.language } : {}),
    sourceName: QUL,
    sourceUrl: entry.sourceUrl,
  }));
}

/**
 * Credits grouped by resource family, following what is switched on today
 * (the same rule as `getCredits`): a family or entry appears only when the
 * resource it credits is available under the current feature flags.
 */
export function getAttributionFamilies(features: FeatureFlags): AttributionFamily[] {
  const families: AttributionFamily[] = [
    {
      id: "quran-text",
      title: "Arabic Quran text and script",
      entries: [
        {
          id: "uthmani-simple",
          name: "Uthmani Simple (Ayah by Ayah, Hafs, Me-Quran)",
          detail: "Arabic text edition",
          sourceName: QUL,
          sourceUrl: "https://qul.tarteel.ai/resources/quran-script/82",
        },
        ...(features.glyphScript
          ? [
              {
                id: "qpc-v2-glyph-fonts",
                name: "QPC V2 glyph fonts and word codes",
                detail: "Per-page Mushaf script rendering",
                sourceName: QUL,
                sourceUrl: "https://qul.tarteel.ai/resources/font/qpc-v2-font",
              },
            ]
          : []),
      ],
    },
  ];

  if (features.translations) {
    families.push({
      id: "translations",
      title: "Translations",
      entries: [
        // The reader's bundled English edition lives in companions data, not the catalogue library.
        {
          id: "translation-saheeh-international",
          name: "Saheeh International",
          detail: "English",
          sourceName: QUL,
          sourceUrl: "https://qul.tarteel.ai/resources/translation/193",
        },
        ...catalogueEntries("translation"),
      ],
    });
  }
  if (features.transliteration) {
    families.push({
      id: "transliteration",
      title: "Transliteration",
      entries: [
        {
          id: "transliteration-english-transliteration-tajweed",
          name: "English Transliteration (Tajweed)",
          detail: "English",
          sourceName: QUL,
          sourceUrl: "https://qul.tarteel.ai/resources/transliteration",
        },
        ...catalogueEntries("transliteration"),
      ],
    });
  }
  if (features.wordByWord) {
    families.push({
      id: "word-by-word",
      title: "Word-by-word translation",
      entries: [
        {
          id: "english-word-by-word",
          name: "English Word by Word Translation",
          detail: "English glosses shown under each Arabic word",
          sourceName: QUL,
          sourceUrl: "https://qul.tarteel.ai/resources/translation/92",
        },
      ],
    });
  }
  if (features.tafsir) {
    families.push({ id: "tafsir", title: "Tafsir", entries: catalogueEntries("tafsir") });
  }

  families.push({
    id: "metadata-artwork",
    title: "Surah and Juz metadata, and artwork",
    entries: [
      {
        id: "surah-metadata",
        name: "Surah names and metadata",
        sourceName: QUL,
        sourceUrl: "https://qul.tarteel.ai/resources/quran-metadata/70",
      },
      ...(features.surahDescriptions
        ? [
            {
              id: "surah-info-english",
              name: "Surah Info (English)",
              detail: "Surah introductions",
              sourceName: QUL,
              sourceUrl: "https://qul.tarteel.ai/resources/surah-info/surah-info-english",
            },
          ]
        : []),
      {
        id: "hizb-rub-metadata",
        name: "Hizb and Rub metadata",
        sourceName: QUL,
        sourceUrl: "https://qul.tarteel.ai/resources/quran-metadata/hizb",
      },
      {
        id: "juz-boundaries",
        name: "Juz boundaries",
        sourceName: "Quran.com Content API",
        sourceUrl: "https://api.quran.com/api/v4/juzs",
      },
      ...(features.surahHeaders && features.mushafLayout
        ? [
            {
              id: "surah-header-artwork",
              name: "Surah name header artwork",
              creator: "Naveed Ahmad and Muath Ahmed Ibn-Hassan",
              sourceName: QUL,
              sourceUrl: "https://qul.tarteel.ai/resources/font/surah-name-header-svg",
            },
          ]
        : []),
    ],
  });

  if (features.audio) {
    families.push({
      id: "audio",
      title: "Audio recitation",
      entries: QURAN_AUDIO_RECITERS.map((reciter) => ({
        id: `audio-${reciter.identifier}`,
        name: `Recitation by ${reciter.englishName}`,
        creator: reciter.englishName,
        detail: `${reciter.arabicName} · ${reciter.style} · streamed ayah audio`,
        sourceName: "AlQuran Cloud CDN",
        sourceUrl: "https://alquran.cloud/cdn",
      })),
    });
  }

  families.push({
    id: "fonts-assets",
    title: "Fonts",
    entries: [
      {
        id: "figtree",
        name: "Figtree typeface",
        creator: "The Figtree Project Authors",
        sourceName: "Figtree project",
        sourceUrl: "https://github.com/erikdkennedy/figtree",
        licence: OFL,
      },
      {
        id: "barlow-semi-condensed",
        name: "Barlow Semi Condensed typeface",
        creator: "The Barlow Project Authors",
        sourceName: "Barlow project",
        sourceUrl: "https://github.com/jpt/barlow",
        licence: OFL,
      },
    ],
  });

  return families.filter((family) => family.entries.length > 0);
}

/** Internal governance vocabulary that must never appear in public attribution output (ADR-018). */
export const INTERNAL_METADATA_TERMS = [
  "unreviewed",
  "unknown",
  "unverified",
  "rights-review",
  "rightsreview",
  "rightsholder",
  "rights holder",
  "not cleared",
  "review pending",
  "attributionstatus",
  "reviewstatus",
] as const;

/** Returns every internal term found in the serialised families; empty means the output is clean. */
export function findInternalMetadata(families: readonly AttributionFamily[]): string[] {
  const serialised = JSON.stringify(families).toLowerCase();
  return INTERNAL_METADATA_TERMS.filter((term) => serialised.includes(term));
}
