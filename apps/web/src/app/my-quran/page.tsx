import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { noIndex } from "@/lib/site/seo";
import { deleteBookmarkAction, deleteNoteAction } from "@/app/actions/personal-data";
import { AccountPageShell } from "@/components/account/AccountPageShell";
import { getSurahIndex } from "@qiraathub/quran-data/catalog";
import { getAccountGate } from "@/lib/auth/account-gate";
import { getPersonalData } from "@/lib/personal/personal-data";
import { featureFlags } from "@/lib/features/features";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: noIndex,
  title: "My Quran",
  description: "Your saved ayahs, recent reading and private notes.",
};

type TabId = "saved" | "recent" | "notes";

export default async function MyQuranPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const candidates: { id: TabId; label: string; enabled: boolean }[] = [
    { id: "saved", label: "Saved", enabled: featureFlags.bookmarks },
    { id: "recent", label: "Recent", enabled: featureFlags.readingProgress },
    { id: "notes", label: "Notes & Reflections", enabled: featureFlags.notes },
  ];
  const tabs = candidates.filter((tab) => tab.enabled);
  if (!tabs.length) notFound();

  const params = await searchParams;
  const active: TabId = tabs.find((tab) => tab.id === params.tab)?.id ?? tabs[0]!.id;
  const gate = await getAccountGate();
  const data = gate.kind === "ok" ? await getPersonalData() : null;
  const surahs = getSurahIndex();
  const name = (surah: number) => surahs[surah - 1]?.nameTransliteration ?? `Surah ${surah}`;

  return (
    <AccountPageShell gate={gate} signedOutText="Your bookmarks and notes are private to your account." title="My Quran">
      {data ? (
        <>
          <nav aria-label="My Quran sections" className="account-tabs">
            {tabs.map((tab) => (
              <Link aria-current={tab.id === active ? "page" : undefined} className="account-tab" href={`/my-quran?tab=${tab.id}`} key={tab.id}>
                {tab.label}
              </Link>
            ))}
          </nav>

          {active === "saved" ? (
            <section aria-labelledby="saved-title" className="account-section">
              <h2 className="account-section__title" id="saved-title">Saved ayahs</h2>
              {data.bookmarks.length ? (
                <ul className="account-list">
                  {data.bookmarks.map((bookmark) => (
                    <li className="panel-tight account-card account-row" key={bookmark.id}>
                      <Link className="font-medium text-[var(--green)] hover:underline" href={`/surah/${bookmark.surah_number}#ayah-${bookmark.ayah_number}`}>
                        {name(bookmark.surah_number)} · Ayah {bookmark.ayah_number}
                      </Link>
                      <form action={deleteBookmarkAction}>
                        <input name="id" type="hidden" value={bookmark.id} />
                        <button className="auth-link" type="submit">Remove</button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="account-muted">No saved ayahs yet. Save an ayah from the reader.</p>
              )}
            </section>
          ) : null}

          {active === "recent" ? (
            <section aria-labelledby="recent-title" className="account-section">
              <h2 className="account-section__title" id="recent-title">Where you left off</h2>
              {data.progress ? (
                <Link className="panel-tight account-card account-row" href={`/surah/${data.progress.surah_number}#ayah-${data.progress.ayah_number}`}>
                  <span className="font-medium text-[var(--green)]">Continue {name(data.progress.surah_number)}, ayah {data.progress.ayah_number}</span>
                  <span className="account-muted">{new Date(data.progress.updated_at).toLocaleDateString("en", { dateStyle: "medium" })}</span>
                </Link>
              ) : (
                <p className="account-muted">No reading position saved yet.</p>
              )}
              {featureFlags.readingHistory ? (
                <p className="account-muted">See your streak and totals in <Link className="auth-link" href="/reading-history">Reading History</Link>.</p>
              ) : null}
            </section>
          ) : null}

          {active === "notes" ? (
            <section aria-labelledby="notes-title" className="account-section">
              <h2 className="account-section__title" id="notes-title">Notes &amp; Reflections</h2>
              {data.notes.length ? (
                <ul className="account-list">
                  {data.notes.map((note) => (
                    <li className="panel-tight account-card" key={note.id}>
                      <div className="account-row">
                        <Link className="font-medium text-[var(--green)] hover:underline" href={`/surah/${note.surah_number}#ayah-${note.ayah_number}`}>
                          {name(note.surah_number)} · Ayah {note.ayah_number}
                        </Link>
                        <form action={deleteNoteAction}>
                          <input name="id" type="hidden" value={note.id} />
                          <button className="auth-link" type="submit">Remove</button>
                        </form>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--ink)]">{note.content}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="account-muted">No notes yet. Add a private note from an ayah.</p>
              )}
            </section>
          ) : null}
        </>
      ) : null}
    </AccountPageShell>
  );
}
