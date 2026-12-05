import surahHeaderSourceJson from "./data/surah-header-source.json";
import {
  isQuranContentDisplayPermitted,
  QuranSourceSchema,
} from "./index";

const surahHeaderSource = QuranSourceSchema.parse(
  surahHeaderSourceJson as unknown,
);

export function isSurahHeaderArtworkClearedForDisplay() {
  return isQuranContentDisplayPermitted(surahHeaderSource.rightsReview);
}
