import type { Metadata } from "next";
import { LegalPage, LegalSection } from "../../components/legal/LegalPage";
import { getLegalFacts } from "../../lib/site/legal-facts";
import { legalConfig } from "../../lib/site/legal-config";
import { siteConfig } from "../../lib/site/site-config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${siteConfig.name} handles your information.`,
};

const list = "list-disc space-y-1 pl-5";

export default function PrivacyPage() {
  const facts = getLegalFacts();

  return (
    <LegalPage
      intro={`${siteConfig.name} is operated by ${legalConfig.entityName} ("we", "us"). You can read the Quran here without an account and without giving us any personal information. This policy explains what we do handle, why, who else is involved, and the choices you have.`}
      title="Privacy Policy"
    >
      <LegalSection title="In short">
        <ul className={list}>
          <li>Reading needs no account. Your reading preferences stay on your own device.</li>
          <li>We do not sell your personal data, show advertising or build advertising profiles.</li>
          <li>
            {facts.analytics
              ? "We count visits with a cookieless analytics service that respects Do Not Track and Global Privacy Control."
              : "We do not currently use analytics or advertising trackers."}
          </li>
          <li>
            {facts.accounts
              ? "If you create an account you can download your data or delete the account yourself at any time."
              : "Accounts and saved personal data are not currently offered."}
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Reading as a guest">
        <p>
          You do not need to sign in to read, search, browse by surah or juz, or listen to recitation. Choices such as
          layout, translation, font size{facts.readerLocalState ? ", theme, your last reading position and an optional daily goal" : ""} are
          saved in your browser on your own device and are not sent to us.
          {facts.search
            ? " When you search, your query is sent to our servers so it can be answered. We do not store searches in our database or build a search history, although request logs kept by our hosting provider may include them."
            : ""}
        </p>
        <p>
          Like any website, our hosting provider receives technical request data (for example your IP address, browser
          type and the page requested) when your browser loads a page. See &ldquo;Service providers&rdquo; below.
        </p>
      </LegalSection>

      {facts.accounts ? (
        <LegalSection title="If you create an account">
          <ul className={list}>
            <li>
              Sign-in details: your email address{facts.socialSignIn ? " and, if you use a social provider, the identifier that provider returns" : ""}.
              {facts.emailSignIn
                ? " Our authentication provider sends sign-in and account emails on our behalf."
                : ""}
            </li>
            <li>
              Profile data: your preferred language{facts.preferenceSync ? " and reader preferences that you choose to sync" : ""}.
            </li>
            {facts.personalReading ? (
              <li>
                Personal reading data:{" "}
                {[
                  facts.bookmarks ? "bookmarks" : null,
                  facts.readingProgress ? "reading progress" : null,
                  facts.notes ? "notes you write (up to 10,000 characters each)" : null,
                  facts.readingHistory
                    ? "reading history (for each day you read while signed in, the date, the number of ayahs and the time spent, used only to show you your own streak and totals)"
                    : null,
                  facts.learningPlans ? "the learning plans you joined and your progress in them" : null,
                ]
                  .filter(Boolean)
                  .join(", ")}
                .
              </li>
            ) : null}
          </ul>
          <p>
            Account data is protected by database access rules so each signed-in person can reach only their own
            records. We use it only to sign you in, show your saved items and resume position, and sync your settings
            across your devices.
          </p>
        </LegalSection>
      ) : null}

      {facts.contactForm ? (
        <LegalSection title="If you contact us or report an error">
          <p>
            The contact and feedback form collects the topic you choose, an optional location (surah, ayah, edition),
            your message and, only if you give one, an email address for a reply. To limit abuse we also store a
            salted one-way hash of your network address, not the address itself, and apply rate limits. We use
            Cloudflare Turnstile to check that a person is sending the form; it receives your IP address and browser
            signals for that purpose, and it is loaded only on the contact and feedback pages. We use this information
            only to respond to you, correct content and keep the form free of abuse.
          </p>
          <p>
            You can also email us directly. Messages sent by email are handled in the same way, and we keep them only
            as long as needed to respond.
          </p>
        </LegalSection>
      ) : null}

      {facts.applications ? (
        <LegalSection title="Careers, volunteering and internships">
          <p>
            If you apply by email or through an application link we provide, we use what you send (such as your name,
            contact details and background) only to consider you for the role and to contact you about it. We keep it
            only as long as needed for that purpose and delete it if you ask us to. If an application link leads to a
            third-party form, that provider&apos;s own privacy policy applies to what you enter there.
          </p>
        </LegalSection>
      ) : null}

      <LegalSection title="How we use information">
        <p>
          We use information to run the service, answer messages, fix errors, keep the service secure and prevent
          abuse{facts.accounts ? ", and to provide the account features you choose to use" : ""}. We do not sell
          personal data, we do not use it for advertising, and we do not use it to make automated decisions about you.
        </p>
      </LegalSection>

      <LegalSection title="Service providers and third parties">
        <p>
          These providers process data on our behalf or when your browser connects to them. Each applies its own
          privacy policy to the data it handles, and some may process data in countries other than your own.
        </p>
        <ul className={list}>
          <li>Cloudflare serves and protects the site and processes technical request data such as IP addresses.</li>
          {facts.accounts || facts.contactForm ? (
            <li>
              Supabase provides our database{facts.accounts ? " and sign-in" : ""}, which stores{" "}
              {[facts.accounts ? "account data" : null, facts.contactForm ? "contact messages" : null]
                .filter(Boolean)
                .join(" and ")}
              .
            </li>
          ) : null}
          {facts.contactForm ? <li>Cloudflare Turnstile checks that contact and feedback submissions come from a person.</li> : null}
          {facts.socialSignIn ? (
            <li>Social sign-in: if you choose an enabled social provider, that provider handles your sign-in under its own policy.</li>
          ) : null}
          {facts.audio ? (
            <li>
              Recitation audio: when you play audio, your browser requests files directly from the audio provider
              (cdn.islamic.network), which can see your IP address and the file requested.
            </li>
          ) : null}
          {facts.support ? (
            <li>
              Support links: donation or sponsorship pages that we link to are run by third parties under their own
              terms and privacy policies. We do not receive or store your payment details.
            </li>
          ) : null}
          {facts.support ? (
            <li>
              Sponsorship enquiries: if you email us about sponsoring the project, we use your message and contact
              details only to reply and to manage the sponsorship. We name a sponsor publicly only with their written
              permission. Sponsors do not receive reader data, and any technology provider that hosts or serves the
              service on our behalf is listed here as a service provider.
            </li>
          ) : null}
        </ul>
        <p>
          {facts.analytics
            ? "We use Cloudflare Web Analytics, a cookieless service, to count visits and measure performance on public pages. It is not loaded on account or sign-in pages or when your browser sends a Do Not Track or Global Privacy Control signal. We do not use advertising trackers."
            : "We do not currently use analytics or advertising trackers. If that changes, we will update this page before the change takes effect."}
        </p>
        <p>We may disclose information if the law requires it or to protect the service and its users from abuse.</p>
      </LegalSection>

      <LegalSection title="Storage on your device">
        <p>
          The site stores your reader preferences in your browser.{" "}
          {facts.readerLocalState ? "It also keeps your theme, last reading position and optional daily goal there. " : ""}
          {facts.offline ? "It also caches public reading content for offline use. " : ""}
          {facts.personalReading ? "When you are signed in, pending changes can be queued in browser storage until they sync. " : ""}
          Items kept only on your device are never sent to us. See the{" "}
          <a className="underline" href="/cookies">
            Cookies and storage notice
          </a>{" "}
          for the full list.
        </p>
      </LegalSection>

      <LegalSection title="Retention and deletion">
        <ul className={list}>
          {facts.accounts ? (
            <li>
              Account data is kept until you delete your account. You can download a copy of your data and permanently
              delete your account and its data from the Account page. Deleting your account cannot be undone.
            </li>
          ) : null}
          {facts.contactForm ? (
            <li>
              Contact and feedback messages are kept as long as needed to respond and to correct the content they
              report. Once we close a message, it is deleted automatically after 90 days. They are not linked to any
              account, so to have one deleted sooner, email {legalConfig.privacyEmail} and tell us what it said and
              when you sent it.
            </li>
          ) : null}
          <li>
            Technical request data held by our hosting provider is kept under that provider&apos;s own retention
            practices.
          </li>
          <li>Anything stored only on your device is removed when you clear your browser data.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          We use encrypted connections, database access controls and the principle of least access, and we collect as
          little as we can. No online service can guarantee absolute security, so we cannot promise that information
          will never be accessed without authorisation.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          Reading the Quran here needs no personal information, so anyone may use it. We do not ask your age
          {facts.accounts || facts.contactForm
            ? `, and ${facts.accounts ? "accounts" : "the contact form"} ${facts.accounts && facts.contactForm ? "and the contact form are" : "is"} not directed at children. `
            : ". "}
          We do not knowingly collect personal data from children. If you believe a child has given us personal
          information, email {legalConfig.privacyEmail} and we will delete it.
        </p>
      </LegalSection>

      <LegalSection title="Your rights and how to use them">
        <p>
          Depending on where you live, you may have the right to access the personal data we hold about you, correct it,
          have it erased, restrict or object to its use, withdraw consent you have given and receive a portable copy.
          {facts.accounts
            ? " Signed-in users can download their data and delete their account from the Account page without contacting us."
            : ""}{" "}
          For anything else, email {legalConfig.privacyEmail}. We will respond within a reasonable time and within any
          period the law requires. If we cannot resolve your concern you may also complain to your local data
          protection authority.
        </p>
        <p>
          Privacy and data-protection grievances can be sent to {legalConfig.privacyEmail}. We are based in{" "}
          {legalConfig.jurisdiction} and this policy is governed by the laws of {legalConfig.jurisdiction}, without
          limiting any rights you have under the law where you live.
        </p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          When our practices change we will update this page and its &ldquo;Last updated&rdquo; date before the change
          takes effect. Questions: {legalConfig.privacyEmail}. Our{" "}
          <a className="underline" href="/terms">
            Terms of Use
          </a>
          ,{" "}
          <a className="underline" href="/cookies">
            Cookies and storage notice
          </a>{" "}
          and{" "}
          <a className="underline" href="/disclaimer">
            Content disclaimer
          </a>{" "}
          should be read alongside this policy.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
