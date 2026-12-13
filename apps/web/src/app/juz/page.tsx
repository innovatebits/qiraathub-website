import type { Metadata } from "next";
import Link from "next/link";
import { getJuzIndex } from "@qiraathub/quran-data/juz";
import { QuranIndex } from "@/components/quran/QuranIndex";
import { featureFlags } from "@/lib/features";
import { getSurahIndex } from "@qiraathub/quran-data/reader";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Browse by Juz",
  description: "Browse the Quran by its 30 Juz reading divisions and open any Juz in the public reader.",
};

export default function JuzPage() {
  if (featureFlags.readerV2) {
    return (
      <main className="qx-page" id="main-content">
        <h1 className="qx-heading">The Quran</h1>
        <QuranIndex view="juz" />
      </main>
    );
  }

  const juzs = getJuzIndex();
  const surahs = getSurahIndex();

  return (
    <main id="main-content" className="mx-auto min-h-[60vh] max-w-7xl px-5 pb-16 sm:px-8">

      <section className="quran-index__intro juz-index__intro">
        <div className="juz-index__heading">
          <h1>Browse by Juz</h1>
          <span>30 reading divisions</span>
        </div>
        <p className="mt-5 max-w-2xl text-base leading-7 text-[var(--muted)]">
          Choose a Juz to open the existing reader at its first ayah. You can continue reading without signing in.
        </p>
      </section>

      <ol aria-label="Juz reading divisions" className="juz-grid">
        {juzs.map((juz) => {
          const startSurah = surahs[juz.start.surah - 1];
          const endSurah = surahs[juz.end.surah - 1];
          const startName = startSurah?.nameTransliteration ?? `Surah ${juz.start.surah}`;
          const endName = endSurah?.nameTransliteration ?? `Surah ${juz.end.surah}`;

          return (
            <li key={juz.number}>
              <Link
                className="juz-link"
                href={`/surah/${juz.start.surah}#ayah-${juz.start.ayah}`}
              >
                <span className="juz-link__title">Juz {juz.number}</span>
                <span className="juz-link__range">
                  Starts: {startName} {juz.start.surah}:{juz.start.ayah}
                  <br />
                  Ends: {endName} {juz.end.surah}:{juz.end.ayah}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      <aside aria-label="Juz boundary sources" className="source-note mt-10 border-t pt-5 text-xs leading-5">
        <p>
          Boundary references: <a className="underline underline-offset-2" href="https://api.quran.com/api/v4/juzs" rel="noreferrer" target="_blank">Quran.com</a>,
          cross-checked against <a className="underline underline-offset-2" href="https://quran411.com/juz-breakdown" rel="noreferrer" target="_blank">Quran411</a>.
        </p>
      </aside>
    </main>
  );
}