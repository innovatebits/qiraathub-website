import type { Metadata } from "next";
import { noIndex } from "@/lib/site/seo";
import { updateProfileAction } from "@/app/actions/personal-data";
import { DeleteAccountForm } from "@/components/account/DeleteAccountForm";
import { AccountPageShell } from "@/components/account/AccountPageShell";
import { SignOutForm } from "@/components/account/SignOutForm";
import { SyncAttention } from "@/components/account/SyncAttention";
import { getPersonalData } from "@/lib/personal/personal-data";
import { getAccountIdentityLabel } from "@/lib/auth/account-identity";
import { getFeatureAvailability } from "@/lib/features/feature-availability";
import type { AccountGate } from "@/lib/auth/account-gate";
import { hasEnabledAuthMethod } from "@/lib/features/features";
import { interfaceLocaleOptions } from "@/lib/site/i18n";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: noIndex,
  title: "My Profile",
  description: "Manage your account and the personal features currently available.",
};

const errorMessages: Record<string, string> = {
  profile: "Your profile could not be saved. Please choose an interface language and try again.",
  "feature-disabled": "That feature is not available right now.",
  invalid: "That request could not be completed. Please try again.",
};

const noticeMessages: Record<string, string> = {
  "password-updated": "Your password has been updated.",
};

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const params = await searchParams;
  const errorMessage = params.error ? errorMessages[params.error] : undefined;
  const noticeMessage = params.notice ? noticeMessages[params.notice] : undefined;
  const personalData = await getPersonalData();
  const features = getFeatureAvailability();
  const gate: AccountGate = !personalData.configured
    ? { kind: "not-configured" }
    : !personalData.user
      ? { kind: "signed-out", signInAvailable: hasEnabledAuthMethod(features) }
      : { kind: "ok", user: personalData.user };
  const user = personalData.user;

  return (
    <AccountPageShell
      gate={gate}
      signedOutText="Sign in to manage your private profile and any personal features currently available. The Quran reader remains available without an account."
      title="My Profile"
      width="narrow"
    >
      {user ? (
        <>
          {errorMessage ? <p className="auth-banner auth-banner--error" role="alert">{errorMessage}</p> : null}
          {noticeMessage ? <p className="auth-banner" role="status">{noticeMessage}</p> : null}

          <section aria-labelledby="profile-details" className="account-section">
            <h2 className="account-section__title" id="profile-details">Your account</h2>
            <div className="panel account-card account-row">
              <div className="account-row">
                <span aria-hidden="true" className="account-avatar">{(user.email?.trim()[0] ?? "?").toUpperCase()}</span>
                <div>
                  <p className="account-muted">Signed in as</p>
                  <p className="font-medium text-[var(--ink)]">{getAccountIdentityLabel(user.email)}</p>
                </div>
              </div>
              <SignOutForm ownerId={user.id} />
            </div>
          </section>

          <SyncAttention ownerId={user.id} />

          {features.accountProfile ? (
            <section aria-labelledby="profile-prefs" className="account-section">
              <h2 className="account-section__title" id="profile-prefs">Edit details</h2>
              <form action={updateProfileAction} className="panel account-card">
                <div className="auth-field">
                  <label htmlFor="preferred-language">Interface language</label>
                  <select
                    defaultValue={personalData.profile?.preferred_language ?? "en"}
                    id="preferred-language"
                    name="preferredLanguage"
                    required
                  >
                    {interfaceLocaleOptions(personalData.profile?.preferred_language).map(
                      (option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ),
                    )}
                  </select>
                  <span className="account-muted">
                    The interface is currently available in English only; a saved language that
                    is not yet available is kept and takes effect when its translation and
                    review are complete. Your Quran translation is chosen separately in reading
                    settings.
                  </span>
                </div>
                <button className="button-primary mt-4" type="submit">Save changes</button>
              </form>
            </section>
          ) : null}

          <section aria-labelledby="your-data" className="account-section">
            <h2 className="account-section__title" id="your-data">Your data</h2>
            <div className="panel account-card">
              <p className="account-muted">Download a copy of your account data as a JSON file, or permanently delete your account.</p>
              <a className="button-secondary mt-4" download href="/account/export">Download my data</a>
              <div className="mt-8 border-t border-[var(--line)] pt-6">
                <h3 className="text-base font-semibold text-red-800">Delete account</h3>
                <p className="account-muted mt-2">
                  This permanently deletes your account, profile, bookmarks, notes, reading position, reading history,
                  learning plans and sign-in record. It cannot be undone, and anything saved only on this device for your
                  account is removed too. Download your data first if you want to keep it. Messages you sent through the
                  contact form are not linked to your account and are not removed.
                </p>
                <DeleteAccountForm ownerId={user.id} />
              </div>
            </div>
          </section>
        </>
      ) : null}
    </AccountPageShell>
  );
}
