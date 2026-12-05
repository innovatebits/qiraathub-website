import Link from "next/link";

export default function SurahNotFound() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-20 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">Surah not found</h1>
      <p className="mt-4 text-base leading-7 text-[var(--muted)]">
        Surahs are numbered from 1 to 114. Choose a Surah or Juz from the public reader to continue.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link className="button-primary" href="/quran">
          Browse all 114 surahs
        </Link>
        <Link className="button-secondary" href="/juz">
          Browse by Juz
        </Link>
        <Link className="button-secondary" href="/">
          Go home
        </Link>
      </div>
    </main>
  );
}
