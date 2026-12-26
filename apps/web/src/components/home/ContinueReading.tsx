"use client";

import Link from "next/link";
import { useLastPosition } from "@/lib/personal/last-position";

type SurahName = Readonly<{ number: number; name: string; arabic: string; ayahCount: number }>;

/** "Continue reading" card from the device-local last position; falls back to starting at Al-Fatihah. */
export function ContinueReading({ surahs }: Readonly<{ surahs: readonly SurahName[] }>) {
  const position = useLastPosition();
  const surah = position ? surahs.find((item) => item.number === position.surah) : undefined;
  const target = position && surah ? { surah, ayah: Math.min(position.ayah, surah.ayahCount) } : null;
  const first = surahs[0];

  return (
    <section aria-labelledby="hx-continue" className="hx-section">
      <h2 className="hx-section__title" id="hx-continue">
        {target ? "Continue reading" : "Start reading"}
      </h2>
      {target ? (
        <Link className="hx-continue" href={`/surah/${target.surah.number}#ayah-${target.ayah}`}>
          <span className="hx-continue__name">
            {target.surah.number}. {target.surah.name}
          </span>
          <span className="hx-continue__meta">Ayah {target.ayah}</span>
          <span className="hx-continue__arabic" dir="rtl" lang="ar">
            {target.surah.arabic}
          </span>
        </Link>
      ) : first ? (
        <Link className="hx-continue" href={`/surah/${first.number}`}>
          <span className="hx-continue__name">
            {first.number}. {first.name}
          </span>
          <span className="hx-continue__meta">Begin with the opening surah</span>
          <span className="hx-continue__arabic" dir="rtl" lang="ar">
            {first.arabic}
          </span>
        </Link>
      ) : null}
    </section>
  );
}
