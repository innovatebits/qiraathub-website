import type { Metadata } from "next";
import { noIndex } from "@/lib/seo";
import Link from "next/link";
import { updateProfileAction } from "@/app/actions/personal-data";
import { DeleteAccountForm } from "@/components/account/DeleteAccountForm";
import { SignOutForm } from "@/components/account/SignOutForm";
import { SyncAttention } from "@/components/account/SyncAttention";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { getPersonalData } from "@/lib/personal-data";
import { getAccountIdentityLabel } from "@/lib/account-identity";
import { featureFlags, hasEnabledAuthMethod } from "@/lib/features";
import { getFeatureAvailability } from "@/lib/feature-availability";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: noIndex,
  title: "Account",
  description: "Manage your account and the personal features currently available.",
};

const accountErrorMessages: Record<string, string> = {
  profile: "Your profile could not be saved. Use a language code such as en or ar.",
  "feature-disabled": "That feature is not available right now.",
  invalid: "That request could not be completed. Please try again.",
};

const accountNoticeMessages: Record<string, string> = {
  "password-updated": "Your password has been updated.",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const params = await searchParams;
  const errorMessage = params.error ? accountErrorMessages[params.error] : undefined;
  const noticeMessage = params.notice ? accountNoticeMessages[params.notice] : undefined;
  const personalData = await getPersonalData();
  const features = getFeatureAvailability();
  const signInAvailable = hasEnabledAuthMethod(features);
  const surahs = getSurahIndex();
  const progressSurah = personalData.progress
    ? surahs[personalData.progress.surah_number - 1]
    : undefined;

  return (
    <main id="main-content" className="mx-auto min-h-[60vh] max-w-5xl px-5 pb-16 pt-6 sm:px-8">

      <section className="mt-10">
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--green)]">Your account</h1>
        {errorMessage ? <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900" role="alert">{errorMessage}</p> : null}
        {noticeMessage ? <p className="mt-4 rounded-xl border border-[var(--line)] bg-white p-4 text-sm" role="status">{noticeMessage}</p> : null}
        {!personalData.configured ? (
          <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950" role="status">
            Account features are not available right now. Please try again later.
          </p>
        ) : !personalData.user ? (
          <div className="mt-4 rounded-2xl border border-[var(--line)] bg-white/80 p-5">
            {signInAvailable ? (
              <>
                <p className="text-sm leading-6 text-[var(--muted)]">
                  Sign in to manage your private profile and any personal features currently available.
                  The Quran reader remains available without an account.
                </p>
                <Link className="button-primary mt-4" href="/sign-in">
                  Sign in
                </Link>
              </>
            ) : (
              <p className="text-sm leading-6 text-[var(--muted)]" role="status">
                Sign-in methods are not currently available. The Quran reader remains available without an account.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--line)] bg-white/80 p-5">
              <p className="text-sm text-[var(--muted)]">
                Signed in as{" "}
                <span className="font-medium text-[var(--ink)]">
                  {getAccountIdentityLabel(personalData.user.email)}
                </span>
              </p>
              <SignOutForm ownerId={personalData.user.id} />
            </div>

            <SyncAttention ownerId={personalData.user.id} />

            {features.accountProfile ? (
            <form action={updateProfileAction} className="rounded-2xl border border-[var(--line)] bg-white/80 p-5 sm:p-7">
              <h2 className="text-lg font-semibold text-[var(--green)]">Profile preferences</h2>
              <label className="mt-4 block max-w-sm text-sm font-medium text-[var(--ink)]" htmlFor="preferred-language">
                Preferred language
                <input
                  autoComplete="language"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2.5"
                  defaultValue={personalData.profile?.preferred_language ?? "en"}
                  id="preferred-language"
                  maxLength={35}
                  name="preferredLanguage"
                  pattern="[A-Za-z]{2}(-[A-Za-z0-9]{2,8})*"
                  required
                />
              </label>
              <button className="button-primary mt-4" type="submit">
                Save profile
              </button>
            </form>
            ) : null}

            <section className="grid gap-6 md:grid-cols-2">
              {featureFlags.readingProgress ? (
              <article className="rounded-2xl border border-[var(--line)] bg-white/80 p-5">
                <h2 className="text-lg font-semibold text-[var(--green)]">Reading progress</h2>
                {personalData.progress && progressSurah ? (
                  <Link
                    className="mt-3 inline-block text-sm font-medium text-[var(--green)] hover:underline"
                    href={`/surah/${personalData.progress.surah_number}#ayah-${personalData.progress.ayah_number}`}
                  >
                    Continue {progressSurah.nameTransliteration}, ayah {personalData.progress.ayah_number}
                  </Link>
                ) : (
                  <p className="mt-3 text-sm text-[var(--muted)]">No reading position saved yet.</p>
                )}
              </article>
              ) : null}
              {featureFlags.bookmarks || featureFlags.notes ? (
              <article className="rounded-2xl border border-[var(--line)] bg-white/80 p-5">
                <h2 className="text-lg font-semibold text-[var(--green)]">Personal items</h2>
                <p className="mt-3 text-sm text-[var(--muted)]">
                  {featureFlags.bookmarks ? `${personalData.bookmarks.length} bookmarks` : null}{featureFlags.bookmarks && featureFlags.notes ? " · " : null}{featureFlags.notes ? `${personalData.notes.length} recent notes` : null}
                </p>
                <Link className="mt-3 inline-block text-sm font-medium text-[var(--green)] hover:underline" href="/bookmarks">
                  Manage saved items
                </Link>
              </article>
              ) : null}
            </section>

            <section aria-labelledby="your-data" className="rounded-2xl border border-[var(--line)] bg-white/80 p-5 sm:p-7">
              <h2 className="text-lg font-semibold text-[var(--green)]" id="your-data">Your data</h2>
              <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                Download a copy of your account data as a JSON file or permanently delete your account.
              </p>
              <a
                className="button-secondary mt-4"
                download
                href="/account/export"
              >
                Download my data
              </a>
              <div className="mt-8 border-t border-[var(--line)] pt-6">
                <h3 className="text-base font-semibold text-red-800">Delete account</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  This permanently deletes your account, profile, bookmarks, notes, reading position and sign-in
                  record. It cannot be undone, and anything saved only on this device for your account is removed
                  too. Download your data first if you want to keep it. Messages you sent through the contact form
                  are not linked to your account and are not removed.
                </p>
                <DeleteAccountForm ownerId={personalData.user.id} />
              </div>
            </section>

            {featureFlags.notes && personalData.notes.length ? (
              <section className="rounded-2xl border border-[var(--line)] bg-white/80 p-5">
                <h2 className="text-lg font-semibold text-[var(--green)]">Recent notes</h2>
                <ul className="mt-4 space-y-3">
                  {personalData.notes.slice(0, 5).map((note) => (
                    <li key={note.id}>
                      <Link className="text-sm font-medium text-[var(--green)] hover:underline" href={`/surah/${note.surah_number}#ayah-${note.ayah_number}`}>
                        Surah {note.surah_number}, ayah {note.ayah_number}
                      </Link>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--muted)]">{note.content}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        )}
      </section>
    </main>
  );
}