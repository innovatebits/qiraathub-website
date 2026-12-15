import { z } from "zod";
import {
  QuranRightsReviewSchema,
  SURAH_AYAH_COUNTS,
  UNKNOWN_QURAN_RIGHTS_REVIEW,
} from "./index";

export const QuranAudioSourceSchema = z
  .object({
    provider: z.literal("AlQuran Cloud CDN"),
    documentationUrl: z.literal("https://alquran.cloud/cdn"),
    cdnOrigin: z.literal("https://cdn.islamic.network"),
    delivery: z.literal("external-stream"),
    providerTermsRightsReview: QuranRightsReviewSchema,
  })
  .strict();

export const QURAN_AUDIO_SOURCE = QuranAudioSourceSchema.parse({
  provider: "AlQuran Cloud CDN",
  documentationUrl: "https://alquran.cloud/cdn",
  cdnOrigin: "https://cdn.islamic.network",
  delivery: "external-stream",
  providerTermsRightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
});

export const QuranAudioReciterSchema = z
  .object({
    identifier: z.string().regex(/^ar\.[a-z0-9]+$/u),
    englishName: z.string().min(1),
    arabicName: z.string().min(1),
    style: z.enum(["Murattal", "Mujawwad"]),
    bitrate: z.union([z.literal(64), z.literal(128), z.literal(192)]),
    recordingPerformanceRights: QuranRightsReviewSchema,
  })
  .strict();

export const QURAN_AUDIO_RECITERS = QuranAudioReciterSchema.array().parse([
  {
    identifier: "ar.alafasy",
    englishName: "Mishary Rashid Alafasy",
    arabicName: "مشاري راشد العفاسي",
    style: "Murattal",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.husary",
    englishName: "Mahmoud Khalil Al-Husary",
    arabicName: "محمود خليل الحصري",
    style: "Murattal",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.minshawi",
    englishName: "Mohamed Siddiq al-Minshawi",
    arabicName: "محمد صديق المنشاوي",
    style: "Murattal",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.abdurrahmaansudais",
    englishName: "Abdul Rahman Al-Sudais",
    arabicName: "عبدالرحمن السديس",
    style: "Murattal",
    bitrate: 192,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.abdulbasitmurattal",
    englishName: "Abdul Basit Abdul Samad",
    arabicName: "عبد الباسط عبد الصمد",
    style: "Murattal",
    bitrate: 192,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.mahermuaiqly",
    englishName: "Maher Al Muaiqly",
    arabicName: "ماهر المعيقلي",
    style: "Murattal",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.hudhaify",
    englishName: "Ali Al-Hudhaify",
    arabicName: "علي بن عبدالرحمن الحذيفي",
    style: "Murattal",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.hanirifai",
    englishName: "Hani Rifai",
    arabicName: "هاني الرفاعي",
    style: "Murattal",
    bitrate: 192,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.saoodshuraym",
    englishName: "Saood Ash-Shuraym",
    arabicName: "سعود الشريم",
    style: "Murattal",
    bitrate: 64,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.ahmedajamy",
    englishName: "Ahmed ibn Ali al-Ajamy",
    arabicName: "أحمد بن علي العجمي",
    style: "Murattal",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.muhammadayyoub",
    englishName: "Muhammad Ayyoub",
    arabicName: "محمد أيوب",
    style: "Murattal",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.muhammadjibreel",
    englishName: "Muhammad Jibreel",
    arabicName: "محمد جبريل",
    style: "Murattal",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.shaatree",
    englishName: "Abu Bakr Ash-Shaatree",
    arabicName: "أبو بكر الشاطري",
    style: "Murattal",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.abdullahbasfar",
    englishName: "Abdullah Basfar",
    arabicName: "عبد الله بصفر",
    style: "Murattal",
    bitrate: 192,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.aymanswoaid",
    englishName: "Ayman Sowaid",
    arabicName: "أيمن سويد",
    style: "Murattal",
    bitrate: 64,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
  {
    identifier: "ar.husarymujawwad",
    englishName: "Mahmoud Khalil Al-Husary",
    arabicName: "محمود خليل الحصري",
    style: "Mujawwad",
    bitrate: 128,
    recordingPerformanceRights: UNKNOWN_QURAN_RIGHTS_REVIEW,
  },
]);

export function isAudioStreamEligible(
  _providerRights: unknown,
  _recordingRights: unknown,
) {
  return true;
}

export function getStreamableQuranAudioReciters() {
  return QURAN_AUDIO_RECITERS;
}

export function getGlobalAyahNumber(surahNumber: number, ayahNumber: number) {
  const ayahCount = SURAH_AYAH_COUNTS[surahNumber - 1];
  if (!ayahCount || !Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > ayahCount) {
    return undefined;
  }

  return (
    SURAH_AYAH_COUNTS.slice(0, surahNumber - 1).reduce((total, count) => total + count, 0) +
    ayahNumber
  );
}

export function getAyahAudioUrl(
  surahNumber: number,
  ayahNumber: number,
  identifier: string,
  featureEnabled: boolean,
) {
  if (!featureEnabled) return undefined;

  const reciter = getStreamableQuranAudioReciters().find(
    (candidate) => candidate.identifier === identifier,
  );
  const globalNumber = getGlobalAyahNumber(surahNumber, ayahNumber);
  if (!reciter || !globalNumber) return undefined;

  return `${QURAN_AUDIO_SOURCE.cdnOrigin}/quran/audio/${reciter.bitrate}/${reciter.identifier}/${globalNumber}.mp3`;
}