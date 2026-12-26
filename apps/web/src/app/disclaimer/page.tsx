import type { Metadata } from "next";
import { LegalPage, LegalSection } from "../../components/legal/LegalPage";
import { getCredits } from "../../lib/site/credits";
import { getFeatureAvailability } from "../../lib/features/feature-availability";
import { getLegalFacts } from "../../lib/site/legal-facts";
import { legalConfig } from "../../lib/site/legal-config";
import { siteConfig } from "../../lib/site/site-config";

export const metadata: Metadata = {
  title: "Content Disclaimer",
  description: `Sources, attribution and limits of the content shown in ${siteConfig.name}.`,
};

export default function DisclaimerPage() {
  const features = getFeatureAvailability();
  const facts = getLegalFacts();
  const credits = getCredits(features);

  return (
    <LegalPage
      intro={`${siteConfig.name} presents the Quran and related materials from third-party sources. This page explains what that means for accuracy, rights and how to use the content.`}
      title="Content Disclaimer"
    >
      <LegalSection title="Quran text">
        <p>
          The Arabic text is shown from a recorded source and edition and is not generated, paraphrased or silently
          changed by us. Despite structural checks, errors can occur, and some devices or browsers may display Arabic
          letters, marks or fonts imperfectly. For recitation or study, please verify against a trusted printed mushaf
          and consult qualified scholars. If you find an error, please tell us (see below).
        </p>
      </LegalSection>

      {facts.companionTexts ? (
        <LegalSection title="Translations, transliteration, word glosses and tafsir">
          <p>
            Where shown, these are human works distinct from the Quran text. They reflect their authors&apos;
            understanding, are not authoritative rulings, can never fully capture the Arabic, and have not been
            independently reviewed by scholars on this service. Transliteration is an aid to pronunciation, not a
            substitute for learning from a teacher.
          </p>
        </LegalSection>
      ) : null}

      {facts.audio ? (
        <LegalSection title="Recitation audio">
          <p>
            Audio is streamed from a third-party provider. The reciters and their recordings remain the property of
            their rights holders, and availability depends on that provider. Playing audio connects your browser to the
            provider, as described in our{" "}
            <a className="underline" href="/privacy">
              Privacy Policy
            </a>
            .
          </p>
        </LegalSection>
      ) : null}

      <LegalSection title="Source attribution">
        <p>
          We credit the sources of the materials shown, where known. We present them from those sources and do not
          claim to own them. Crediting a source is attribution, not a statement that we hold a licence or that its
          terms permit every possible use; each source&apos;s own terms apply.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          {credits.map((credit) => (
            <li key={credit.id}>
              <a className="underline" href={credit.url} rel="noopener noreferrer" target="_blank">
                {credit.name}
              </a>
              : {credit.provides.join("; ")}.
            </li>
          ))}
        </ul>
        {facts.aboutPage ? (
          <p>
            More about the project and its sources is on the{" "}
            <a className="underline" href="/about">
              About page
            </a>
            .
          </p>
        ) : null}
      </LegalSection>

      <LegalSection title="Rights holders and corrections">
        <p>
          If you are a rights holder and believe something is shown without proper permission or credit, or you have
          found an error in the text or a translation, please email {legalConfig.supportEmail}
          {facts.contactForm ? " or use the contact form (choose the matching topic)" : ""}. We review reports promptly
          and will correct, credit or remove material where that is appropriate.
        </p>
      </LegalSection>

      <LegalSection title="Not religious or legal advice">
        <p>
          Nothing here is a fatwa, religious ruling or legal advice. The service is a reading aid. For matters of
          belief, practice or law, consult a qualified scholar or professional.
        </p>
      </LegalSection>

      <LegalSection title="Related policies">
        <p>
          Use of the service is also governed by our{" "}
          <a className="underline" href="/terms">
            Terms of Use
          </a>
          ; how we handle information is explained in our{" "}
          <a className="underline" href="/privacy">
            Privacy Policy
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
