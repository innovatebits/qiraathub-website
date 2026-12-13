import type { Metadata } from "next";
import { LegalPage, LegalSection } from "../../components/legal/LegalPage";
import { analyticsEnabled } from "../../lib/analytics-env";
import { getFeatureAvailability } from "../../lib/feature-availability";
import { legalConfig } from "../../lib/legal-config";
import { siteConfig } from "../../lib/site-config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${siteConfig.name} handles your information.`,
};

export default function PrivacyPage() {
  const features = getFeatureAvailability();
  const socialSignInAvailable =
    features.authGoogle || features.authMicrosoft || features.authFacebook;

  return (
    <LegalPage
      intro={`${siteConfig.name} is operated by ${legalConfig.entityName}. Reading the Quran does not require an account, and we collect only what is needed to run the service and the optional personal features you choose to use.`}
      title="Privacy Policy"
    >
      <LegalSection title="Reading as a guest">
        <p>
          You can read the Quran without signing in. Your reader preferences (such as layout, translation and font
          size) are stored on your own device in your browser. {features.readerPreferences
            ? "They are not sent to us unless you sign in and choose to sync them."
            : "Account syncing of reader preferences is currently disabled."}
        </p>
      </LegalSection>

      <LegalSection title="Information we handle if you create an account">
        <ul className="list-disc space-y-1 pl-5">
          <li>Sign-in details: your email address and, if you use a social provider, the identifier that provider returns.</li>
          <li>Profile data: your preferred language and synced reader preferences.</li>
          <li>Personal reading data: bookmarks, reading progress and notes you write. Notes may be up to 10,000 characters.</li>
          {features.readingHistory ? <li>Reading history: for each day you read while signed in, the date, the number of ayahs and the time spent. It is used only to show you your own streak and totals.</li> : null}
          {features.learningPlans ? <li>Learning plans: which reading plans you joined and your progress in them.</li> : null}
        </ul>
        <p>
          These details apply only while the corresponding account features are enabled. Any account data that is
          stored is protected so each signed-in user can access only their own records.
        </p>
      </LegalSection>

      <LegalSection title="If you contact us or report an error">
        <p>
          The contact form collects the topic, optional location (surah, ayah, edition), your message and, if you
          choose to give one, an email address for a reply. To limit abuse we also store a salted one-way hash of
          your network address, not the address itself, and we use Cloudflare Turnstile to check that a human is
          sending the form. We use this information only to respond and to correct content.
        </p>
        <p>
          If you apply for a role, volunteer position or internship by email or through a form, we use your application
          only to consider you for it. [Retention period for applications to be confirmed.]
        </p>
      </LegalSection>

      <LegalSection title="How we use it">
        <p>
          When account features are enabled, we use this information to sign you in, show your saved items and resume
          position, and sync preferences across your devices. We do not sell your personal data and we do not use it
          for advertising.
        </p>
      </LegalSection>

      <LegalSection title="Service providers and third parties">
        <ul className="list-disc space-y-1 pl-5">
          <li>Hosting and delivery: Cloudflare serves the site and processes technical request data such as IP addresses.</li>
          <li>Accounts and database: Supabase provides authentication and stores account data and contact messages.</li>
          <li>Bot protection: Cloudflare Turnstile is loaded only on the contact form.</li>
          <li>Support links: if we list donation or sponsorship pages, they are run by third parties under their own terms and privacy policies. We do not receive your payment details.</li>
          {socialSignInAvailable ? (
            <li>Social sign-in: if you choose an enabled social provider, that provider handles your sign-in under its own policy.</li>
          ) : null}
          {features.audio ? (
          <li>
            Recitation audio: when you play audio, your browser requests files from the audio provider
            (cdn.islamic.network), which can see your IP address and the file requested.
          </li>
          ) : null}
        </ul>
        <p>
          {analyticsEnabled
            ? "We use Cloudflare Web Analytics, a cookieless service, to count visits and measure performance on public pages. It is not loaded on account or sign-in pages or when your browser sends a Do Not Track or Global Privacy Control signal. We do not use advertising trackers."
            : "We do not currently use analytics or advertising trackers. If that changes, this page will be updated first."}
        </p>
      </LegalSection>

      <LegalSection title="Storage on your device">
        <p>
          The site stores reader preferences in your browser. {features.readerV2
            ? "It also keeps your theme, last reading position and optional daily goal there; these are never sent to us. "
            : ""}{features.offline
            ? "It also caches permitted public reading content for offline use. "
            : "Offline page caching is currently disabled. "}
          {features.bookmarks || features.notes || features.readingProgress
            ? "When personal features are enabled, pending changes can also be queued in browser storage. "
            : ""}
          See the{" "}
          <a className="underline" href="/cookies">
            Cookies and storage notice
          </a>{" "}
          for details.
        </p>
      </LegalSection>

      <LegalSection title="Retention, access and deletion">
        <p>
          Account data is kept until you delete your account. Signed-in users can download a copy of their data and
          permanently delete their account and that data from the Account page, regardless of optional profile
          preferences. Contact messages are kept while needed to handle them. [Retention period to be confirmed.] Deleting your
          account cannot be undone. Contact messages are not linked to your account; to ask about one, contact{" "}
          {legalConfig.privacyEmail}.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          We use database access controls, encrypted connections and the principle of least access. No online service
          can guarantee absolute security.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          The service is intended for a general audience. We do not knowingly collect personal data from children
          without appropriate consent. [Age and parental-consent wording to be confirmed by legal review.]
        </p>
      </LegalSection>

      <LegalSection title="Your rights and governing law">
        <p>
          Depending on where you live, you may have rights to access, correct, delete or restrict the use of your
          personal data. Which laws apply, and any further disclosures they require, have not been confirmed.
          Governing jurisdiction: {legalConfig.jurisdiction}.
        </p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          We will update this page when our practices change and revise the date above. Questions: {legalConfig.privacyEmail}.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
