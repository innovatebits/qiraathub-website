import { z } from "zod";

/** Shape of `/api/search`, checked in the browser so a malformed response shows the error state instead of crashing the dialog. */
const searchHitSchema = z.object({
  surahNumber: z.number(),
  surahName: z.string(),
  ayahNumber: z.number(),
  textUthmani: z.string(),
  translation: z.string().nullable(),
  /** QPC glyph words for the ayah when the glyph script is available; the dialog then matches the reader. */
  glyphWords: z.array(z.object({ glyph: z.string(), page: z.number() })).optional(),
});

const surahMatchSchema = z.object({
  surahNumber: z.number(),
  ayahNumber: z.number().optional(),
  name: z.string(),
  arabic: z.string(),
  ayahCount: z.number(),
});

export const searchResponseSchema = z.object({
  results: z.array(searchHitSchema),
  surahs: z.array(surahMatchSchema).optional(),
});

export type SearchHit = z.infer<typeof searchHitSchema>;
