import Link from "next/link";
import { getJuzIndex } from "@qiraathub/quran-data/juz";
import { getSurahDetails, getSurahIndex } from "@qiraathub/quran-data/catalog";

export type QuranIndexView = "surah" | "juz" | "revelation";

const VIEWS: readonly { id: QuranIndexView; label: string; href: string }[] = [
  { id: "surah", label: "Surah", href: "/quran" },
  { id: "juz", label: "Juz", href: "/juz" },
  { id: "revelation", label: "Revelation Order", href: "/quran?view=revelation" },
];

export function parseQuranIndexView(value: string | string[] | undefined): QuranIndexView {
  return value === "revelation" ? "revelation" : "surah";
}

/**
 * Tabbed index of the Quran (feature flag `readerV2`): Surah, Juz and Revelation Order. The tabs are
 * plain links, so every view works without JavaScript. Data comes from the bundled corpus only.
 */
export function QuranIndex({ view }: Readonly<{ view: QuranIndexView }>) {
  const surahs = getSurahIndex();
  const ordered =
    view === "revelation"
      ? [...surahs].sort(
          (left, right) =>
            (getSurahDetails(left.number)?.revelationOrder ?? Number.MAX_SAFE_INTEGER) -
            (getSurahDetails(right.number)?.revelationOrder ?? Number.MAX_SAFE_INTEGER),
        )
      : surahs;

  return (
    <section aria-label="Quran index" className="qx">
      <nav aria-label="Index views" className="qx-tabs">
        {VIEWS.map((tab) => (
          <Link aria-current={tab.id === view ? "page" : undefined} className="qx-tab" href={tab.href} key={tab.id}>
            {tab.label}
          </Link>
        ))}
      </nav>

      {view === "juz" ? (
        <ol aria-label="Juz" className="qx-grid">
          {getJuzIndex().map((juz) => {
            const start = surahs[juz.start.surah - 1];
            const end = surahs[juz.end.surah - 1];
            return (
              <li key={juz.number}>
                <Link className="qx-card" href={`/surah/${juz.start.surah}#ayah-${juz.start.ayah}`}>
                  <span className="qx-card__number">{juz.number}</span>
                  <span className="qx-card__body">
                    <span className="qx-card__title">Juz {juz.number}</span>
                    <span className="qx-card__meta">
                      {start?.nameTransliteration} {juz.start.surah}:{juz.start.ayah} to {end?.nameTransliteration}{" "}
                      {juz.end.surah}:{juz.end.ayah}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <ol aria-label={view === "revelation" ? "Surahs in order of revelation" : "Surahs"} className="qx-grid">
          {ordered.map((surah, index) => (
            <li key={surah.number}>
              <Link className="qx-card" href={`/surah/${surah.number}`}>
                <span className="qx-card__number">{view === "revelation" ? index + 1 : surah.number}</span>
                <span className="qx-card__body">
                  <span className="qx-card__title">{surah.nameTransliteration}</span>
                  <span className="qx-card__meta">
                    {view === "revelation" ? `Surah ${surah.number} · ` : ""}
                    {surah.ayahCount} {surah.ayahCount === 1 ? "ayah" : "ayahs"}
                  </span>
                </span>
                <span className="qx-card__arabic" dir="rtl" lang="ar">
                  {surah.nameArabic}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
