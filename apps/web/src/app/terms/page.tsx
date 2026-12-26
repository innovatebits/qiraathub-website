import type { Metadata } from "next";
import { LegalPage, LegalSection } from "../../components/legal/LegalPage";
import { getLegalFacts } from "../../lib/site/legal-facts";
import { legalConfig } from "../../lib/site/legal-config";
import { siteConfig } from "../../lib/site/site-config";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: `Terms for using ${siteConfig.name}.`,
};

const list = "list-disc space-y-1 pl-5";

export default function TermsPage() {
  const facts = getLegalFacts();

  return (
    <LegalPage
      intro={`These terms govern your use of ${siteConfig.name}, operated by ${legalConfig.entityName} ("we", "us"). By using the service you agree to them. If you do not agree, please do not use it.`}
      title="Terms of Use"
    >
      <LegalSection title="The service">
        <p>
          {siteConfig.name} is a free Quran reading service. Reading is available without an account or payment.
          {facts.accounts
            ? ` An account is needed only for personal features${facts.personalReading ? " such as saved items and synced progress" : ""}.`
            : " Accounts and saved personal data are not currently offered."}{" "}
          The service is a reading aid and is offered in good faith for the benefit of readers; it is not a substitute
          for a printed mushaf or for qualified teachers.
        </p>
      </LegalSection>

      <LegalSection title="Acceptable use">
        <ul className={list}>
          <li>Do not attempt to disrupt, overload or gain unauthorised access to the service or other people&apos;s data.</li>
          <li>Do not scrape or automate the service in a way that degrades it for others.</li>
          <li>Do not use the service for unlawful purposes, or to harass, abuse or mislead others.</li>
          {facts.contactForm ? <li>Do not submit spam or abusive messages through the contact or feedback form.</li> : null}
        </ul>
        <p>We may limit or block access that breaks these rules or puts the service at risk.</p>
      </LegalSection>

      {facts.accounts ? (
        <LegalSection title={facts.notes ? "Your account and notes" : "Your account"}>
          <p>
            Keep your sign-in methods secure and tell us if you think your account has been misused.
            {facts.notes
              ? " You are responsible for the notes you write and must not store content you have no right to store. Your notes are private to your account and we do not publish them."
              : ""}{" "}
            You can delete your account at any time from the Account page. We may suspend an account that breaks these
            terms.
          </p>
        </LegalSection>
      ) : null}

      <LegalSection title="Quran text, translations and recitations">
        <p>
          Content is provided from third-party sources and remains subject to its owners&apos; rights. Read the{" "}
          <a className="underline" href="/disclaimer">
            Content disclaimer
          </a>{" "}
          for sources, accuracy and rights information. Do not copy or redistribute content in ways its rights holders
          do not allow.
        </p>
      </LegalSection>

      <LegalSection title="Our content and your feedback">
        <p>
          Except for third-party content and open-source components, which stay under their own terms, the service&apos;s
          own design, text and software belong to us or our licensors. You may use the service for personal,
          non-commercial reading and study.
          {facts.contactForm
            ? " If you send us a suggestion or correction, you allow us to use it to improve the service without owing you anything for it."
            : ""}
        </p>
      </LegalSection>

      <LegalSection title="Third-party links and services">
        <p>
          The service may link to or load content from third parties
          {facts.audio || facts.support
            ? `, such as ${[facts.audio ? "the recitation audio provider" : null, facts.support ? "donation pages" : null].filter(Boolean).join(" and ")}`
            : ""}
          . We do not control them and are not responsible for their content
          or practices. Their own terms and privacy policies apply to them.
        </p>
      </LegalSection>

      <LegalSection title="Availability and changes">
        <p>
          We may change, suspend or remove features or the service at any time, including optional features, and we
          aim to keep Quran reading available. We do not guarantee that the service will be uninterrupted, error-free
          or always up to date.
        </p>
      </LegalSection>

      <LegalSection title="No warranty and limitation of liability">
        <p>
          The service is provided &quot;as is&quot; and &quot;as available&quot;, without warranties of any kind, to the
          extent permitted by law. To the extent permitted by law, we are not liable for any indirect, incidental or
          consequential loss, or for loss of data or profits, arising from your use of or inability to use the service.
          Nothing in these terms excludes or limits liability that cannot be excluded or limited by law, or affects any
          rights you have as a consumer that cannot be waived.
        </p>
      </LegalSection>

      <LegalSection title="Privacy and cookies">
        <p>
          How we handle information is explained in our{" "}
          <a className="underline" href="/privacy">
            Privacy Policy
          </a>{" "}
          and{" "}
          <a className="underline" href="/cookies">
            Cookies and storage notice
          </a>
          , which should be read with these terms.
        </p>
      </LegalSection>

      <LegalSection title="Changes to these terms">
        <p>
          We may update these terms. We will change the &ldquo;Last updated&rdquo; date above, and continued use of the
          service after a change means you accept the updated terms.
        </p>
      </LegalSection>

      <LegalSection title="Governing law and contact">
        <p>
          These terms are governed by the laws of {legalConfig.jurisdiction}, and disputes are subject to the courts of{" "}
          {legalConfig.jurisdiction}, without limiting any mandatory rights you have where you live. Questions about
          these terms: {legalConfig.generalEmail}.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
